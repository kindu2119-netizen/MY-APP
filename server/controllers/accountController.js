import { BankAccount } from '../models/BankAccount.js';
import { AppError } from '../middleware/errorHandler.js';
import { maskAccountNumber } from '../utils/currency.js';

export async function getMyAccounts(req, res, next) {
  try {
    const accounts = await BankAccount.find({ user: req.user._id }).sort({ createdAt: 1 });
    const formatted = accounts.map((acc) => ({
      ...acc.toObject(),
      maskedAccountNumber: maskAccountNumber(acc.accountNumber),
    }));
    res.json({ accounts: formatted });
  } catch (err) {
    next(err);
  }
}

export async function lookupRecipient(req, res, next) {
  try {
    const { accountNumber } = req.params;
    const account = await BankAccount.findOne({
      accountNumber: String(accountNumber).trim(),
      status: 'active',
    }).populate('user', 'fullName status');

    if (!account || !account.user || account.user.status !== 'active') {
      throw new AppError('Recipient demo account not found or inactive.', 404);
    }

    res.json({
      accountNumber: account.accountNumber,
      maskedAccountNumber: maskAccountNumber(account.accountNumber),
      recipientName: account.user.fullName,
      currency: account.currency,
    });
  } catch (err) {
    next(err);
  }
}
