import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { User } from '../models/User.js';
import { BankAccount } from '../models/BankAccount.js';

let mongod;
let app;
let customer1Token;
let customer1AccountNumber;
let customer2Token;
let customer2AccountNumber;
let adminToken;
let beneficiaryId;

test.before(async () => {
  process.env.JWT_SECRET = 'test_jwt_secret_for_ethiopay_integration_suite_32chars';
  process.env.JWT_EXPIRES_IN = '1h';

  mongod = await MongoMemoryServer.create({
    instance: { launchTimeout: 60000 },
  });
  await mongoose.connect(mongod.getUri());
  app = createApp();

  // Seed Administrator for RBAC tests
  const admin = await User.create({
    fullName: 'Admin User',
    email: 'admin@ethiopay.demo',
    phoneNumber: '+251900000099',
    passwordHash: await bcrypt.hash('AdminPass123!', 10),
    transactionPinHash: await bcrypt.hash('1234', 10),
    role: 'Administrator',
  });
  await BankAccount.create({
    user: admin._id,
    accountNumber: '1000999999999',
    balanceMinor: 5000000,
  });
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('1. User registration (Customer 1 & Customer 2)', async () => {
  const res1 = await request(app).post('/api/auth/register').send({
    fullName: 'Abebe Bikila',
    email: 'abebe@ethiopay.demo',
    phoneNumber: '+251911000001',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    transactionPin: '1234',
  });
  assert.equal(res1.status, 201);
  assert.ok(res1.body.token);
  assert.equal(res1.body.account.balanceMinor, 1000000);
  customer1Token = res1.body.token;
  customer1AccountNumber = res1.body.account.accountNumber;

  const res2 = await request(app).post('/api/auth/register').send({
    fullName: 'Tigist Lemma',
    email: 'tigist@ethiopay.demo',
    phoneNumber: '+251911000002',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    transactionPin: '5678',
  });
  assert.equal(res2.status, 201);
  customer2Token = res2.body.token;
  customer2AccountNumber = res2.body.account.accountNumber;
});

test('2. User login (valid credentials)', async () => {
  const res = await request(app).post('/api/auth/login').send({
    identifier: 'abebe@ethiopay.demo',
    password: 'Password123!',
  });
  assert.equal(res.status, 200);
  assert.ok(res.body.token);
});

test('3. Invalid login rejected with 401', async () => {
  const res = await request(app).post('/api/auth/login').send({
    identifier: 'abebe@ethiopay.demo',
    password: 'WrongPassword!',
  });
  assert.equal(res.status, 401);
});

test('4 & 5. Dashboard profile & account information loading', async () => {
  const meRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${customer1Token}`);
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.user.email, 'abebe@ethiopay.demo');

  const accRes = await request(app)
    .get('/api/accounts')
    .set('Authorization', `Bearer ${customer1Token}`);
  assert.equal(accRes.status, 200);
  assert.equal(accRes.body.accounts.length, 1);
  assert.equal(accRes.body.accounts[0].accountNumber, customer1AccountNumber);
});

test('6. Successful demo transfer updates balances atomically', async () => {
  const res = await request(app)
    .post('/api/banking/transfers')
    .set('Authorization', `Bearer ${customer1Token}`)
    .send({
      recipientAccountNumber: customer2AccountNumber,
      amount: 1500,
      description: 'Test transfer',
      pin: '1234',
      idempotencyKey: 'test-idem-key-001',
    });

  assert.equal(res.status, 201);
  assert.equal(res.body.updatedBalanceMinor, 850000);
  assert.equal(res.body.transaction.amountMinor, 150000);
});

test('7. Insufficient demo balance rejected', async () => {
  const res = await request(app)
    .post('/api/banking/transfers')
    .set('Authorization', `Bearer ${customer1Token}`)
    .send({
      recipientAccountNumber: customer2AccountNumber,
      amount: 999999,
      pin: '1234',
      idempotencyKey: 'test-idem-key-002',
    });
  assert.equal(res.status, 400);
});

test('8. Invalid recipient rejected with 404', async () => {
  const res = await request(app)
    .post('/api/banking/transfers')
    .set('Authorization', `Bearer ${customer1Token}`)
    .send({
      recipientAccountNumber: '1000000000999',
      amount: 100,
      pin: '1234',
      idempotencyKey: 'test-idem-key-003',
    });
  assert.equal(res.status, 404);
});

test('9. Duplicate transfer prevented via idempotency key', async () => {
  const res = await request(app)
    .post('/api/banking/transfers')
    .set('Authorization', `Bearer ${customer1Token}`)
    .send({
      recipientAccountNumber: customer2AccountNumber,
      amount: 1500,
      pin: '1234',
      idempotencyKey: 'test-idem-key-001',
    });
  assert.equal(res.status, 409);
});

test('10. Transaction history retrieval & filtering', async () => {
  const res = await request(app)
    .get('/api/banking/transactions?type=TRANSFER')
    .set('Authorization', `Bearer ${customer1Token}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.transactions.length, 1);
});

test('11. Airtime recharge simulation', async () => {
  const res = await request(app)
    .post('/api/banking/airtime')
    .set('Authorization', `Bearer ${customer1Token}`)
    .send({
      phoneNumber: '+251911000001',
      networkProvider: 'Ethio Telecom',
      amount: 50,
      pin: '1234',
    });
  assert.equal(res.status, 201);
  assert.equal(res.body.recharge.networkProvider, 'Ethio Telecom');
});

test('12. Bill payment simulation', async () => {
  const res = await request(app)
    .post('/api/banking/bills')
    .set('Authorization', `Bearer ${customer1Token}`)
    .send({
      category: 'ELECTRICITY',
      providerName: 'Ethiopian Electric Utility (Demo)',
      customerReference: 'METER-12345',
      amount: 200,
      pin: '1234',
    });
  assert.equal(res.status, 201);
  assert.equal(res.body.billPayment.category, 'ELECTRICITY');
});

test('13. Beneficiary management (Create, List, Update, Delete)', async () => {
  const createRes = await request(app)
    .post('/api/beneficiaries')
    .set('Authorization', `Bearer ${customer1Token}`)
    .send({
      nickname: 'Tigist',
      accountNumber: customer2AccountNumber,
      recipientName: 'Tigist Lemma',
    });
  assert.equal(createRes.status, 201);
  beneficiaryId = createRes.body.beneficiary._id;

  const updateRes = await request(app)
    .put(`/api/beneficiaries/${beneficiaryId}`)
    .set('Authorization', `Bearer ${customer1Token}`)
    .send({ nickname: 'Tigist Work' });
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.body.beneficiary.nickname, 'Tigist Work');

  const delRes = await request(app)
    .delete(`/api/beneficiaries/${beneficiaryId}`)
    .set('Authorization', `Bearer ${customer1Token}`);
  assert.equal(delRes.status, 200);
});

test('14. Profile & PIN update', async () => {
  const res = await request(app)
    .put('/api/auth/profile')
    .set('Authorization', `Bearer ${customer1Token}`)
    .send({ fullName: 'Abebe Bikila Updated' });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.fullName, 'Abebe Bikila Updated');

  const pinRes = await request(app)
    .put('/api/auth/change-pin')
    .set('Authorization', `Bearer ${customer1Token}`)
    .send({ currentPassword: 'Password123!', newPin: '4321', confirmNewPin: '4321' });
  assert.equal(pinRes.status, 200);
});

test('15 & 16. Admin authentication, account credit & Customer unauthorized access blocked', async () => {
  const blockedRes = await request(app)
    .get('/api/admin/stats')
    .set('Authorization', `Bearer ${customer1Token}`);
  assert.equal(blockedRes.status, 403);

  const loginRes = await request(app).post('/api/auth/login').send({
    identifier: 'admin@ethiopay.demo',
    password: 'AdminPass123!',
  });
  assert.equal(loginRes.status, 200);
  adminToken = loginRes.body.token;

  const adminStats = await request(app)
    .get('/api/admin/stats')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminStats.status, 200);
  assert.ok(adminStats.body.stats.totalUsers >= 3);

  const accsRes = await request(app)
    .get('/api/admin/accounts')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(accsRes.status, 200);
  const targetAccId = accsRes.body.accounts[0]._id;

  const creditRes = await request(app)
    .post(`/api/admin/accounts/${targetAccId}/credit`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ amount: 500, description: 'Test treasury credit' });
  assert.equal(creditRes.status, 201);
});

test('17. Logout endpoint', async () => {
  const res = await request(app)
    .post('/api/auth/logout')
    .set('Authorization', `Bearer ${customer2Token}`);
  assert.equal(res.status, 200);
});
