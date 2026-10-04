const Account = require('../models/Account');
const User = require('../models/User');
const BillPayment = require('../models/BillPayment');
const Biller = require('../models/Biller');
const { 
  verifyPin, 
  validateBillPaymentAmount,
  generateTransactionId,
  checkSufficientBalance
} = require('../helpers/transactionHelper');

// GET ACTIVE BILLERS LIST
const getBillers = async (req, res) => {
  try {
    const billers = await Biller.find({ isActive: true });

    res.json(billers);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// PAY BILL - verify PIN, check balance, deduct if sufficient
const payBill = async (req, res) => {
  try {
    const { billerId, billerName, billType, amount, pin, dueDate, consumerNo, remarks } = req.body;
    const amountValue = Number(amount);

    console.log('Bill payment request:', {
      userId: req.user?.id,
      billerId,
      billerName,
      billType,
      amount: amountValue,
      dueDate,
      consumerNo,
      remarks
    });

    if (Number.isNaN(amountValue)) {
      return res.status(400).json({ message: 'Invalid payment amount' });
    }

    // Validate amount
    const amountValidation = validateBillPaymentAmount(amountValue);
    if (!amountValidation.valid) {
      return res.status(400).json({ message: amountValidation.error });
    }

    // Validate PIN
    if (!pin) {
      return res.status(400).json({ message: 'PIN is required for bill payments' });
    }

    // Get user
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify PIN
    const isPinValid = await verifyPin(pin, user.transactionPin);
    if (!isPinValid) {
      return res.status(401).json({ message: 'Invalid PIN' });
    }

    // Resolve biller info
    let biller;
    if (billerId) {
      biller = await Biller.findById(billerId);
      if (!biller) {
        return res.status(404).json({ message: 'Biller not found' });
      }
      if (!biller.isActive) {
        return res.status(400).json({ message: 'This biller is currently inactive' });
      }
    } else {
      if (!billerName) {
        return res.status(400).json({ message: 'Biller name is required' });
      }
      biller = {
        _id: null,
        name: billerName,
        category: billType || 'Utility',
        isActive: true
      };
    }

    // Get account
    const account = await Account.findOne({ userId: req.user.id });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Check balance
    if (!checkSufficientBalance(account.balance, amountValue)) {
      return res.status(400).json({ 
        message: 'Insufficient balance',
        currentBalance: account.balance,
        requiredAmount: amountValue
      });
    }

    // Parse due date, if provided.
    let parsedDueDate = null;
    if (dueDate) {
      const parsed = new Date(dueDate);
      parsedDueDate = isNaN(parsed.getTime()) ? null : parsed;
    }

    // Generate transaction ID
    const transactionId = generateTransactionId();

    // Deduct amount from balance
    account.balance -= amountValue;

    // Add transaction record
    account.transactions.push({
      type: 'bill_payment',
      amount: amountValue,
      description: `Bill payment to ${biller.name}`,
      transactionId,
      method: 'Bill Payment',
      reference: biller._id ? String(biller._id) : 'manual'
    });

    await account.save();

    // Create bill payment record
    const billPayment = await BillPayment.create({
      userId: req.user.id,
      billerId,
      billerName: biller.name,
      billType: biller.category,
      amount: amountValue,
      dueDate: parsedDueDate,
      paidDate: new Date(),
      status: 'completed',
      pinVerified: true,
      transactionId
    });

    res.status(201).json({
      message: 'Bill payment successful',
      billPayment,
      newBalance: account.balance,
      transactionDetails: {
        transactionId,
        billerName: biller.name,
        amount: amountValue,
        paidDate: new Date()
      }
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET USER'S BILL PAYMENT HISTORY
const getBillPaymentHistory = async (req, res) => {
  try {
    const payments = await BillPayment.find({ userId: req.user.id })
      .sort({ createdAt: -1 });

    res.json(payments);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ========== ADMIN ENDPOINTS ==========

// GET ALL BILL PAYMENTS (ADMIN)
const getAllBillPayments = async (req, res) => {
  try {
    const payments = await BillPayment.find()
      .populate('userId', 'name email')
      .populate('billerId', 'name category')
      .sort({ createdAt: -1 });

    res.json(payments);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// CANCEL BILL PAYMENT (ADMIN) - reverse fraudulent payment
const cancelBillPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ message: 'Cancellation reason is required' });
    }

    // Find bill payment
    const billPayment = await BillPayment.findById(id);
    if (!billPayment) {
      return res.status(404).json({ message: 'Bill payment not found' });
    }

    if (billPayment.status === 'cancelled') {
      return res.status(400).json({ message: 'Payment already cancelled' });
    }

    // Get account and refund amount
    const account = await Account.findOne({ userId: billPayment.userId });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Refund amount
    account.balance += billPayment.amount;

    // Add refund transaction
    account.transactions.push({
      type: 'bill_payment_refund',
      amount: billPayment.amount,
      description: `Refund for cancelled payment to ${billPayment.billerName} - ${reason}`,
      transactionId: generateTransactionId(),
      method: 'Bill Payment Refund',
      reference: String(billPayment._id)
    });

    await account.save();

    // Update bill payment status
    billPayment.status = 'cancelled';
    billPayment.failureReason = reason;
    await billPayment.save();

    res.json({
      message: 'Bill payment cancelled and amount refunded',
      billPayment,
      refundedAmount: billPayment.amount,
      newBalance: account.balance
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ADD NEW BILLER (ADMIN)
const addBiller = async (req, res) => {
  try {
    const { name, category, logo } = req.body;

    if (!name || !category) {
      return res.status(400).json({ message: 'Name and category are required' });
    }

    // Check if biller already exists
    const existingBiller = await Biller.findOne({ name });
    if (existingBiller) {
      return res.status(400).json({ message: 'Biller already exists' });
    }

    const biller = await Biller.create({
      name,
      category,
      logo: logo || null
    });

    res.status(201).json({
      message: 'Biller added successfully',
      biller
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// UPDATE/EDIT BILLER (ADMIN)
const updateBiller = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, logo, isActive } = req.body;

    const biller = await Biller.findByIdAndUpdate(
      id,
      { name, category, logo, isActive },
      { new: true }
    );

    if (!biller) {
      return res.status(404).json({ message: 'Biller not found' });
    }

    res.json({
      message: 'Biller updated successfully',
      biller
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = {
  getBillers,
  payBill,
  getBillPaymentHistory,
  getAllBillPayments,
  cancelBillPayment,
  addBiller,
  updateBiller
};
