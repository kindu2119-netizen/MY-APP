import { User } from '../models/User.js';
import { BankAccount } from '../models/BankAccount.js';
import { Transaction } from '../models/Transaction.js';
import { Notification } from '../models/Notification.js';
import { AuditLog } from '../models/AuditLog.js';
import { AppError } from '../middleware/errorHandler.js';
import { recordAudit } from '../utils/audit.js';
import {
  formatMinorToETB,
  generateReference,
  maskAccountNumber,
  toMinorUnits,
} from '../utils/currency.js';

export async function getAdminStats(req, res, next) {
  try {
    const [totalUsers, totalAccounts, totalTransactions, volumeAgg, monthlyAgg] =
      await Promise.all([
        User.countDocuments(),
        BankAccount.countDocuments(),
        Transaction.countDocuments(),
        Transaction.aggregate([
          { $match: { status: 'COMPLETED' } },
          { $group: { _id: null, totalVolumeMinor: { $sum: '$amountMinor' } } },
        ]),
        Transaction.aggregate([
          { $match: { status: 'COMPLETED' } },
          {
            $group: {
              _id: {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' },
              },
              count: { $sum: 1 },
              volumeMinor: { $sum: '$amountMinor' },
            },
          },
          { $sort: { '_id.year': 1, '_id.month': 1 } },
          { $limit: 12 },
        ]),
      ]);

    res.json({
      stats: {
        totalUsers,
        totalAccounts,
        totalTransactions,
        totalVolumeMinor: volumeAgg[0]?.totalVolumeMinor || 0,
      },
      monthlyChart: monthlyAgg.map((m) => ({
        label: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
        count: m.count,
        volumeMinor: m.volumeMinor,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllUsers(req, res, next) {
  try {
    const { search = '', role = '' } = req.query;
    const query = {};
    if (role) query.role = role;
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ fullName: regex }, { email: regex }, { phoneNumber: regex }];
    }
    const users = await User.find(query).sort({ createdAt: -1 }).limit(100);
    res.json({ users });
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      throw new AppError('Invalid status value.', 400);
    }
    if (String(req.params.id) === String(req.user._id)) {
      throw new AppError('Administrators cannot suspend their own account.', 400);
    }

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) {
      throw new AppError('User not found.', 404);
    }

    await recordAudit({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'ADMIN_USER_STATUS',
      targetType: 'User',
      targetId: updated._id,
      details: `Changed user status to ${status}`,
      ipAddress: req.ip,
      status: 'SUCCESS',
    });

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
}

export async function getAllAccounts(req, res, next) {
  try {
    const { status = '' } = req.query;
    const query = status ? { status } : {};
    const accounts = await BankAccount.find(query)
      .populate('user', 'fullName email phoneNumber role')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      accounts: accounts.map((acc) => ({
        ...acc.toObject(),
        maskedAccountNumber: maskAccountNumber(acc.accountNumber),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAccountStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['active', 'frozen', 'closed'].includes(status)) {
      throw new AppError('Invalid account status.', 400);
    }

    const updated = await BankAccount.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('user', 'fullName email');

    if (!updated) {
      throw new AppError('Bank account not found.', 404);
    }

    await recordAudit({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'ADMIN_ACCOUNT_STATUS',
      targetType: 'BankAccount',
      targetId: updated._id,
      details: `Changed account ${updated.accountNumber} status to ${status}`,
      ipAddress: req.ip,
      status: 'SUCCESS',
    });

    res.json({ account: updated });
  } catch (err) {
    next(err);
  }
}

export async function getAllTransactions(req, res, next) {
  try {
    const { type = '', status = '', search = '' } = req.query;
    const query = {};
    if (type) query.type = type;
    if (status) query.status = status;
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { referenceNumber: regex },
        { senderName: regex },
        { recipientName: regex },
      ];
    }

    const transactions = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ transactions });
  } catch (err) {
    next(err);
  }
}

export async function getAuditLogs(req, res, next) {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}

export async function creditAccount(req, res, next) {
  try {
    const { amount, description = 'Administrative Deposit' } = req.body;
    let amountMinor;
    try {
      amountMinor = toMinorUnits(amount);
    } catch (err) {
      throw new AppError(err.message, 400);
    }

    const account = await BankAccount.findOneAndUpdate(
      { _id: req.params.id, status: 'active' },
      { $inc: { balanceMinor: amountMinor } },
      { new: true }
    ).populate('user', 'fullName email');

    if (!account) {
      throw new AppError('Active bank account not found.', 404);
    }

    const referenceNumber = generateReference('DEP');
    const txn = await Transaction.create({
      referenceNumber,
      type: 'DEPOSIT',
      recipientAccount: account._id,
      recipientUser: account.user._id,
      senderName: 'EthioPay Treasury',
      recipientName: account.user.fullName,
      recipientAccountNumber: account.accountNumber,
      amountMinor,
      currency: 'ETB',
      description: String(description).trim() || 'Administrative Deposit',
      status: 'COMPLETED',
    });

    await Notification.create({
      user: account.user._id,
      title: 'Account Credited',
      message: `${formatMinorToETB(amountMinor)} was credited to your account (${maskAccountNumber(account.accountNumber)}). Ref: ${referenceNumber}.`,
      category: 'TRANSFER',
    });

    await recordAudit({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'ADMIN_ACCOUNT_CREDIT',
      targetType: 'BankAccount',
      targetId: account._id,
      details: `Credited ${amountMinor} minor ETB to ${account.accountNumber}`,
      ipAddress: req.ip,
      status: 'SUCCESS',
    });

    res.status(201).json({ account, transaction: txn });
  } catch (err) {
    next(err);
  }
}
