import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { User } from './models/User.js';
import { BankAccount } from './models/BankAccount.js';
import { Notification } from './models/Notification.js';

const PORT = process.env.PORT || 5000;

async function startDemoServer() {
  const mongod = await MongoMemoryServer.create({
    instance: { launchTimeout: 60000 },
  });
  await connectDatabase(mongod.getUri());
  console.log('Connected to local in-memory MongoDB for demo');

  const admin = await User.create({
    fullName: 'EthioPay System Admin',
    email: 'admin@ethiopay.demo',
    phoneNumber: '+251900000001',
    passwordHash: await bcrypt.hash('AdminPass123!', 10),
    transactionPinHash: await bcrypt.hash('1234', 10),
    role: 'Administrator',
  });
  await BankAccount.create({
    user: admin._id,
    accountNumber: '1000000000001',
    accountType: 'Checking',
    balanceMinor: 5000000,
  });

  const demoCustomers = [
    {
      fullName: 'Abebe Bikila',
      email: 'abebe@ethiopay.demo',
      phoneNumber: '+251911223344',
      accountNumber: '1000100000001',
      balanceMinor: 2500000,
    },
    {
      fullName: 'Tigist Lemma',
      email: 'tigist@ethiopay.demo',
      phoneNumber: '+251922334455',
      accountNumber: '1000100000002',
      balanceMinor: 1850000,
    },
  ];

  for (const c of demoCustomers) {
    const user = await User.create({
      fullName: c.fullName,
      email: c.email,
      phoneNumber: c.phoneNumber,
      passwordHash: await bcrypt.hash('Customer123!', 10),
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

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`EthioPay demo server running on http://localhost:${PORT}`);
    console.log('Demo Customer: abebe@ethiopay.demo / Customer123! (PIN: 1234)');
    console.log('Demo Admin:    admin@ethiopay.demo / AdminPass123!');
  });
}

startDemoServer().catch((err) => {
  console.error('Failed to start demo server:', err);
  process.exit(1);
});
