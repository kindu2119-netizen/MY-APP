import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { BankAccount } from '../models/BankAccount.js';
import { Notification } from '../models/Notification.js';
import { AppError } from '../middleware/errorHandler.js';
import { generateAccountNumber } from '../utils/currency.js';
import { recordAudit } from '../utils/audit.js';

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );
}

function sanitizeUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    status: user.status,
    notificationPreferences: user.notificationPreferences,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const { fullName, email, phoneNumber, password, confirmPassword, transactionPin } = req.body;

    if (!fullName || !email || !phoneNumber || !password) {
      throw new AppError('Full name, email, phone number, and password are required.', 400);
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      throw new AppError('Passwords do not match.', 400);
    }
    if (String(password).length < 8) {
      throw new AppError('Password must be at least 8 characters long.', 400);
    }

    const pin = transactionPin ? String(transactionPin) : '1234';
    if (!/^\d{4}$/.test(pin)) {
      throw new AppError('Transaction PIN must be exactly 4 digits.', 400);
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedPhone = String(phoneNumber).trim();

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { phoneNumber: normalizedPhone }],
    });
    if (existing) {
      throw new AppError('An account with this email or phone number already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const transactionPinHash = await bcrypt.hash(pin, 10);

    const user = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      phoneNumber: normalizedPhone,
      passwordHash,
      transactionPinHash,
      role: 'Customer',
    });

    let accountNumber = generateAccountNumber();
    while (await BankAccount.findOne({ accountNumber })) {
      accountNumber = generateAccountNumber();
    }

    // Starting demo balance: 10,000.00 ETB = 1,000,000 minor units
    const bankAccount = await BankAccount.create({
      user: user._id,
      accountNumber,
      accountType: 'Savings',
      currency: 'ETB',
      balanceMinor: 1000000,
    });

    await Notification.create({
      user: user._id,
      title: 'Welcome to EthioPay Demo',
      message: `Your demo savings account (${accountNumber}) has been created with 10,000.00 ETB demo funds.`,
      category: 'SYSTEM',
    });

    await recordAudit({
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'USER_REGISTER',
      targetType: 'User',
      targetId: user._id,
      details: 'New customer registered with demo bank account',
      ipAddress: req.ip,
      status: 'SUCCESS',
    });

    const token = signToken(user);

    res.status(201).json({
      token,
      user: sanitizeUser(user),
      account: bankAccount,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      throw new AppError('Email/phone number and password are required.', 400);
    }

    const cleanId = String(identifier).trim();
    const user = await User.findOne({
      $or: [{ email: cleanId.toLowerCase() }, { phoneNumber: cleanId }],
    }).select('+passwordHash');

    if (!user) {
      await recordAudit({
        actorEmail: cleanId,
        action: 'USER_LOGIN',
        details: 'Failed login attempt (user not found)',
        ipAddress: req.ip,
        status: 'FAILURE',
      });
      throw new AppError('Invalid credentials.', 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      await recordAudit({
        actor: user._id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'USER_LOGIN',
        details: 'Failed login attempt (wrong password)',
        ipAddress: req.ip,
        status: 'FAILURE',
      });
      throw new AppError('Invalid credentials.', 401);
    }

    if (user.status !== 'active') {
      throw new AppError('Account is suspended. Please contact administrator.', 403);
    }

    await recordAudit({
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'USER_LOGIN',
      targetType: 'User',
      targetId: user._id,
      details: 'User logged in successfully',
      ipAddress: req.ip,
      status: 'SUCCESS',
    });

    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    await recordAudit({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'USER_LOGOUT',
      targetType: 'User',
      targetId: req.user._id,
      details: 'User logged out',
      ipAddress: req.ip,
      status: 'SUCCESS',
    });
    res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}

export async function updateProfile(req, res, next) {
  try {
    const { fullName, phoneNumber, notificationPreferences } = req.body;
    const updates = {};

    if (fullName !== undefined) {
      if (String(fullName).trim().length < 2) {
        throw new AppError('Full name must be at least 2 characters.', 400);
      }
      updates.fullName = String(fullName).trim();
    }

    if (phoneNumber !== undefined) {
      const cleanPhone = String(phoneNumber).trim();
      const conflict = await User.findOne({
        phoneNumber: cleanPhone,
        _id: { $ne: req.user._id },
      });
      if (conflict) {
        throw new AppError('Phone number is already in use.', 409);
      }
      updates.phoneNumber = cleanPhone;
    }

    if (notificationPreferences && typeof notificationPreferences === 'object') {
      updates.notificationPreferences = {
        transfers: Boolean(notificationPreferences.transfers),
        airtime: Boolean(notificationPreferences.airtime),
        bills: Boolean(notificationPreferences.bills),
        security: Boolean(notificationPreferences.security),
      };
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    await recordAudit({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'PROFILE_UPDATE',
      targetType: 'User',
      targetId: req.user._id,
      details: 'Updated profile details/preferences',
      ipAddress: req.ip,
      status: 'SUCCESS',
    });

    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;
    if (!currentPassword || !newPassword) {
      throw new AppError('Current password and new password are required.', 400);
    }
    if (confirmNewPassword !== undefined && newPassword !== confirmNewPassword) {
      throw new AppError('New passwords do not match.', 400);
    }
    if (String(newPassword).length < 8) {
      throw new AppError('New password must be at least 8 characters.', 400);
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Current password is incorrect.', 401);
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    await Notification.create({
      user: req.user._id,
      title: 'Password Changed',
      message: 'Your EthioPay account password was updated successfully.',
      category: 'SECURITY',
    });

    await recordAudit({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'PASSWORD_CHANGE',
      targetType: 'User',
      targetId: req.user._id,
      details: 'User changed account password',
      ipAddress: req.ip,
      status: 'SUCCESS',
    });

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function changeTransactionPin(req, res, next) {
  try {
    const { currentPassword, newPin, confirmNewPin } = req.body;
    if (!currentPassword || !newPin) {
      throw new AppError('Current password and new 4-digit PIN are required.', 400);
    }
    if (confirmNewPin !== undefined && newPin !== confirmNewPin) {
      throw new AppError('New PINs do not match.', 400);
    }
    if (!/^\d{4}$/.test(String(newPin))) {
      throw new AppError('Transaction PIN must be exactly 4 digits.', 400);
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Current password is incorrect.', 401);
    }

    user.transactionPinHash = await bcrypt.hash(String(newPin), 10);
    await user.save();

    await Notification.create({
      user: req.user._id,
      title: 'Transaction PIN Updated',
      message: 'Your 4-digit EthioPay transaction PIN was changed successfully.',
      category: 'SECURITY',
    });

    await recordAudit({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'PIN_CHANGE',
      targetType: 'User',
      targetId: req.user._id,
      details: 'User updated 4-digit transaction PIN',
      ipAddress: req.ip,
      status: 'SUCCESS',
    });

    res.json({ message: 'Transaction PIN updated successfully.' });
  } catch (err) {
    next(err);
  }
}
