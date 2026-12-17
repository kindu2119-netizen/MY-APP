import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    referenceNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['TRANSFER', 'AIRTIME', 'BILL_PAYMENT', 'DEPOSIT'],
      required: true,
      index: true,
    },
    senderAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
      index: true,
    },
    recipientAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
      index: true,
    },
    senderUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    recipientUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    senderName: { type: String, trim: true },
    recipientName: { type: String, trim: true },
    senderAccountNumber: { type: String, trim: true },
    recipientAccountNumber: { type: String, trim: true },
    amountMinor: {
      type: Number,
      required: true,
      min: [1, 'Transaction amount must be at least 1 minor unit'],
      validate: {
        validator: Number.isInteger,
        message: 'amountMinor must be an integer',
      },
    },
    currency: {
      type: String,
      default: 'ETB',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 250,
    },
    status: {
      type: String,
      enum: ['COMPLETED', 'FAILED', 'PENDING'],
      default: 'COMPLETED',
      index: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ createdAt: -1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);
