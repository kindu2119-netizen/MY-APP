# EthioPay REST API Documentation

Base URL: `/api`  
Authentication: `Authorization: Bearer <jwt_token>`

## 1. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a Customer and auto-create a demo Savings account (`10,000.00 ETB` demo balance).
- `POST /api/auth/login` — Authenticate via `identifier` (email or phone) and `password`. Returns JWT + user object.
- `POST /api/auth/logout` — *(Protected)* Records logout audit event.
- `GET /api/auth/me` — *(Protected)* Returns current authenticated user profile.
- `PUT /api/auth/profile` — *(Protected)* Updates `fullName`, `phoneNumber`, and `notificationPreferences`.
- `PUT /api/auth/change-password` — *(Protected)* Verifies `currentPassword` and updates password hash.

## 2. Accounts (`/api/accounts`)
- `GET /api/accounts` — *(Protected)* Lists demo accounts owned by the authenticated user with masked numbers.
- `GET /api/accounts/lookup/:accountNumber` — *(Protected)* Verifies an active demo recipient account and returns `recipientName` for transfer confirmation.

## 3. Banking Operations (`/api/banking`)
- `POST /api/banking/transfers` — *(Protected)* Executes atomic demo transfer (`recipientAccountNumber`, `amount`, `description`, `pin`, `idempotencyKey`).
- `POST /api/banking/airtime` — *(Protected)* Simulates airtime recharge (`phoneNumber`, `networkProvider`, `amount`, `pin`).
- `POST /api/banking/bills` — *(Protected)* Simulates utility bill payment (`category`, `providerName`, `customerReference`, `amount`, `pin`).
- `GET /api/banking/transactions` — *(Protected)* Paginated, filterable (`search`, `type`, `direction`, `startDate`, `endDate`), sortable transaction history.
- `GET /api/banking/transactions/:id` — *(Protected)* Returns single transaction owned by the user.

## 4. Beneficiaries (`/api/beneficiaries`)
- `GET /api/beneficiaries` — *(Protected)* Lists user's saved beneficiaries.
- `POST /api/beneficiaries` — *(Protected)* Adds a beneficiary after verifying the demo account exists.
- `PUT /api/beneficiaries/:id` — *(Protected)* Updates nickname/name/notes (ownership checked).
- `DELETE /api/beneficiaries/:id` — *(Protected)* Deletes beneficiary (ownership checked).

## 5. Notifications (`/api/notifications`)
- `GET /api/notifications` — *(Protected)* Lists up to 50 recent notifications + `unreadCount`.
- `PUT /api/notifications/:id/read` — *(Protected)* Marks a notification as read.
- `PUT /api/notifications/read-all` — *(Protected)* Marks all user notifications as read.

## 6. Administrator (`/api/admin`)
*(Protected + `Administrator` role required; returns `403` for Customers)*
- `GET /api/admin/stats` — Total users, accounts, transactions, volume, and monthly aggregation.
- `GET /api/admin/users` — Searchable user list.
- `PATCH /api/admin/users/:id/status` — Activate or suspend a customer.
- `GET /api/admin/accounts` — List all demo accounts.
- `PATCH /api/admin/accounts/:id/status` — Set account status (`active`, `frozen`, `closed`).
- `GET /api/admin/transactions` — Monitor all simulated transactions.
- `GET /api/admin/audit-logs` — View latest 100 security & operational audit logs.
