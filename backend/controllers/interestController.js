const Account = require('../models/Account');
const User = require('../models/User');
const Interest = require('../models/Interest');
const { calculateInterest } = require('../helpers/transactionHelper');

// GET ALL PENDING INTEREST REQUESTS
const getPendingInterest = async (req, res) => {
  try {
    const interests = await Interest.find({ status: 'pending' })
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });

    res.json(interests);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// CALCULATE INTEREST FOR A USER
// Formula: (balance × annual rate × days/365)
const calculateUserInterest = async (req, res) => {
  try {
    const { userId } = req.params;
    const { daysElapsed } = req.body;

    // Get user's account
    const account = await Account.findOne({ userId });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Get current date info
    const now = new Date();
    const month = now.getMonth() + 1; // 1-12
    const year = now.getFullYear();

    // Calculate interest
    const calculatedDays = daysElapsed || 30; // Default to 30 days
    const interestAmount = calculateInterest(
      account.balance,
      account.interestRate,
      calculatedDays
    );

    // Check if interest already calculated for this month
    const existingInterest = await Interest.findOne({
      userId,
      month,
      year,
      status: 'pending'
    });

    if (existingInterest) {
      return res.status(400).json({ 
        message: 'Interest already calculated for this month',
        existingInterest
      });
    }

    // Create interest record
    const interest = await Interest.create({
      userId,
      amount: interestAmount,
      calculatedOn: account.balance,
      month,
      year
    });

    res.status(201).json({
      message: 'Interest calculated successfully',
      interest,
      details: {
        principal: account.balance,
        rate: account.interestRate,
        daysElapsed: calculatedDays,
        calculatedInterest: interestAmount
      }
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// APPROVE INTEREST REQUEST
const approveInterest = async (req, res) => {
  try {
    const { id } = req.params;

    // Find interest record
    const interest = await Interest.findById(id);
    if (!interest) {
      return res.status(404).json({ message: 'Interest record not found' });
    }

    if (interest.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending interest can be approved' });
    }

    // Get account
    const account = await Account.findOne({ userId: interest.userId });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Add interest to balance
    account.balance += interest.amount;

    // Add transaction record
    account.transactions.push({
      type: 'interest',
      amount: interest.amount,
      description: `Monthly interest (${interest.month}/${interest.year}) at ${account.interestRate}%`
    });

    await account.save();

    // Update interest record
    interest.status = 'approved';
    interest.approvedBy = req.user.id;
    interest.approvedAt = new Date();
    await interest.save();

    res.json({
      message: 'Interest approved and added to account',
      interest,
      newBalance: account.balance
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// REJECT INTEREST REQUEST
const rejectInterest = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }

    const interest = await Interest.findById(id);
    if (!interest) {
      return res.status(404).json({ message: 'Interest record not found' });
    }

    if (interest.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending interest can be rejected' });
    }

    interest.status = 'rejected';
    interest.rejectionReason = reason;
    interest.approvedBy = req.user.id;
    interest.approvedAt = new Date();
    await interest.save();

    res.json({
      message: 'Interest request rejected',
      interest
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// CALCULATE INTEREST FOR ALL USERS (BONUS)
const calculateMonthlyInterestForAll = async (req, res) => {
  try {
    // Get current date
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    // Get all accounts
    const allAccounts = await Account.find().populate('userId', 'role');

    const results = [];

    // Skip admin accounts
    for (const account of allAccounts) {
      // Skip if user is admin
      if (account.userId.role === 'admin') continue;

      // Check if interest already created for this month
      const existingInterest = await Interest.findOne({
        userId: account.userId._id,
        month,
        year
      });

      if (existingInterest) {
        results.push({
          userId: account.userId._id,
          status: 'skipped',
          reason: 'Interest already created for this month'
        });
        continue;
      }

      // Calculate interest
      const interestAmount = calculateInterest(
        account.balance,
        account.interestRate,
        30
      );

      // Create interest record
      const interest = await Interest.create({
        userId: account.userId._id,
        amount: interestAmount,
        calculatedOn: account.balance,
        month,
        year
      });

      results.push({
        userId: account.userId._id,
        status: 'created',
        amount: interestAmount,
        interestId: interest._id
      });
    }

    res.json({
      message: 'Monthly interest calculation completed',
      processedAccounts: allAccounts.filter(acc => acc.userId.role !== 'admin').length,
      results
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = {
  getPendingInterest,
  calculateUserInterest,
  approveInterest,
  rejectInterest,
  calculateMonthlyInterestForAll
};
