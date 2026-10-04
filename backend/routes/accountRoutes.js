const express = require('express');
const router = express.Router();
const { protect: authMiddleware } = require('../middleware/authMiddleware');
const { 
  getAccount, 
  getBalance,
  deposit, 
  withdraw, 
  verifyPinEndpoint,
  getTransactions,
  getPendingRequests,
  getDepositHistory,
  getWithdrawalHistory
} = require('../controllers/accountController');

// All routes are protected (need JWT token)
router.get('/', authMiddleware, getAccount);
router.get('/balance', authMiddleware, getBalance);
router.post('/deposit', authMiddleware, deposit);
router.get('/history', authMiddleware, getDepositHistory);
router.get('/deposits/history', authMiddleware, getDepositHistory);
router.post('/withdraw', authMiddleware, withdraw);
router.post('/verify-pin', authMiddleware, verifyPinEndpoint);
router.get('/transactions', authMiddleware, getTransactions);
router.get('/pending-requests', authMiddleware, getPendingRequests);
router.get('/withdrawals/history', authMiddleware, getWithdrawalHistory);

module.exports = router;