const express = require('express');
const router = express.Router();
const { protect: authMiddleware } = require('../middleware/authMiddleware');
const {
  getBillers,
  payBill,
  getBillPaymentHistory
} = require('../controllers/billPaymentController');

router.get('/billers', authMiddleware, getBillers);
router.post('/pay', authMiddleware, payBill);
router.get('/history', authMiddleware, getBillPaymentHistory);

module.exports = router;
