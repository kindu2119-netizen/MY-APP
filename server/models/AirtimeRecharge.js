import mongoose from 'mongoose';

const airtimeRechargeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    account: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
      required: true,
    },
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      required: true,
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true,
    },
    networkProvider: {
      type: String,
      enum: ['Ethio Telecom', 'Safaricom Ethiopia'],
      required: true,
    },
    amountMinor: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'amountMinor must be an integer',
      },
    },
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ['COMPLETED', 'FAILED'],
      default: 'COMPLETED',
    },
  },
  { timestamps: true }
);

export const AirtimeRecharge = mongoose.model('AirtimeRecharge', airtimeRechargeSchema);
