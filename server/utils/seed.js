import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { BankAccount } from '../models/BankAccount.js';
import { Notification } from '../models/Notification.js';

async function seed() {
  await connectDatabase();

  const existingAdmin = await User.findOne({ email: 'admin@ethiopay.demo' });
  if (!existingAdmin) {
    const admin = await User.create({
      fullName: 'EthioPay System Admin',
      email: 'admin@ethiopay.demo',
      phoneNumber: '+251900000001',
      passwordHash: await bcrypt.hash('AdminPass123!', 12),
      transactionPinHash: await bcrypt.hash('1234', 10),
      role: 'Administrator',
    });
    await BankAccount.create({
      user: admin._id,
      accountNumber: '1000000000001',
      accountType: 'Checking',
      balanceMinor: 5000000,
    });
  }

  const demoCustomers = [
    {
      fullName: 'Abebe Bikila',
      email: 'abebe@ethiopay.demo',
      phoneNumber: '+251911223344',
      accountNumber: '1000100000001',
      balanceMinor: 2500000, // 25,000.00 ETB
    },
    {
      fullName: 'Tigist Lemma',
      email: 'tigist@ethiopay.demo',
      phoneNumber: '+251922334455',
      accountNumber: '1000100000002',
      balanceMinor: 1850000, // 18,500.00 ETB
    },
  ];

  for (const c of demoCustomers) {
    const exists = await User.findOne({ email: c.email });
    if (!exists) {
      const user = await User.create({
        fullName: c.fullName,
        email: c.email,
        phoneNumber: c.phoneNumber,
        passwordHash: await bcrypt.hash('Customer123!', 12),
        transactionPinHash: await bcrypt.hash('1234', 10),
        role: 'Customer',
      });
      await BankAccount.create({
        user: user._id,
        accountNumber: c.accountNumber,
        accountType: 'Savings',
        balanceMinor: c.balanceMinor,
      });
      await Notification.create({
        user: user._id,
        title: 'Demo Account Ready',
        message: `Demo account ${c.accountNumber} initialized.`,
        category: 'SYSTEM',
      });
    }
  }

  console.log('EthioPay demo seed completed.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
