import mongoose from 'mongoose';

const beneficiarySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    nickname: {
      type: String,
      required: [true, 'Beneficiary nickname is required'],
      trim: true,
      maxlength: 60,
    },
    accountNumber: {
      type: String,
      required: [true, 'Account number is required'],
      trim: true,
    },
    recipientName: {
      type: String,
      required: [true, 'Recipient name is required'],
      trim: true,
      maxlength: 100,
    },
    bankName: {
      type: String,
      default: 'EthioPay Demo Bank',
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 150,
    },
  },
  { timestamps: true }
);

beneficiarySchema.index({ user: 1, accountNumber: 1 }, { unique: true });

export const Beneficiary = mongoose.model('Beneficiary', beneficiarySchema);
