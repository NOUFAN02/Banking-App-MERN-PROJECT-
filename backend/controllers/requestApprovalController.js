const Account = require('../models/Account');
const User = require('../models/User');
const DepositRequest = require('../models/DepositRequest');
const WithdrawRequest = require('../models/WithdrawRequest');
const { generateTransactionId } = require('../helpers/transactionHelper');

// GET ALL PENDING DEPOSIT REQUESTS
const getPendingDeposits = async (req, res) => {
  try {
    const deposits = await DepositRequest.find({ status: 'pending' })
      .populate('userId', 'name email phoneNumber')
      .sort({ createdAt: -1 });

    res.json(deposits);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// APPROVE DEPOSIT REQUEST
const approveDeposit = async (req, res) => {
  try {
    const { id } = req.params;
    const { comment } = req.body;

    // Find deposit request
    const depositRequest = await DepositRequest.findById(id);
    if (!depositRequest) {
      return res.status(404).json({ message: 'Deposit request not found' });
    }

    if (depositRequest.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending deposits can be approved' });
    }

    // Get account
    const account = await Account.findOne({ userId: depositRequest.userId });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Add amount to balance
    account.balance += depositRequest.amount;

    // Add transaction record
    account.transactions.push({
      type: 'deposit',
      amount: depositRequest.amount,
      description: comment || depositRequest.description || 'Approved deposit',
      transactionId: generateTransactionId(),
      method: 'Admin approval'
    });

    await account.save();

    // Update deposit request status
    depositRequest.status = 'approved';
    depositRequest.approvedBy = req.user.id;
    depositRequest.approvedAt = new Date();
    await depositRequest.save();

    res.json({ 
      message: 'Deposit approved successfully',
      depositRequest,
      newBalance: account.balance
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// REJECT DEPOSIT REQUEST
const rejectDeposit = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }

    const depositRequest = await DepositRequest.findById(id);
    if (!depositRequest) {
      return res.status(404).json({ message: 'Deposit request not found' });
    }

    if (depositRequest.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending deposits can be rejected' });
    }

    depositRequest.status = 'rejected';
    depositRequest.rejectionReason = reason;
    depositRequest.approvedBy = req.user.id;
    depositRequest.approvedAt = new Date();
    await depositRequest.save();

    res.json({ 
      message: 'Deposit rejected',
      depositRequest
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET ALL PENDING WITHDRAWAL REQUESTS
const getPendingWithdrawals = async (req, res) => {
  try {
    const withdrawals = await WithdrawRequest.find({ status: 'pending' })
      .populate('userId', 'name email phoneNumber')
      .sort({ createdAt: -1 });

    res.json(withdrawals);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// APPROVE WITHDRAWAL REQUEST
const approveWithdrawal = async (req, res) => {
  try {
    const { id } = req.params;
    const { comment } = req.body;

    // Find withdrawal request
    const withdrawalRequest = await WithdrawRequest.findById(id);
    if (!withdrawalRequest) {
      return res.status(404).json({ message: 'Withdrawal request not found' });
    }

    if (withdrawalRequest.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending withdrawals can be approved' });
    }

    // Get account
    const account = await Account.findOne({ userId: withdrawalRequest.userId });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Check if sufficient balance
    if (account.balance < withdrawalRequest.amount) {
      return res.status(400).json({ message: 'Insufficient balance in account' });
    }

    if (withdrawalRequest.requiresPhoneCall && !withdrawalRequest.callCompleted) {
      return res.status(400).json({ message: 'Phone verification must be completed before approval' });
    }

    // Deduct amount from balance
    account.balance -= withdrawalRequest.amount;

    // Add transaction record
    account.transactions.push({
      type: 'withdrawal',
      amount: withdrawalRequest.amount,
      description: comment || withdrawalRequest.description || 'Approved withdrawal',
      transactionId: generateTransactionId(),
      method: 'Admin approval'
    });

    await account.save();

    // Update withdrawal request status
    withdrawalRequest.status = 'approved';
    withdrawalRequest.approvedBy = req.user.id;
    withdrawalRequest.approvedAt = new Date();
    await withdrawalRequest.save();

    res.json({ 
      message: 'Withdrawal approved successfully',
      withdrawalRequest,
      newBalance: account.balance
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// REJECT WITHDRAWAL REQUEST
const rejectWithdrawal = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }

    const withdrawalRequest = await WithdrawRequest.findById(id);
    if (!withdrawalRequest) {
      return res.status(404).json({ message: 'Withdrawal request not found' });
    }

    if (withdrawalRequest.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending withdrawals can be rejected' });
    }

    withdrawalRequest.status = 'rejected';
    withdrawalRequest.rejectionReason = reason;
    withdrawalRequest.approvedBy = req.user.id;
    withdrawalRequest.approvedAt = new Date();
    await withdrawalRequest.save();

    res.json({ 
      message: 'Withdrawal rejected',
      withdrawalRequest
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// MARK PHONE CALL AS COMPLETED (for withdrawals > ₹50000)
const markCallCompleted = async (req, res) => {
  try {
    const { id } = req.params;

    const withdrawalRequest = await WithdrawRequest.findById(id);
    if (!withdrawalRequest) {
      return res.status(404).json({ message: 'Withdrawal request not found' });
    }

    if (!withdrawalRequest.requiresPhoneCall) {
      return res.status(400).json({ message: 'This withdrawal does not require phone verification' });
    }

    withdrawalRequest.callCompleted = true;
    await withdrawalRequest.save();

    res.json({ 
      message: 'Phone verification marked as completed',
      withdrawalRequest
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = {
  getPendingDeposits,
  approveDeposit,
  rejectDeposit,
  getPendingWithdrawals,
  approveWithdrawal,
  rejectWithdrawal,
  markCallCompleted
};
