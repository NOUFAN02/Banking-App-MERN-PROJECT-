const User = require('../models/User');
const Account = require('../models/Account');
const DepositRequest = require('../models/DepositRequest');
const WithdrawRequest = require('../models/WithdrawRequest');
const { generateTransactionId } = require('../helpers/transactionHelper');

// Get all users with their account balances
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password');
    const usersWithAccounts = await Promise.all(
      users.map(async (user) => {
        const account = await Account.findOne({ userId: user._id });
        return {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          balance: account ? account.balance : 0,
          accountId: account ? account._id : null
        };
      })
    );
    res.json(usersWithAccounts);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Delete a user and their account
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') return res.status(400).json({ message: 'Cannot delete admin' });
    await Account.findOneAndDelete({ userId: req.params.id });
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Edit user details
const editUser = async (req, res) => {
  try {
    const { name, email } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email },
      { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get all transactions across all accounts
const getAllTransactions = async (req, res) => {
  try {
    const accounts = await Account.find().populate('userId', 'name email');
    const allTransactions = [];
    accounts.forEach(account => {
      account.transactions.forEach(tx => {
        allTransactions.push({
          ...tx.toObject(),
          userName: account.userId?.name,
          userEmail: account.userId?.email,
          accountId: account._id
        });
      });
    });
    allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json(allTransactions);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Manually adjust a user's balance
const adjustBalance = async (req, res) => {
  try {
    const { amount, type, description } = req.body;
    const adjustmentAmount = Number(amount);
    const account = await Account.findOne({ userId: req.params.id });
    if (!account) return res.status(404).json({ message: 'Account not found' });

    if (!['deposit', 'withdrawal'].includes(type)) {
      return res.status(400).json({ message: 'Invalid adjustment type' });
    }

    if (!Number.isFinite(adjustmentAmount) || adjustmentAmount <= 0) {
      return res.status(400).json({ message: 'Invalid amount' });
    }

    if (type === 'withdrawal' && account.balance < adjustmentAmount) {
      return res.status(400).json({ message: 'Insufficient balance' });
    }

    if (type === 'deposit') {
      account.balance += adjustmentAmount;
    } else {
      account.balance -= adjustmentAmount;
    }

    account.transactions.push({
      type,
      amount: adjustmentAmount,
      description: description || `Admin ${type}`,
      date: new Date(),
      transactionId: generateTransactionId(),
      method: 'Admin adjustment',
      status: 'completed'
    });

    await account.save();
    res.json({ message: 'Balance updated', balance: account.balance });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET PENDING DEPOSITS
const getPendingDeposits = async (req, res) => {
  try {
    const deposits = await DepositRequest.find({ status: 'pending' })
      .populate('userId', 'name email phoneNumber');
    res.json(deposits);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET PENDING WITHDRAWALS
const getPendingWithdrawals = async (req, res) => {
  try {
    const withdrawals = await WithdrawRequest.find({ status: 'pending' })
      .populate('userId', 'name email phoneNumber');
    res.json(withdrawals);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// APPROVE DEPOSIT
const approveDeposit = async (req, res) => {
  try {
    const deposit = await DepositRequest.findById(req.params.id);
    if (!deposit) {
      return res.status(404).json({ message: 'Deposit request not found' });
    }
    
    if (deposit.status !== 'pending') {
      return res.status(400).json({ message: 'Deposit already processed' });
    }
    
    const account = await Account.findOne({ userId: deposit.userId });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }
    
    deposit.status = 'approved';
    deposit.approvedAt = new Date();
    await deposit.save();
    
    account.balance += deposit.amount;
    account.transactions.push({
      type: 'deposit',
      amount: deposit.amount,
      description: deposit.description || 'Deposit approved',
      date: new Date(),
      transactionId: generateTransactionId(),
      method: deposit.method || 'Admin approval',
      status: 'completed'
    });
    await account.save();
    
    res.json({ message: 'Deposit approved successfully', deposit, newBalance: account.balance });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// APPROVE WITHDRAWAL
const approveWithdrawal = async (req, res) => {
  try {
    const withdrawal = await WithdrawRequest.findById(req.params.id);
    if (!withdrawal) {
      return res.status(404).json({ message: 'Withdrawal request not found' });
    }
    
    if (withdrawal.status !== 'pending') {
      return res.status(400).json({ message: 'Withdrawal already processed' });
    }
    
    const account = await Account.findOne({ userId: withdrawal.userId });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }
    
    if (account.balance < withdrawal.amount) {
      return res.status(400).json({ message: 'Insufficient balance' });
    }
    
    withdrawal.status = 'approved';
    withdrawal.approvedAt = new Date();
    await withdrawal.save();
    
    account.balance -= withdrawal.amount;
    account.transactions.push({
      type: 'withdrawal',
      amount: withdrawal.amount,
      description: withdrawal.description || 'Withdrawal approved',
      date: new Date(),
      transactionId: generateTransactionId(),
      method: withdrawal.method || 'Admin approval',
      status: 'completed'
    });
    await account.save();
    
    res.json({ message: 'Withdrawal approved successfully', withdrawal, newBalance: account.balance });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// REJECT DEPOSIT
const rejectDeposit = async (req, res) => {
  try {
    const { reason } = req.body;
    const deposit = await DepositRequest.findById(req.params.id);
    if (!deposit) {
      return res.status(404).json({ message: 'Deposit request not found' });
    }
    
    if (deposit.status !== 'pending') {
      return res.status(400).json({ message: 'Deposit already processed' });
    }
    
    deposit.status = 'rejected';
    deposit.rejectionReason = reason || 'No reason provided';
    await deposit.save();
    
    res.json({ message: 'Deposit rejected', deposit });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// REJECT WITHDRAWAL
const rejectWithdrawal = async (req, res) => {
  try {
    const { reason } = req.body;
    const withdrawal = await WithdrawRequest.findById(req.params.id);
    if (!withdrawal) {
      return res.status(404).json({ message: 'Withdrawal request not found' });
    }
    
    if (withdrawal.status !== 'pending') {
      return res.status(400).json({ message: 'Withdrawal already processed' });
    }
    
    withdrawal.status = 'rejected';
    withdrawal.rejectionReason = reason || 'No reason provided';
    await withdrawal.save();
    
    res.json({ message: 'Withdrawal rejected', withdrawal });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// MARK PHONE CALL COMPLETED
const markCallCompleted = async (req, res) => {
  try {
    const withdrawal = await WithdrawRequest.findById(req.params.id);
    if (!withdrawal) {
      return res.status(404).json({ message: 'Withdrawal request not found' });
    }
    
    withdrawal.callCompleted = true;
    await withdrawal.save();
    
    res.json({ message: 'Phone verification marked complete', withdrawal });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// CREDIT INTEREST TO SINGLE USER
const creditInterest = async (req, res) => {
  try {
    console.log('📝 Credit interest request received:', req.body);
    
    const { userId, amount, rate, month } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Invalid interest amount' });
    }
    
    const account = await Account.findOne({ userId });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Add interest to balance
    const previousBalance = account.balance;
    account.balance += amount;
    account.transactions.push({
      type: 'interest',
      amount: amount,
      description: `Interest credited for ${month} at ${rate}% p.a.`,
      date: new Date(),
      transactionId: `INT${Date.now()}`,
      method: 'System',
      status: 'completed'
    });
    await account.save();
    
    console.log(`✅ Interest credited: ₹${amount} to ${user.name}`);
    
    res.json({ 
      message: `Interest of ₹${amount.toFixed(2)} credited to ${user.name}`,
      newBalance: account.balance
    });
  } catch (err) {
    console.error('❌ Credit interest error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// CREDIT BULK INTEREST TO ALL USERS
const creditBulkInterest = async (req, res) => {
  try {
    const { rate, month } = req.body;
    const users = await User.find({ role: 'user' });
    let creditedCount = 0;
    let totalAmount = 0;
    
    for (const user of users) {
      try {
        const account = await Account.findOne({ userId: user._id });
        
        if (account && account.balance > 0) {
          const monthlyInterest = (account.balance * (rate / 100)) / 12;
          
          if (monthlyInterest > 0) {
            account.balance += monthlyInterest;
            account.transactions.push({
              type: 'interest',
              amount: monthlyInterest,
              description: `Interest credited for ${month} at ${rate}% p.a.`,
              date: new Date(),
              transactionId: `INT${Date.now()}_${user._id}`,
              method: 'System',
              status: 'completed'
            });
            await account.save();
            
            creditedCount++;
            totalAmount += monthlyInterest;
          }
        }
      } catch (userError) {
        console.error(`Error processing user ${user._id}:`, userError);
      }
    }
    
    res.json({ 
      message: `Bulk interest completed`,
      creditedCount,
      totalAmount: totalAmount
    });
  } catch (err) {
    console.error('Bulk interest error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { 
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
};