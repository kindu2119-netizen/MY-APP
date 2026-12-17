import { Transaction } from '../models/Transaction.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  executeTransfer,
  executeAirtimeRecharge,
  executeBillPayment,
} from '../services/bankingService.js';

export async function sendMoney(req, res, next) {
  try {
    const {
      senderAccountId,
      recipientAccountNumber,
      amount,
      description,
      pin,
      idempotencyKey,
    } = req.body;

    const result = await executeTransfer({
      user: req.user,
      senderAccountId,
      recipientAccountNumber,
      amount,
      description,
      pin,
      idempotencyKey: idempotencyKey || req.headers['idempotency-key'],
      ipAddress: req.ip,
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function rechargeAirtime(req, res, next) {
  try {
    const { accountId, phoneNumber, networkProvider, amount, pin } = req.body;
    const result = await executeAirtimeRecharge({
      user: req.user,
      accountId,
      phoneNumber,
      networkProvider,
      amount,
      pin,
      ipAddress: req.ip,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function payBill(req, res, next) {
  try {
    const { accountId, category, providerName, customerReference, amount, pin } = req.body;
    const result = await executeBillPayment({
      user: req.user,
      accountId,
      category,
      providerName,
      customerReference,
      amount,
      pin,
      ipAddress: req.ip,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getTransactions(req, res, next) {
  try {
    const {
      search = '',
      type = '',
      startDate = '',
      endDate = '',
      direction = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 10,
    } = req.query;

    const userId = req.user._id;
    const query = {
      $or: [{ senderUser: userId }, { recipientUser: userId }],
    };

    if (direction === 'incoming') {
      delete query.$or;
      query.recipientUser = userId;
    } else if (direction === 'outgoing') {
      delete query.$or;
      query.senderUser = userId;
    }

    if (type) {
      query.type = type;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$and = [
        {
          $or: [
            { referenceNumber: regex },
            { senderName: regex },
            { recipientName: regex },
            { description: regex },
          ],
        },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const allowedSortFields = ['createdAt', 'amountMinor', 'type', 'status'];
    const safeSortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const safeOrder = sortOrder === 'asc' ? 1 : -1;

    const [transactions, total] = await Promise.all([
      Transaction.find(query)
        .sort({ [safeSortField]: safeOrder })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Transaction.countDocuments(query),
    ]);

    res.json({
      transactions,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getTransactionById(req, res, next) {
  try {
    const txn = await Transaction.findOne({
      _id: req.params.id,
      $or: [{ senderUser: req.user._id }, { recipientUser: req.user._id }],
    });
    if (!txn) {
      throw new AppError('Transaction not found.', 404);
    }
    res.json({ transaction: txn });
  } catch (err) {
    next(err);
  }
}
