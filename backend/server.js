require('dotenv').config();

const cors = require('cors');
const express = require('express');
const mongoose = require('mongoose');

const accountRoutes = require('./routes/accountRoutes');
const adminRoutes = require('./routes/adminRoutes');
const authRoutes = require('./routes/authRoutes');
const billPaymentRoutes = require('./routes/billPaymentRoutes');
const interestRoutes = require('./routes/interestRoutes');

const { MONGO_URI, JWT_SECRET } = process.env;
const port = Number(process.env.PORT || 5000);

if (!MONGO_URI) {
  throw new Error('MONGO_URI is required. Set it in backend/.env.');
}

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is required. Set it in backend/.env.');
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/accounts', accountRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/bill', billPaymentRoutes);
app.use('/api/interest', interestRoutes);

async function startServer() {
  await mongoose.connect(MONGO_URI);
  app.listen(port, () => {
    console.log(`Banking API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start the banking API:', error);
  process.exitCode = 1;
});
