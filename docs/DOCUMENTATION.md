# EthioPay – Online Banking System: Project Documentation

## 1. Introduction
**EthioPay** is a web-based online banking demonstration system designed to model modern digital banking workflows—including account management, peer-to-peer demo fund transfers, QR-based account identification, airtime top-ups, utility bill payments, beneficiary management, and administrative oversight. All financial data, balances, and transactions in EthioPay are simulated for educational and demonstration purposes only.

## 2. Background
Digital banking platforms have transformed financial access by enabling customers to check balances, transfer funds, pay utility bills, and monitor transactions without visiting a physical branch. Inspired by the general user experience of Ethiopian online banking platforms, EthioPay provides an original, self-contained full-stack implementation using React.js, Node.js, Express.js, and MongoDB.

## 3. Problem Statement
Students and software engineering teams studying financial web applications often lack a complete, end-to-end reference implementation that demonstrates both modern banking UI/UX and critical backend engineering practices—such as integer minor currency accounting, duplicate-transfer prevention, role-based access control, and security audit logging.

## 4. General Objective
To design, implement, test, and document a responsive, full-stack educational online banking demonstration system (**EthioPay**) using React.js, Node.js, Express.js, and MongoDB.

## 5. Specific Objectives
- Design an original blue-and-white banking user interface with responsive desktop, tablet, and mobile layouts.
- Implement secure user registration, login, JWT session handling, and bcrypt password/PIN hashing.
- Build simulated banking modules: Send Money, Receive Money (QR code), Airtime Recharge, Bill Payment, Transaction History, Beneficiaries, and Profile/Settings.
- Implement an Administrator Dashboard for monitoring users, demo accounts, transactions, monthly charts, and audit logs.
- Enforce server-side validation, integer minor currency units, idempotency keys, and rate limiting.

## 6. Scope
- **In Scope:** Simulated user registration, demo Savings/Checking accounts, internal demo ETB transfers, simulated Ethio Telecom/Safaricom Ethiopia airtime top-ups, simulated utility bill payments, beneficiary CRUD, notifications, and admin monitoring.
- **Out of Scope:** Real-money clearing, payment gateway integration, National Bank / regulatory compliance, KYC document verification, and external inter-bank settlement.

## 7. Functional Requirements
1. **Authentication:** Registration, login via email or phone, logout, profile update, and password change.
2. **Customer Dashboard:** Balance display, masked account number, income/expense summary, Chart.js monthly chart, quick actions, and notifications.
3. **Send Money:** Recipient lookup, confirmation screen, 4-digit PIN verification, idempotency key duplicate prevention, and atomic balance update.
4. **Receive Money:** Copyable account number, QR code identification, and incoming transfer history.
5. **Airtime & Bill Payments:** Simulated mobile recharge and utility bill payments with digital receipts.
6. **Transaction History:** Search, date range filtering, type filtering, sorting, pagination, and detail modal.
7. **Beneficiary Management:** Add, view, edit, and remove saved demo recipients.
8. **Admin Dashboard:** View system statistics, manage user/account statuses, monitor transactions, and inspect audit logs.

## 8. Non-Functional Requirements
- **Usability:** Consistent blue-and-white design, clear error/success alerts, and mobile sidebar navigation.
- **Security:** Helmet headers, CORS restriction, bcrypt hashing, JWT expiration, RBAC, and rate limiting.
- **Reliability:** Integer minor currency units (`balanceMinor`, `amountMinor`) to eliminate floating-point rounding errors.
- **Maintainability:** Modular MVC/service separation on the backend and reusable React components/context on the frontend.

## 9. System Architecture
EthioPay follows a three-tier client-server architecture:
1. **Presentation Tier (`client/`):** React.js SPA using React Router, Axios with JWT interceptors, Chart.js, and `qrcode.react`.
2. **Application Tier (`server/`):** Express.js REST API with Helmet, CORS, rate limiters, JWT/RBAC middleware, controllers, and atomic banking services.
3. **Data Tier (MongoDB):** Mongoose ODM managing 8 collections with indexes and schema validation.

## 10. Use Case Descriptions
- **UC-01 Register & Open Demo Account:** A visitor submits full name, email, phone, password, and 4-digit PIN; the system creates a `User` and a `BankAccount` with 10,000.00 ETB simulated funds.
- **UC-02 Demo Fund Transfer:** A customer verifies recipient account, reviews confirmation, enters 4-digit PIN, and submits an idempotent transfer; the backend atomically debits sender and credits recipient.
- **UC-03 Admin Account Freeze:** An Administrator logs in, views demo accounts, and changes a target account status to `frozen`, preventing further outgoing transfers.

## 11. Database Design
The MongoDB schema consists of 8 collections:
1. `User` (`fullName`, `email`, `phoneNumber`, `passwordHash`, `transactionPinHash`, `role`, `status`, `notificationPreferences`)
2. `BankAccount` (`user`, `accountNumber`, `accountType`, `currency`, `balanceMinor`, `status`)
3. `Transaction` (`referenceNumber`, `idempotencyKey`, `type`, `senderAccount`, `recipientAccount`, `senderUser`, `recipientUser`, `amountMinor`, `status`)
4. `Beneficiary` (`user`, `nickname`, `accountNumber`, `recipientName`, `bankName`, `notes`)
5. `Notification` (`user`, `title`, `message`, `category`, `isRead`)
6. `BillPayment` (`user`, `account`, `transaction`, `category`, `providerName`, `customerReference`, `amountMinor`, `receiptNumber`)
7. `AirtimeRecharge` (`user`, `account`, `transaction`, `phoneNumber`, `networkProvider`, `amountMinor`, `receiptNumber`)
8. `AuditLog` (`actor`, `actorEmail`, `actorRole`, `action`, `targetType`, `targetId`, `details`, `ipAddress`, `status`)

## 12. Entity-Relationship (ER) Diagram
```mermaid
erDiagram
  USER ||--o{ BANK_ACCOUNT : owns
  USER ||--o{ BENEFICIARY : saves
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ AUDIT_LOG : triggers
  BANK_ACCOUNT ||--o{ TRANSACTION : initiates_or_receives
  TRANSACTION ||--o| BILL_PAYMENT : records
  TRANSACTION ||--o| AIRTIME_RECHARGE : records
```

## 13. Implementation
- **Backend (`ethio-pay/server/`):** Implemented in ES Modules with `config/db.js`, 8 `models/`, `middleware/` (`auth.js`, `rateLimiter.js`, `errorHandler.js`), `services/bankingService.js`, 6 `controllers/`, 6 `routes/`, `utils/currency.js`, `utils/audit.js`, and `utils/seed.js`.
- **Frontend (`ethio-pay/client/`):** Implemented with React 18, `AuthContext.jsx`, `api.js`, `DashboardLayout.jsx`, 3 public pages, 10 customer pages, and `AdminDashboardPage.jsx`.

## 14. API Documentation
Full endpoint specifications are documented in `docs/API.md`.

## 15. Testing
Automated integration tests are implemented in `server/tests/api.test.js` using `node:test`, `supertest`, and `mongodb-memory-server`, covering all 17 scenarios: registration, valid/invalid login, dashboard/account loading, atomic transfer, insufficient balance, invalid recipient, duplicate transfer prevention, transaction history filtering, airtime simulation, bill payment simulation, beneficiary CRUD, profile update, admin RBAC, unauthorized customer access block (`403`), and logout.

## 16. Security Considerations
- Passwords and 4-digit transaction PINs are hashed with `bcryptjs` and excluded from default queries (`select: false`).
- All financial calculations occur exclusively on the backend using integer minor units.
- Atomic conditional debits (`balanceMinor: { $gte: amountMinor }`) and `idempotencyKey` unique indexes prevent race conditions and duplicate transfers.
- **Important:** EthioPay is an educational demo and is **not** certified as bank-grade or production-ready without independent penetration testing and regulatory licensing.

## 17. Limitations
- Uses simulated balances only; no real payment rail or inter-bank clearing.
- Local standalone MongoDB instances without a replica set fall back to atomic single-document conditional updates rather than multi-document ACID sessions.
- No email/SMS OTP delivery service is integrated.

## 18. Future Improvements
- Two-factor authentication (2FA / TOTP) and email verification.
- Scheduled recurring transfers and standing orders.
- Exportable PDF account statements.

## 19. Conclusion
EthioPay successfully demonstrates how a modern full-stack online banking web application can be architected with clean UI/UX, strict server-side financial integrity, role-based access control, and comprehensive automated testing.
