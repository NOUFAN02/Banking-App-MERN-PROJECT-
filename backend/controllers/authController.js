const User = require('../models/User');
const Account = require('../models/Account');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { hashPin, validatePhoneNumber, validatePinFormat } = require('../helpers/transactionHelper');

// SIGNUP
const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Encrypt the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save user to database
    const user = await User.create({
      name,
      email,
      password: hashedPassword
    });

    // Automatically create a bank account for the new user
    await Account.create({ userId: user._id });

    res.status(201).json({ message: 'Account created successfully!' });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// LOGIN
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // Create JWT token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: { 
        id: user._id, 
        name: user.name, 
        email: user.email, 
        role: user.role,
        profileComplete: user.profileComplete,
        kycStatus: user.kycStatus
      }
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// SETUP PROFILE - Save all setup fields, hash PIN, set profileComplete=true
const setupProfile = async (req, res) => {
  try {
    const {
      fullName,
      dateOfBirth,
      gender,
      phoneNumber,
      address,
      city,
      state,
      pincode,
      branchCode,
      accountNumber,
      transactionPin,
      securityQuestion,
      securityAnswer,
      recoveryEmail,
      profilePicture
    } = req.body;

    // Validate inputs
    if (!fullName || !dateOfBirth || !gender || !phoneNumber || !address || !city || !state || !pincode || !branchCode || !accountNumber || !transactionPin || !securityQuestion || !securityAnswer) {
      return res.status(400).json({ message: 'Please complete all required setup fields' });
    }

    if (!validatePhoneNumber(phoneNumber)) {
      return res.status(400).json({ message: 'Invalid phone number format' });
    }

    if (!validatePinFormat(transactionPin)) {
      return res.status(400).json({ message: 'PIN must be 4 digits' });
    }

    if (!/^[1-9][0-9]{11}$/.test(accountNumber)) {
      return res.status(400).json({ message: 'Account number must be 12 digits and not start with 0' });
    }

    if (!/^[0-9]{6}$/.test(pincode)) {
      return res.status(400).json({ message: 'Pincode must be 6 digits' });
    }

    const existingUserWithAccountNumber = await User.findOne({ accountNumber, _id: { $ne: req.user.id } });
    if (existingUserWithAccountNumber) {
      return res.status(400).json({ message: 'Account number already in use' });
    }

    const hashedPin = await hashPin(transactionPin);
    console.log('setupProfile request:', { userId: req.user.id, body: req.body });

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.name = fullName;
    user.dateOfBirth = new Date(dateOfBirth);
    user.gender = gender;
    user.phoneNumber = phoneNumber;
    user.address = address;
    user.city = city;
    user.state = state;
    user.pincode = pincode;
    user.branchCode = branchCode;
    user.accountNumber = accountNumber;
    user.transactionPin = hashedPin;
    user.securityQuestion = securityQuestion;
    user.securityAnswer = securityAnswer;
    user.recoveryEmail = recoveryEmail;
    user.profilePicture = profilePicture;
    user.profileComplete = true;
    user.kycStatus = 'pending';

    await user.save();

    console.log('savedUser fields:', {
      name: user.name,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      phoneNumber: user.phoneNumber,
      address: user.address,
      city: user.city,
      state: user.state,
      pincode: user.pincode,
      branchCode: user.branchCode,
      accountNumber: user.accountNumber,
      securityQuestion: user.securityQuestion,
      recoveryEmail: user.recoveryEmail,
      profilePicture: user.profilePicture,
      profileComplete: user.profileComplete,
      kycStatus: user.kycStatus
    });

    const userResponse = user.toObject();
    delete userResponse.password;

    res.json({ 
      message: 'Profile setup completed successfully!',
      user: userResponse
    });
  } catch (err) {
    console.error('setupProfile error:', err);
    if (err.code === 11000) {
      const duplicateField = Object.keys(err.keyValue || {})[0];
      const message = duplicateField === 'accountNumber'
        ? 'Account number already in use'
        : `${duplicateField} already exists`;
      return res.status(400).json({ message });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// CHECK SETUP - Check if profileComplete is true
const checkSetup = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('profileComplete kycStatus phoneNumber address');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      profileComplete: user.profileComplete,
      kycStatus: user.kycStatus,
      phoneNumber: user.phoneNumber,
      address: user.address
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { signup, login, setupProfile, checkSetup };