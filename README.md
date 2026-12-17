# EthioPay – Online Banking System (Educational Demo)

**EthioPay** is a full-stack online banking demonstration application built with **React.js**, **Node.js**, **Express.js**, and **MongoDB**.

> **Disclaimer:** EthioPay is strictly an educational and demonstration application. All bank accounts, balances, transfers, airtime recharges, and utility bill payments are simulated. It does not connect to real bank accounts or process real money, and it is not certified as a production banking system.

## Tech Stack
- **Frontend:** React.js, React Router, Axios, Chart.js (`react-chartjs-2`), Lucide React, `qrcode.react`, CSS3
- **Backend:** Node.js, Express.js, Mongoose (MongoDB), JWT, bcryptjs, Helmet, CORS, `express-rate-limit`
- **Testing:** Node.js built-in test runner (`node:test`), Supertest, `mongodb-memory-server`

## Project Structure
```text
ethio-pay/
├── client/          # React + Vite frontend
├── server/          # Express + Mongoose REST API
├── docs/            # Academic documentation & API specification
├── .gitignore
└── README.md
```

## Setup & Running Locally

### 1. Backend (`server/`)
1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a strong `JWT_SECRET`.
2. Install dependencies:
   ```bash
   cd server
   npm install
   ```
3. (Optional) Seed demo Customer and Administrator accounts:
   ```bash
   npm run seed
   ```
4. Start the API server:
   ```bash
   npm run dev
   ```

### 2. Frontend (`client/`)
1. Copy `client/.env.example` to `client/.env` (`VITE_API_URL=http://localhost:5000/api`).
2. Install dependencies and start Vite:
   ```bash
   cd client
   npm install
   npm run dev
   ```

### 3. Run Automated Tests
```bash
cd server
npm test
```

## Deployment Guide
- **Frontend:** Deploy `ethio-pay/client` to **Vercel** or **Netlify** (`Build Command: npm run build`, `Output Directory: dist`, `VITE_API_URL` pointing to your deployed backend `/api`).
- **Backend:** Deploy `ethio-pay/server` to **Render**, **Railway**, or a VPS with `MONGODB_URI` (e.g., MongoDB Atlas), `JWT_SECRET`, `CLIENT_URL`, and `NODE_ENV=production`.
- **Security Note:** Never commit `.env` files, database credentials, or JWT secrets to GitHub.
