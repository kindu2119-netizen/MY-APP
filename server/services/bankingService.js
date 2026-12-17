import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { BankAccount } from '../models/BankAccount.js';
import { Transaction } from '../models/Transaction.js';
import { Notification } from '../models/Notification.js';
import { AirtimeRecharge } from '../models/AirtimeRecharge.js';
import { BillPayment } from '../models/BillPayment.js';
import { User } from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { generateReference, toMinorUnits, formatMinorToETB } from '../utils/currency.js';
import { recordAudit } from '../utils/audit.js';

async function verifyTransactionPin(userId, pin) {
  if (!pin || !/^\d{4}$/.test(String(pin))) {
    throw new AppError('A valid 4-digit transaction PIN is required.', 400);
  }
  const user = await User.findById(userId).select('+transactionPinHash');
  if (!user || !user.transactionPinHash) {
    throw new AppError('Transaction PIN is not configured for this account.', 400);
  }
  const isMatch = await bcrypt.compare(String(pin), user.transactionPinHash);
  if (!isMatch) {
    throw new AppError('Invalid transaction PIN.', 401);
  }
}

async function runWithOptionalTransaction(workFn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await workFn(session);
    });
    return result;
  } catch (err) {
    // Standalone MongoDB instances (non-replica set) do not support multi-document sessions
    const msg = err?.message || '';
    if (
      msg.includes('Transaction numbers are only allowed on a replica set member') ||
      msg.includes('sessions are not supported')
    ) {
      return await workFn(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

export async function executeTransfer({
  user,
  senderAccountId,
  recipientAccountNumber,
  amount,
  description = '',
  pin,
  idempotencyKey,
  ipAddress = '',
}) {
  if (!recipientAccountNumber) {
    throw new AppError('Recipient account number is required.', 400);
  }

  let amountMinor;
  try {
    amountMinor = toMinorUnits(amount);
  } catch (err) {
    throw new AppError(err.message, 400);
  }

  if (idempotencyKey) {
    const existing = await Transaction.findOne({ idempotencyKey });
    if (existing) {
      throw new AppError(
        `Duplicate transfer prevented. Reference: ${existing.referenceNumber}`,
        409
      );
    }
  }

  await verifyTransactionPin(user._id, pin);

  const cleanRecipientAcc = String(recipientAccountNumber).trim();

  const result = await runWithOptionalTransaction(async (session) => {
    const opts = session ? { session, new: true } : { new: true };

    const senderQuery = senderAccountId
      ? { _id: senderAccountId, user: user._id }
      : { user: user._id };

    const senderAccount = await BankAccount.findOne(senderQuery, null, session ? { session } : {});
    if (!senderAccount) {
      throw new AppError('Sender account not found.', 404);
    }
    if (senderAccount.status !== 'active') {
      throw new AppError(`Sender account is ${senderAccount.status}.`, 403);
    }

    const recipientAccount = await BankAccount.findOne(
      { accountNumber: cleanRecipientAcc },
      null,
      session ? { session } : {}
    ).populate('user', 'fullName status');

    if (!recipientAccount || !recipientAccount.user) {
      throw new AppError('Recipient demo account not found.', 404);
    }
    if (recipientAccount.status !== 'active' || recipientAccount.user.status !== 'active') {
      throw new AppError('Recipient account is not active.', 403);
    }
    if (String(recipientAccount._id) === String(senderAccount._id)) {
      throw new AppError('Cannot transfer funds to the same account.', 400);
    }

    // Atomic conditional debit prevents race conditions and negative balances
    const debitedSender = await BankAccount.findOneAndUpdate(
      {
        _id: senderAccount._id,
        status: 'active',
        balanceMinor: { $gte: amountMinor },
      },
      { $inc: { balanceMinor: -amountMinor } },
      opts
    );

    if (!debitedSender) {
      throw new AppError('Insufficient demo balance for this transfer.', 400);
    }

    const creditedRecipient = await BankAccount.findOneAndUpdate(
      { _id: recipientAccount._id, status: 'active' },
      { $inc: { balanceMinor: amountMinor } },
      opts
    );

    if (!creditedRecipient) {
      throw new AppError('Failed to credit recipient account.', 500);
    }

    const referenceNumber = generateReference('TRF');
    const [txn] = await Transaction.create(
      [
        {
          referenceNumber,
          idempotencyKey: idempotencyKey || undefined,
          type: 'TRANSFER',
          senderAccount: senderAccount._id,
          recipientAccount: recipientAccount._id,
          senderUser: user._id,
          recipientUser: recipientAccount.user._id,
          senderName: user.fullName,
          recipientName: recipientAccount.user.fullName,
          senderAccountNumber: senderAccount.accountNumber,
          recipientAccountNumber: recipientAccount.accountNumber,
          amountMinor,
          currency: 'ETB',
          description: description.trim() || 'Demo Fund Transfer',
          status: 'COMPLETED',
        },
      ],
      session ? { session } : {}
    );

    return { txn, debitedSender, recipientAccount };
  });

  await Notification.insertMany([
    {
      user: user._id,
      title: 'Transfer Sent',
      message: `Sent ${formatMinorToETB(amountMinor)} to ${result.recipientAccount.user.fullName} (Ref: ${result.txn.referenceNumber}).`,
      category: 'TRANSFER',
    },
    {
      user: result.recipientAccount.user._id,
      title: 'Money Received',
      message: `Received ${formatMinorToETB(amountMinor)} from ${user.fullName} (Ref: ${result.txn.referenceNumber}).`,
      category: 'TRANSFER',
    },
  ]);

  await recordAudit({
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'DEMO_TRANSFER',
    targetType: 'Transaction',
    targetId: result.txn._id,
    details: `Transferred ${amountMinor} minor ETB to ${cleanRecipientAcc}`,
    ipAddress,
    status: 'SUCCESS',
  });

  return {
    transaction: result.txn,
    updatedBalanceMinor: result.debitedSender.balanceMinor,
  };
}

export async function executeAirtimeRecharge({
  user,
  accountId,
  phoneNumber,
  networkProvider,
  amount,
  pin,
  ipAddress = '',
}) {
  if (!phoneNumber || !/^[+\d\s-]{9,15}$/.test(String(phoneNumber).trim())) {
    throw new AppError('Please provide a valid mobile phone number.', 400);
  }
  const allowedProviders = ['Ethio Telecom', 'Safaricom Ethiopia'];
  if (!allowedProviders.includes(networkProvider)) {
    throw new AppError('Unsupported network provider.', 400);
  }

  let amountMinor;
  try {
    amountMinor = toMinorUnits(amount);
  } catch (err) {
    throw new AppError(err.message, 400);
  }

  await verifyTransactionPin(user._id, pin);

  const accountFilter = accountId
    ? { _id: accountId, user: user._id, status: 'active' }
    : { user: user._id, status: 'active' };

  const debitedAccount = await BankAccount.findOneAndUpdate(
    { ...accountFilter, balanceMinor: { $gte: amountMinor } },
    { $inc: { balanceMinor: -amountMinor } },
    { new: true }
  );

  if (!debitedAccount) {
    throw new AppError('Insufficient demo balance or inactive account.', 400);
  }

  const referenceNumber = generateReference('AIR');
  const receiptNumber = generateReference('RCPT');

  const txn = await Transaction.create({
    referenceNumber,
    type: 'AIRTIME',
    senderAccount: debitedAccount._id,
    senderUser: user._id,
    senderName: user.fullName,
    recipientName: `${networkProvider} (${phoneNumber.trim()})`,
    senderAccountNumber: debitedAccount.accountNumber,
    amountMinor,
    currency: 'ETB',
    description: `Airtime recharge for ${phoneNumber.trim()}`,
    status: 'COMPLETED',
    metadata: { phoneNumber: phoneNumber.trim(), networkProvider },
  });

  const recharge = await AirtimeRecharge.create({
    user: user._id,
    account: debitedAccount._id,
    transaction: txn._id,
    phoneNumber: phoneNumber.trim(),
    networkProvider,
    amountMinor,
    receiptNumber,
    status: 'COMPLETED',
  });

  await Notification.create({
    user: user._id,
    title: 'Airtime Recharged',
    message: `Recharged ${formatMinorToETB(amountMinor)} to ${phoneNumber.trim()} (${networkProvider}). Receipt: ${receiptNumber}.`,
    category: 'AIRTIME',
  });

  await recordAudit({
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'AIRTIME_RECHARGE',
    targetType: 'AirtimeRecharge',
    targetId: recharge._id,
    details: `Airtime ${amountMinor} minor ETB for ${phoneNumber.trim()}`,
    ipAddress,
    status: 'SUCCESS',
  });

  return {
    recharge,
    transaction: txn,
    updatedBalanceMinor: debitedAccount.balanceMinor,
  };
}

export async function executeBillPayment({
  user,
  accountId,
  category,
  providerName,
  customerReference,
  amount,
  pin,
  ipAddress = '',
}) {
  const allowedCategories = ['ELECTRICITY', 'WATER', 'INTERNET', 'OTHER'];
  if (!allowedCategories.includes(category)) {
    throw new AppError('Invalid bill category.', 400);
  }
  if (!providerName || !customerReference) {
    throw new AppError('Provider name and customer reference are required.', 400);
  }

  let amountMinor;
  try {
    amountMinor = toMinorUnits(amount);
  } catch (err) {
    throw new AppError(err.message, 400);
  }

  await verifyTransactionPin(user._id, pin);

  const accountFilter = accountId
    ? { _id: accountId, user: user._id, status: 'active' }
    : { user: user._id, status: 'active' };

  const debitedAccount = await BankAccount.findOneAndUpdate(
    { ...accountFilter, balanceMinor: { $gte: amountMinor } },
    { $inc: { balanceMinor: -amountMinor } },
    { new: true }
  );

  if (!debitedAccount) {
    throw new AppError('Insufficient demo balance or inactive account.', 400);
  }

  const referenceNumber = generateReference('BILL');
  const receiptNumber = generateReference('BRCP');

  const txn = await Transaction.create({
    referenceNumber,
    type: 'BILL_PAYMENT',
    senderAccount: debitedAccount._id,
    senderUser: user._id,
    senderName: user.fullName,
    recipientName: `${providerName.trim()} (${customerReference.trim()})`,
    senderAccountNumber: debitedAccount.accountNumber,
    amountMinor,
    currency: 'ETB',
    description: `${category} bill payment - Ref ${customerReference.trim()}`,
    status: 'COMPLETED',
    metadata: {
      category,
      providerName: providerName.trim(),
      customerReference: customerReference.trim(),
    },
  });

  const billPayment = await BillPayment.create({
    user: user._id,
    account: debitedAccount._id,
    transaction: txn._id,
    category,
    providerName: providerName.trim(),
    customerReference: customerReference.trim(),
    amountMinor,
    receiptNumber,
    status: 'COMPLETED',
  });

  await Notification.create({
    user: user._id,
    title: 'Bill Payment Completed',
    message: `Paid ${formatMinorToETB(amountMinor)} to ${providerName.trim()} (Ref: ${customerReference.trim()}).`,
    category: 'BILL_PAYMENT',
  });

  await recordAudit({
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'BILL_PAYMENT',
    targetType: 'BillPayment',
    targetId: billPayment._id,
    details: `Bill ${category} ${amountMinor} minor ETB to ${providerName.trim()}`,
    ipAddress,
    status: 'SUCCESS',
  });

  return {
    billPayment,
    transaction: txn,
    updatedBalanceMinor: debitedAccount.balanceMinor,
  };
}
