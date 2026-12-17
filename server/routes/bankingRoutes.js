import express from 'express';
import {
  sendMoney,
  rechargeAirtime,
  payBill,
  getTransactions,
  getTransactionById,
} from '../controllers/bankingController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.post('/transfers', sendMoney);
router.post('/airtime', rechargeAirtime);
router.post('/bills', payBill);
router.get('/transactions', getTransactions);
router.get('/transactions/:id', getTransactionById);

export default router;
