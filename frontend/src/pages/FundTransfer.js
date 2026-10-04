import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../lib/api';
import '../styles/Dashboard.css';

function FundTransfer() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    transferType: 'IMPS',
    beneficiary: '',
    accountNumber: '',
    ifsc: '',
    amount: '',
    remarks: '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [availableBalance, setAvailableBalance] = useState(0);

  useEffect(() => {
    fetchBalance();
  }, []);

  const fetchBalance = async () => {
    try {
      const res = await API.get('/accounts/balance');
      setAvailableBalance(res.data.balance || 0);
    } catch (err) {
      console.error('Balance fetch error:', err);
    }
  };

  function handleChange(e) {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

    setErrors(prev => ({
      ...prev,
      [e.target.name]: '',
    }));
  }

  function validate() {
    const e = {};

    if (!formData.beneficiary.trim()) {
      e.beneficiary = 'Beneficiary name is required';
    }

    if (!/^\d{9,18}$/.test(formData.accountNumber)) {
      e.accountNumber = 'Enter valid account number';
    }

    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(formData.ifsc)) {
      e.ifsc = 'Enter valid IFSC code';
    }

    const amt = parseFloat(formData.amount);

    if (!amt || amt <= 0) {
      e.amount = 'Enter valid amount';
    } else if (amt > availableBalance) {
      e.amount = 'Insufficient balance';
    }

    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);

    await new Promise(resolve => setTimeout(resolve, 1500));

    const transaction = {
      transactionId: 'TXN' + Date.now(),
      referenceNo: 'REF' + Math.floor(Math.random() * 1000000),
      date: new Date().toLocaleString('en-IN'),
      ...formData,
    };

    setReceipt(transaction);
    setSuccess(true);
    setLoading(false);
  }

  return (
    <div className="ab-page fund-transfer-page">
      <div className="ab-main">

        <div className="ab-card fund-transfer-card" style={{ maxWidth: '760px', margin: '0 auto' }}>

          {/* Header */}
          <div className="fund-transfer-header">
            <h2 className="fund-transfer-title">Fund Transfer</h2>

            <button
              className="ab-primary-btn fund-transfer-back-btn"
              onClick={() => navigate('/dashboard')}
            >
              ← Back
            </button>
          </div>

          <div className="pb-summary-card">
            <div className="pb-summary-row">
              <span className="pb-summary-label">Available Balance</span>
              <span className="pb-summary-value">₹{availableBalance.toLocaleString('en-IN')}</span>
            </div>
            <p className="pb-summary-note">Transfer money securely using IMPS, NEFT, RTGS or UPI. Your available balance is fetched live.</p>
          </div>

          {!success ? (

            <form
              className="pb-form"
              onSubmit={handleSubmit}
              style={{ marginTop: '25px' }}
            >

              {/* Transfer Type */}
              <div className="pb-field">
                <label className="pb-label">
                  Transfer Type
                </label>

                <select
                  className="pb-input"
                  name="transferType"
                  value={formData.transferType}
                  onChange={handleChange}
                >
                  <option value="IMPS">IMPS</option>
                  <option value="NEFT">NEFT</option>
                  <option value="RTGS">RTGS</option>
                  <option value="UPI">UPI</option>
                </select>
              </div>

              {/* Beneficiary */}
              <div className="pb-field">
                <label className="pb-label">
                  Beneficiary Name
                </label>

                <input
                  type="text"
                  name="beneficiary"
                  className={`pb-input ${
                    errors.beneficiary ? 'pb-input-error' : ''
                  }`}
                  placeholder="Enter beneficiary name"
                  value={formData.beneficiary}
                  onChange={handleChange}
                />

                {errors.beneficiary && (
                  <span className="pb-field-error">
                    {errors.beneficiary}
                  </span>
                )}
              </div>

              <div className="pb-form-grid">
                {/* Account Number */}
                <div className="pb-field">
                  <label className="pb-label">
                    Account Number
                  </label>

                  <input
                    type="text"
                    name="accountNumber"
                    className={`pb-input ${
                      errors.accountNumber ? 'pb-input-error' : ''
                    }`}
                    placeholder="Enter account number"
                    value={formData.accountNumber}
                    onChange={handleChange}
                  />

                  {errors.accountNumber && (
                    <span className="pb-field-error">
                      {errors.accountNumber}
                    </span>
                  )}
                </div>

                {/* IFSC */}
                <div className="pb-field">
                  <label className="pb-label">
                    IFSC Code
                  </label>

                  <input
                    type="text"
                    name="ifsc"
                    className={`pb-input ${
                      errors.ifsc ? 'pb-input-error' : ''
                    }`}
                    placeholder="SBIN0001234"
                    value={formData.ifsc}
                    onChange={handleChange}
                  />

                  {errors.ifsc && (
                    <span className="pb-field-error">
                      {errors.ifsc}
                    </span>
                  )}
                </div>
              </div>

              {/* Amount */}
              <div className="pb-field">
                <label className="pb-label">
                  Amount
                </label>

                <div className="pb-input-prefix">
                  <span className="pb-prefix">₹</span>

                  <input
                    type="number"
                    name="amount"
                    className={`pb-input no-left-radius ${
                      errors.amount ? 'pb-input-error' : ''
                    }`}
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={handleChange}
                  />
                </div>

                {errors.amount && (
                  <span className="pb-field-error">
                    {errors.amount}
                  </span>
                )}

                <span className="pb-balance-hint">
                  Available Balance:
                  ₹{availableBalance.toLocaleString('en-IN')}
                </span>
              </div>

              {/* Remarks */}
              <div className="pb-field">
                <label className="pb-label">
                  Remarks
                </label>

                <input
                  type="text"
                  name="remarks"
                  className="pb-input"
                  placeholder="Optional remarks"
                  value={formData.remarks}
                  onChange={handleChange}
                />
              </div>

              {/* Button */}
              <button
                type="submit"
                className="pb-cta"
                disabled={loading}
              >
                {loading
                  ? 'Processing Transfer...'
                  : 'Transfer Funds'}
              </button>

            </form>

          ) : (

            <div className="pb-success-body">

              <div className="pb-success-icon">
                ✓
              </div>

              <h3 className="pb-success-title">
                Transfer Successful!
              </h3>

              <p className="pb-success-sub">
                Funds transferred successfully.
              </p>

              <div className="pb-receipt">

                <div className="pb-receipt-row">
                  <span className="pb-receipt-key">
                    Transaction ID
                  </span>

                  <span className="pb-receipt-val">
                    {receipt.transactionId}
                  </span>
                </div>

                <div className="pb-receipt-row">
                  <span className="pb-receipt-key">
                    Reference No.
                  </span>

                  <span className="pb-receipt-val">
                    {receipt.referenceNo}
                  </span>
                </div>

                <div className="pb-receipt-row">
                  <span className="pb-receipt-key">
                    Beneficiary
                  </span>

                  <span className="pb-receipt-val">
                    {receipt.beneficiary}
                  </span>
                </div>

                <div className="pb-receipt-row">
                  <span className="pb-receipt-key">
                    Transfer Type
                  </span>

                  <span className="pb-receipt-val">
                    {receipt.transferType}
                  </span>
                </div>

                <div className="pb-receipt-row">
                  <span className="pb-receipt-key">
                    Amount
                  </span>

                  <span className="pb-receipt-val pb-status-ok">
                    ₹{Number(receipt.amount).toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="pb-receipt-row">
                  <span className="pb-receipt-key">
                    Date & Time
                  </span>

                  <span className="pb-receipt-val">
                    {receipt.date}
                  </span>
                </div>

              </div>

              <div className="pb-success-actions">

                <button
                  className="pb-cta-outline"
                  onClick={() => {
                    setSuccess(false);

                    setFormData({
                      transferType: 'IMPS',
                      beneficiary: '',
                      accountNumber: '',
                      ifsc: '',
                      amount: '',
                      remarks: '',
                    });
                  }}
                >
                  New Transfer
                </button>

                <button
                  className="pb-cta"
                  onClick={() => navigate('/dashboard')}
                >
                  Back to Dashboard
                </button>

              </div>

            </div>

          )}

        </div>

      </div>
    </div>
  );
}

export default FundTransfer;