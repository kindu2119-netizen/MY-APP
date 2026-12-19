import express from 'express';
import {
  getAdminStats,
  getAllUsers,
  updateUserStatus,
  getAllAccounts,
  updateAccountStatus,
  creditAccount,
  getAllTransactions,
  getAuditLogs,
} from '../controllers/adminController.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireRole('Administrator'));
router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.patch('/users/:id/status', updateUserStatus);
router.get('/accounts', getAllAccounts);
router.patch('/accounts/:id/status', updateAccountStatus);
router.post('/accounts/:id/credit', creditAccount);
router.get('/transactions', getAllTransactions);
router.get('/audit-logs', getAuditLogs);

export default router;
