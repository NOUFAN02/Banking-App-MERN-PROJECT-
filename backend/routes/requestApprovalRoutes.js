const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/adminMiddleware');
const {
  getPendingDeposits,
  approveDeposit,
  rejectDeposit,
  getPendingWithdrawals,
  approveWithdrawal,
  rejectWithdrawal,
  markCallCompleted
} = require('../controllers/requestApprovalController');

// All routes require admin access
// DEPOSIT APPROVAL ROUTES
router.get('/deposits/pending', protect, isAdmin, getPendingDeposits);
router.put('/deposits/:id/approve', protect, isAdmin, approveDeposit);
router.put('/deposits/:id/reject', protect, isAdmin, rejectDeposit);

// WITHDRAWAL APPROVAL ROUTES
router.get('/withdrawals/pending', protect, isAdmin, getPendingWithdrawals);
router.put('/withdrawals/:id/approve', protect, isAdmin, approveWithdrawal);
router.put('/withdrawals/:id/reject', protect, isAdmin, rejectWithdrawal);
router.put('/withdrawals/:id/call-completed', protect, isAdmin, markCallCompleted);

module.exports = router;
