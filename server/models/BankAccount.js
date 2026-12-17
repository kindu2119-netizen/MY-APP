import mongoose from 'mongoose';

const bankAccountSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    accountNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    accountType: {
      type: String,
      enum: ['Savings', 'Checking'],
      default: 'Savings',
    },
    currency: {
      type: String,
      default: 'ETB',
      immutable: true,
    },
    // Stored as integer minor currency units (santim: 100 = 1.00 ETB)
    balanceMinor: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Account balance cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'balanceMinor must be an integer',
      },
    },
    status: {
      type: String,
      enum: ['active', 'frozen', 'closed'],
      default: 'active',
    },
  },
  { timestamps: true }
);

export const BankAccount = mongoose.model('BankAccount', bankAccountSchema);
