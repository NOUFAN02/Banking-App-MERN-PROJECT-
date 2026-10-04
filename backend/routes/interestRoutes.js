const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/adminMiddleware');
const {
  getPendingInterest,
  calculateUserInterest,
  approveInterest,
  rejectInterest,
  calculateMonthlyInterestForAll
} = require('../controllers/interestController');

// All routes require admin access
router.get('/pending', protect, isAdmin, getPendingInterest);
router.post('/calculate/:userId', protect, isAdmin, calculateUserInterest);
router.post('/approve/:id', protect, isAdmin, approveInterest);
router.post('/reject/:id', protect, isAdmin, rejectInterest);
router.post('/monthly', protect, isAdmin, calculateMonthlyInterestForAll);

module.exports = router;
