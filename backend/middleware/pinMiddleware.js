const User = require('../models/User');
const { verifyPin, isPinSet } = require('../helpers/transactionHelper');

// Verify PIN middleware - checks if PIN is provided and valid
const verifyPinMiddleware = async (req, res, next) => {
  try {
    const { pin } = req.body;

    if (!pin) {
      return res.status(400).json({ message: 'PIN is required' });
    }

    // Get user from token
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if PIN is set
    if (!isPinSet(user.transactionPin)) {
      return res.status(400).json({ message: 'Transaction PIN not set. Please complete profile setup' });
    }

    // Verify PIN
    const isPinValid = await verifyPin(pin, user.transactionPin);

    if (!isPinValid) {
      return res.status(401).json({ message: 'Invalid PIN' });
    }

    next();
  } catch (error) {
    res.status(500).json({ message: 'PIN verification error', error: error.message });
  }
};

module.exports = { verifyPinMiddleware };
