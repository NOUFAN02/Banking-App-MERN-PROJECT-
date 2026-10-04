const bcrypt = require('bcryptjs');

// PIN Verification - compare provided PIN with hashed PIN stored in database
const verifyPin = async (providedPin, userPin) => {
  try {
    return await bcrypt.compare(providedPin, userPin);
  } catch (error) {
    throw new Error('PIN verification failed: ' + error.message);
  }
};

// Hash PIN function - used when creating/updating PIN
const hashPin = async (pin) => {
  try {
    return await bcrypt.hash(pin, 10);
  } catch (error) {
    throw new Error('PIN hashing failed: ' + error.message);
  }
};

// Balance Check Helper - check if user has sufficient balance
const checkSufficientBalance = (currentBalance, withdrawAmount) => {
  return currentBalance >= withdrawAmount;
};

// Transaction Limit Validator
// Under ₹5000: PIN only
// ₹5000-₹50000: PIN + Admin Approval
// Above ₹50000: PIN + Admin Approval + Phone Call
const getTransactionTierRequirements = (amount) => {
  if (amount < 5000) {
    return {
      tier: 'low',
      requiresPin: true,
      requiresAdmin: false,
      requiresCall: false,
      description: 'PIN verification only'
    };
  } else if (amount >= 5000 && amount <= 50000) {
    return {
      tier: 'medium',
      requiresPin: true,
      requiresAdmin: true,
      requiresCall: false,
      description: 'PIN + Admin approval'
    };
  } else {
    return {
      tier: 'high',
      requiresPin: true,
      requiresAdmin: true,
      requiresCall: true,
      description: 'PIN + Admin approval + Phone verification'
    };
  }
};

// Bill Payment Limit Validator - max ₹50000
const validateBillPaymentAmount = (amount) => {
  const MAX_BILL_PAYMENT = 50000;
  if (amount > MAX_BILL_PAYMENT) {
    return {
      valid: false,
      error: `Bill payment amount cannot exceed ₹${MAX_BILL_PAYMENT}`
    };
  }
  if (amount <= 0) {
    return {
      valid: false,
      error: 'Amount must be greater than 0'
    };
  }
  return { valid: true };
};

// Interest Calculation Formula
// Interest = (Principal × Annual Rate × Time in Days) / 365
// Time in Days = days elapsed in the month (or month average)
const calculateInterest = (balance, annualRate, daysElapsed = 30) => {
  // annualRate should be in decimal (e.g., 3.5 for 3.5%)
  const rateDecimal = annualRate / 100;
  const interest = (balance * rateDecimal * daysElapsed) / 365;
  return Math.round(interest * 100) / 100; // Round to 2 decimal places
};

// Generate unique transaction ID
const generateTransactionId = () => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `TXN${timestamp}${random}`;
};

// Validate phone number format (Indian format)
const validatePhoneNumber = (phone) => {
  const phoneRegex = /^[6-9]\d{9}$/; // Indian phone format
  return phoneRegex.test(phone);
};

// Validate PIN format (4 digits)
const validatePinFormat = (pin) => {
  const pinRegex = /^\d{4}$/;
  return pinRegex.test(pin);
};

// Check if PIN is set for user
const isPinSet = (userPin) => {
  return userPin !== null && userPin !== undefined && userPin !== '';
};

module.exports = {
  verifyPin,
  hashPin,
  checkSufficientBalance,
  getTransactionTierRequirements,
  validateBillPaymentAmount,
  calculateInterest,
  generateTransactionId,
  validatePhoneNumber,
  validatePinFormat,
  isPinSet
};
