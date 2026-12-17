import express from 'express';
import { getMyAccounts, lookupRecipient } from '../controllers/accountController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/', getMyAccounts);
router.get('/lookup/:accountNumber', lookupRecipient);

export default router;
