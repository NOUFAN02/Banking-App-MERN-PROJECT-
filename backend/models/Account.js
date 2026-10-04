const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['deposit', 'withdrawal', 'interest', 'bill_payment', 'bill_payment_refund'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  date: {
    type: Date,
    default: Date.now
  },
  description: String,
  transactionId: String,
  method: String,
  reference: String
});

const accountSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  accountType: {
    type: String,
    default: 'savings'
  },
  balance: {
    type: Number,
    default: 0
  },
  interestRate: {
    type: Number,
    default: 3.5
  },
  transactions: [transactionSchema]
}, { timestamps: true });

module.exports = mongoose.model('Account', accountSchema);
