import { Beneficiary } from '../models/Beneficiary.js';
import { BankAccount } from '../models/BankAccount.js';
import { AppError } from '../middleware/errorHandler.js';

export async function getBeneficiaries(req, res, next) {
  try {
    const beneficiaries = await Beneficiary.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ beneficiaries });
  } catch (err) {
    next(err);
  }
}

export async function createBeneficiary(req, res, next) {
  try {
    const { nickname, accountNumber, recipientName, notes } = req.body;
    if (!nickname || !accountNumber || !recipientName) {
      throw new AppError('Nickname, account number, and recipient name are required.', 400);
    }

    const cleanAcc = String(accountNumber).trim();
    const demoAcc = await BankAccount.findOne({ accountNumber: cleanAcc, status: 'active' });
    if (!demoAcc) {
      throw new AppError('Target demo account number does not exist or is inactive.', 404);
    }

    const beneficiary = await Beneficiary.create({
      user: req.user._id,
      nickname: String(nickname).trim(),
      accountNumber: cleanAcc,
      recipientName: String(recipientName).trim(),
      notes: notes ? String(notes).trim() : '',
    });

    res.status(201).json({ beneficiary });
  } catch (err) {
    if (err.code === 11000) {
      return next(new AppError('This account is already in your beneficiaries.', 409));
    }
    next(err);
  }
}

export async function updateBeneficiary(req, res, next) {
  try {
    const { nickname, recipientName, notes } = req.body;
    const beneficiary = await Beneficiary.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!beneficiary) {
      throw new AppError('Beneficiary not found.', 404);
    }

    if (nickname !== undefined) beneficiary.nickname = String(nickname).trim();
    if (recipientName !== undefined) beneficiary.recipientName = String(recipientName).trim();
    if (notes !== undefined) beneficiary.notes = String(notes).trim();

    await beneficiary.save();
    res.json({ beneficiary });
  } catch (err) {
    next(err);
  }
}

export async function deleteBeneficiary(req, res, next) {
  try {
    const deleted = await Beneficiary.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!deleted) {
      throw new AppError('Beneficiary not found.', 404);
    }
    res.json({ message: 'Beneficiary removed.' });
  } catch (err) {
    next(err);
  }
}
