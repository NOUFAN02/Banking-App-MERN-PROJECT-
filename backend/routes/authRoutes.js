const express = require('express');
const router = express.Router();
const { signup, login, setupProfile, checkSetup } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/signup', signup);
router.post('/login', login);
router.post('/setup', protect, setupProfile);
router.get('/check-setup', protect, checkSetup);

module.exports = router;