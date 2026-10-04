const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/adminMiddleware');
const {
  getAllUsers,
  deleteUser,
  editUser,
  getAllTransactions,
  adjustBalance,
  getPendingDeposits,
  getPendingWithdrawals,
  approveDeposit,
  approveWithdrawal,
  rejectDeposit,
  rejectWithdrawal,
  markCallCompleted,
  creditInterest,
  creditBulkInterest
} = require('../controllers/adminController');

// User management
router.get('/users', protect, isAdmin, getAllUsers);
router.delete('/users/:id', protect, isAdmin, deleteUser);
router.put('/users/:id', protect, isAdmin, editUser);
router.put('/users/:id/balance', protect, isAdmin, adjustBalance);

// Transaction management
router.get('/transactions', protect, isAdmin, getAllTransactions);

// Deposit management
router.get('/deposits/pending', protect, isAdmin, getPendingDeposits);
router.put('/deposits/:id/approve', protect, isAdmin, approveDeposit);
router.put('/deposits/:id/reject', protect, isAdmin, rejectDeposit);

// Withdrawal management
router.get('/withdrawals/pending', protect, isAdmin, getPendingWithdrawals);
router.put('/withdrawals/:id/approve', protect, isAdmin, approveWithdrawal);
router.put('/withdrawals/:id/reject', protect, isAdmin, rejectWithdrawal);
router.put('/withdrawals/:id/call-completed', protect, isAdmin, markCallCompleted);

// Interest management
router.post('/interest/credit', protect, isAdmin, creditInterest);
router.post('/interest/credit-all', protect, isAdmin, creditBulkInterest);

module.exports = router;