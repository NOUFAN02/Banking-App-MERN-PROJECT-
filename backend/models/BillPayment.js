const mongoose = require('mongoose');

const billPaymentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  billerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Biller',
    required: false
  },
  billerName: {
    type: String,
    required: true
  },
  billType: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 1,
    max: 50000
  },
  dueDate: {
    type: Date,
    default: null
  },
  paidDate: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'cancelled'],
    default: 'pending'
  },
  pinVerified: {
    type: Boolean,
    default: false
  },
  transactionId: {
    type: String,
    unique: true,
    required: true
  },
  failureReason: {
    type: String,
    default: null
  }
}, { timestamps: true });

module.exports = mongoose.model('BillPayment', billPaymentSchema);
