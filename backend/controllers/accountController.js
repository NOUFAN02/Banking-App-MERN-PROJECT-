const Account = require('../models/Account');
const User = require('../models/User');
const DepositRequest = require('../models/DepositRequest');
const WithdrawRequest = require('../models/WithdrawRequest');
const { 
  checkSufficientBalance, 
  getTransactionTierRequirements,
  verifyPin,
  generateTransactionId,
  isPinSet
} = require('../helpers/transactionHelper');

// GET ACCOUNT INFO (balance, transactions)
const getAccount = async (req, res) => {
  try {
    const account = await Account.findOne({ userId: req.user.id });
    
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    res.json(account);
  } catch (err) {
    console.error('Get account error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET BALANCE
const getBalance = async (req, res) => {
  try {
    const account = await Account.findOne({ userId: req.user.id });
    
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    res.json({ 
      balance: account.balance,
      accountType: account.accountType,
      interestRate: account.interestRate
    });
  } catch (err) {
    console.error('Get balance error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// CREATE DEPOSIT REQUEST (not direct add)
const deposit = async (req, res) => {
  try {
    const { amount, description, method, referenceId } = req.body;
    const depositAmount = Number(amount);

    if (!Number.isFinite(depositAmount) || depositAmount <= 0) {
      return res.status(400).json({ message: 'Invalid amount' });
    }

    // Check if account exists
    const account = await Account.findOne({ userId: req.user.id });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Create deposit request
    const depositRequest = await DepositRequest.create({
      userId: req.user.id,
      amount: depositAmount,
      description: description || 'Deposit',
      method: method || 'upi',
      referenceId: referenceId || null
    });

    res.status(201).json({ 
      message: 'Deposit request created. Awaiting admin approval.',
      depositRequest
    });

  } catch (err) {
    console.error('Deposit error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// CREATE WITHDRAW REQUEST with tiered logic
// Under ₹5000: PIN only
// ₹5000-₹50000: PIN + Admin
// Above ₹50000: PIN + Admin + Phone Call
const withdraw = async (req, res) => {
  try {
    const { amount, description, pin, method, purpose, beneficiaryName, accountNumber, ifscCode, upiId } = req.body;
    const withdrawAmount = Number(amount);

    if (!Number.isFinite(withdrawAmount) || withdrawAmount <= 0) {
      return res.status(400).json({ message: 'Invalid amount' });
    }

    if (!pin) {
      return res.status(400).json({ message: 'PIN is required for withdrawals' });
    }

    // Get user
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!isPinSet(user.transactionPin)) {
      return res.status(400).json({ message: 'Transaction PIN not set. Please complete profile setup' });
    }

    // Verify PIN
    const isPinValid = await verifyPin(pin, user.transactionPin);
    if (!isPinValid) {
      return res.status(401).json({ message: 'Invalid PIN' });
    }

    // Check account and balance
    const account = await Account.findOne({ userId: req.user.id });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    if (!checkSufficientBalance(account.balance, withdrawAmount)) {
      return res.status(400).json({ message: 'Insufficient balance' });
    }

    // Get tier requirements
    const tierReqs = getTransactionTierRequirements(withdrawAmount);

    if (!tierReqs.requiresAdmin) {
      const transactionId = generateTransactionId();

      account.balance -= withdrawAmount;
      account.transactions.push({
        type: 'withdrawal',
        amount: withdrawAmount,
        description: description || 'Withdrawal',
        transactionId,
        method: method || 'PIN withdrawal',
        purpose: purpose || 'Other'
      });

      await account.save();

      const withdrawRequest = await WithdrawRequest.create({
        userId: req.user.id,
        amount: withdrawAmount,
        pinVerified: true,
        description: description || 'Withdrawal',
        method: method || 'aura',
        purpose: purpose || 'Other',
        beneficiaryName: beneficiaryName || user.name,
        accountNumber: accountNumber || null,
        ifscCode: ifscCode || null,
        upiId: upiId || null,
        status: 'completed',
        approvedAt: new Date()
      });

      return res.json({
        message: 'Withdrawal completed successfully.',
        balance: account.balance,
        withdrawRequest,
        tierInfo: tierReqs,
        transactionId
      });
    }

    // Create withdraw request
    const withdrawRequest = await WithdrawRequest.create({
      userId: req.user.id,
      amount: withdrawAmount,
      pinVerified: true,
      description: description || 'Withdrawal',
      method: method || 'aura',
      purpose: purpose || 'Other',
      beneficiaryName: beneficiaryName || user.name,
      accountNumber: accountNumber || null,
      ifscCode: ifscCode || null,
      upiId: upiId || null,
      requiresPhoneCall: tierReqs.requiresCall
    });

    res.status(201).json({ 
      message: `Withdrawal request created. ${tierReqs.description}`,
      withdrawRequest,
      tierInfo: tierReqs
    });

  } catch (err) {
    console.error('Withdraw error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// VERIFY PIN - standalone endpoint to verify PIN for transactions
const verifyPinEndpoint = async (req, res) => {
  try {
    const { pin } = req.body;

    if (!pin) {
      return res.status(400).json({ message: 'PIN is required' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!isPinSet(user.transactionPin)) {
      return res.status(400).json({ message: 'Transaction PIN not set. Please complete profile setup' });
    }

    const isPinValid = await verifyPin(pin, user.transactionPin);
    if (!isPinValid) {
      return res.status(401).json({ message: 'Invalid PIN' });
    }

    res.json({ message: 'PIN verified successfully' });

  } catch (err) {
    console.error('Verify PIN error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET TRANSACTION HISTORY with status
const getTransactions = async (req, res) => {
  try {
    const account = await Account.findOne({ userId: req.user.id });
    
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Sort transactions by date (newest first)
    const transactions = account.transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json(transactions);
  } catch (err) {
    console.error('Get transactions error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET PENDING REQUESTS - get user's pending deposits/withdrawals/interest
const getPendingRequests = async (req, res) => {
  try {
    const [pendingDeposits, pendingWithdrawals] = await Promise.all([
      DepositRequest.find({ userId: req.user.id, status: 'pending' }),
      WithdrawRequest.find({ userId: req.user.id, status: 'pending' })
    ]);

    res.json({
      pendingDeposits,
      pendingWithdrawals,
      totalPending: pendingDeposits.length + pendingWithdrawals.length
    });

  } catch (err) {
    console.error('Get pending requests error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET DEPOSIT HISTORY - get all deposit requests for the user
const getDepositHistory = async (req, res) => {
  try {
    const deposits = await DepositRequest.find({ userId: req.user.id })
      .sort({ createdAt: -1 });

    res.json(deposits);

  } catch (err) {
    console.error('Get deposit history error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET WITHDRAWAL HISTORY - get all withdrawal requests for the user
const getWithdrawalHistory = async (req, res) => {
  try {
    const withdrawals = await WithdrawRequest.find({ userId: req.user.id })
      .sort({ createdAt: -1 });

    console.log(`Found ${withdrawals.length} withdrawals for user ${req.user.id}`);
    res.json(withdrawals);
  } catch (err) {
    console.error('Get withdrawal history error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { 
  getAccount, 
  getBalance,
  deposit, 
  withdraw, 
  verifyPinEndpoint,
  getTransactions,
  getPendingRequests,
  getDepositHistory,
  getWithdrawalHistory
};