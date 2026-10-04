import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../lib/api';
import '../styles/Withdraw.css';

const QUICK_AMOUNTS = [500, 1000, 5000, 10000, 25000, 50000];

const Withdraw = () => {
  const navigate = useNavigate();

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [transactionPin, setTransactionPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  const [balance, setBalance] = useState(null);
  const [activeTab, setActiveTab] = useState('withdraw');
  const [withdrawHistory, setWithdrawHistory] = useState([]);
  const [dailyLimitUsed, setDailyLimitUsed] = useState(0);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const dailyLimit = 50000;

  useEffect(() => {
    fetchBalance();
    fetchWithdrawHistory();
  }, []);

  const fetchBalance = async () => {
    try {
      const res = await API.get('/accounts/balance');
      setBalance(res.data.balance);
    } catch (err) {
      console.error('Balance fetch error:', err);
    }
  };

  const fetchWithdrawHistory = async () => {
    try {
      const res = await API.get('/accounts/withdrawals/history');
      console.log('Withdrawal history response:', res.data);
      setWithdrawHistory(Array.isArray(res.data) ? res.data : []);
      
      // Calculate daily limit used
      const today = new Date().toDateString();
      const todayWithdrawals = (res.data || []).filter(w => 
        w.status === 'completed' && new Date(w.createdAt).toDateString() === today
      );
      const total = todayWithdrawals.reduce((sum, w) => sum + w.amount, 0);
      setDailyLimitUsed(total);
    } catch (err) {
      console.error('History fetch error:', err);
      setWithdrawHistory([]);
    }
  };

  const handleAmountChange = (e) => {
    const val = e.target.value.replace(/\D/g, '');
    setAmount(val);
    setError('');
  };

  const handleQuickAmount = (amt) => {
    setAmount(amt.toString());
    setError('');
  };

  const validateAmount = () => {
    const n = parseInt(amount);
    if (!amount || n < 500) {
      setError('Minimum withdrawal amount is ₹500');
      return false;
    }
    if (n > 200000) {
      setError('Maximum per transaction is ₹2,00,000');
      return false;
    }
    if (n > balance) {
      setError(`Insufficient balance. Available: ₹${balance?.toLocaleString('en-IN')}`);
      return false;
    }
    if (dailyLimitUsed + n > dailyLimit) {
      setError(`Daily withdrawal limit exceeded. Remaining: ₹${(dailyLimit - dailyLimitUsed).toLocaleString('en-IN')}`);
      return false;
    }
    return true;
  };

  const validateBeneficiary = () => {
    return true;
  };

  const validatePin = () => {
    if (!transactionPin) {
      setError('Transaction PIN is required');
      return false;
    }
    if (!/^\d{4}$/.test(transactionPin)) {
      setError('PIN must be 4 digits');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAmount()) return;
    if (!validateBeneficiary()) return;
    if (!validatePin()) return;

    setLoading(true);
    setError('');
    setSuccess(null);

    try {
      const withdrawData = {
        amount: parseInt(amount),
        method: 'aura',
        purpose: 'Other',
        description: description || 'Withdrawal',
        pin: transactionPin,
      };

      const res = await API.post('/accounts/withdraw', withdrawData);

      setSuccess({
        transactionId: res.data.transactionId || res.data.withdrawRequest?._id,
        amount,
        method: 'aura',
        status: res.data.withdrawRequest?.status || 'pending',
        estimatedTime: 'Instant (within seconds)',
        message: res.data.message
      });

      setAmount('');
      setTransactionPin('');
      
      await fetchBalance();
      await fetchWithdrawHistory();
      
    } catch (err) {
      console.error('Withdraw error:', err.response?.data || err);
      setError(err.response?.data?.message || 'Withdrawal request failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      completed: { label: 'Completed', cls: 'approved' },
      approved: { label: 'Approved', cls: 'approved' },
      rejected: { label: 'Rejected', cls: 'rejected' },
      pending:  { label: 'Pending',  cls: 'pending' },
      processing: { label: 'Processing', cls: 'pending' },
    };
    const { label, cls } = map[status] || map.pending;
    return <span className={`status-badge ${cls}`}>{label}</span>;
  };

  const filteredHistory = withdrawHistory;

  const formatAmount = (n) => parseInt(n || 0).toLocaleString('en-IN');

  return (
    <div className="withdraw-page">
      <div className="withdraw-inner">

        {/* Top bar */}
        <div className="withdraw-topbar">
          <div className="withdraw-logo">
            <div className="withdraw-logo-icon">
              <svg viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="1.5" fill="none" />
              </svg>
            </div>
            <span className="withdraw-logo-text">Aura</span>
          </div>
          <div className="withdraw-balance">
            <span className="withdraw-balance-label">Available Balance</span>
            <span className="withdraw-balance-value">
              ₹{balance !== null ? balance.toLocaleString('en-IN') : '—'}
            </span>
          </div>
        </div>

        {/* Page header */}
        <div className="withdraw-header">
          <button className="back-btn" onClick={() => navigate('/dashboard')}>
            <span className="icon-text">←</span>
            Back
          </button>
          <div>
            <div className="withdraw-title">Withdraw Money</div>
            <div className="withdraw-subtitle">Securely withdraw funds from your Aura Bank account</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="withdraw-tabs">
          <button
            className={`tab-btn ${activeTab === 'withdraw' ? 'active' : ''}`}
            onClick={() => setActiveTab('withdraw')}
          >
            Withdraw
          </button>
          <button
            className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            Withdrawal History
          </button>
        </div>

        {/* WITHDRAW TAB */}
        {activeTab === 'withdraw' && (
          <>
            {error && <div className="error-message">{error}</div>}

            {success ? (
              <div className="success-card">
                <div className="success-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </div>
                <div className="success-title">Withdrawal {success.status === 'completed' ? 'Successful!' : 'Request Submitted!'}</div>
                <p className="success-note">{success.message}</p>
                <div className="success-details">
                  <div className="detail-row">
                    <span>Transaction ID</span>
                    <strong className="transaction-id">{success.transactionId}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Amount</span>
                    <strong>₹{formatAmount(success.amount)}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Method</span>
                    <strong>{success.method.toUpperCase()}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Status</span>
                    <span className={success.status === 'completed' ? 'success-pill' : 'pending-pill'}>
                      {success.status === 'completed' ? 'Completed' : 'Pending Approval'}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span>Estimated Time</span>
                    <strong>{success.estimatedTime}</strong>
                  </div>
                </div>
                <p className="success-note">
                  Funds will be credited to your account as per the estimated time.
                </p>
                <button className="new-withdraw-btn" onClick={() => setSuccess(null)}>
                  Make Another Withdrawal
                </button>
              </div>
            ) : (
              <form className="form-card" onSubmit={handleSubmit}>

                {/* Amount */}
                <div>
                  <div className="section-label">Enter Amount</div>
                  <div className="amount-wrapper">
                    <span className="rupee-symbol">₹</span>
                    <input
                      className="amount-input"
                      type="text"
                      placeholder="0"
                      value={amount}
                      onChange={handleAmountChange}
                      autoFocus
                    />
                  </div>
                  <div className="quick-amounts">
                    {QUICK_AMOUNTS.map((a) => (
                      <button
                        key={a}
                        type="button"
                        className="quick-chip"
                        onClick={() => handleQuickAmount(a)}
                      >
                        ₹{a.toLocaleString('en-IN')}
                      </button>
                    ))}
                  </div>
                  <div className="balance-info">
                    <span>Available: ₹{balance?.toLocaleString('en-IN') || '0'}</span>
                    <span>Daily Limit Left: ₹{(dailyLimit - dailyLimitUsed).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <div className="section-label">Description <span className="optional-tag">(Optional)</span></div>
                  <input
                    className="form-input"
                    type="text"
                    placeholder="e.g., Rent payment, EMI, Shopping"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                {/* Transaction PIN */}
                <div>
                  <div className="section-label">Transaction PIN <span className="required-tag">*Required</span></div>
                  <div className="pin-wrapper">
                    <input
                      className="pin-input"
                      type={showPin ? "text" : "password"}
                      placeholder="Enter 4-digit PIN"
                      value={transactionPin}
                      onChange={(e) => setTransactionPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      maxLength="4"
                    />
                    <button
                      type="button"
                      className="toggle-pin"
                      onClick={() => setShowPin(!showPin)}
                    >
                      <span className="icon-text">{showPin ? '' : '👁️‍🗨️'}</span>
                    </button>
                  </div>
                  <p className="pin-hint">PIN is required for all withdrawals for security</p>
                </div>

                {/* Warning for high amount */}
                {parseInt(amount) > 50000 && (
                  <div className="warning-box">
                    <span className="icon-text">⚠️</span>
                    <span>Amount above ₹50,000 requires admin approval and phone verification. This may take up to 2 hours.</span>
                  </div>
                )}

                {parseInt(amount) > 5000 && parseInt(amount) <= 50000 && (
                  <div className="info-box">
                    <span className="icon-text">ℹ️</span>
                    <span>Amount above ₹5,000 requires admin approval. Funds will be credited after verification.</span>
                  </div>
                )}

                {/* Submit */}
                <div>
                  <button
                    type="submit"
                    className="submit-btn"
                    disabled={loading || !amount}
                  >
                    <span className="icon-text"></span>
                    {loading
                      ? 'Processing...'
                      : `Withdraw ₹${formatAmount(amount)}`}
                  </button>
                  <p className="terms-note">
                    By proceeding, you confirm that this withdrawal request is authorized by you.
                  </p>
                </div>
              </form>
            )}
          </>
        )}

        {/* HISTORY TAB */}
        {activeTab === 'history' && (
          <div className="history-card">

            {filteredHistory.length === 0 ? (
              <div className="empty-state">
                <span className="icon-text">📭</span>
                <p>No withdrawal requests found</p>
                <button className="make-withdraw-btn" onClick={() => setActiveTab('withdraw')}>
                  Make a Withdrawal
                </button>
              </div>
            ) : (
              <div className="history-list">
                {filteredHistory.map((withdraw, i) => (
                  <div 
                    key={withdraw._id || i} 
                    className="history-item"
                    onClick={() => setSelectedReceipt(withdraw)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="history-left">
                      <div className="history-method">
                        {withdraw.method?.toUpperCase() || 'UNKNOWN'}
                      </div>
                      <div className="history-date">
                        {new Date(withdraw.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })}
                      </div>
                    </div>
                    <div className="history-center">
                      <div className="history-amount">₹{withdraw.amount?.toLocaleString('en-IN')}</div>
                      {withdraw.beneficiaryName && (
                        <div className="history-beneficiary">To: {withdraw.beneficiaryName}</div>
                      )}
                    </div>
                    <div className="history-right">
                      {getStatusBadge(withdraw.status)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* RECEIPT MODAL */}
      {selectedReceipt && (
        <div className="receipt-overlay" onClick={() => setSelectedReceipt(null)}>
          <div className="receipt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="receipt-header">
              <h3>Withdrawal Receipt</h3>
              <button className="receipt-close" onClick={() => setSelectedReceipt(null)}>✕</button>
            </div>
            <div className="receipt-body">
              <div className="receipt-status-check">✓</div>
              <div className="receipt-title">
                {selectedReceipt.status === 'approved' || selectedReceipt.status === 'completed' 
                  ? 'Withdrawal Processed' 
                  : selectedReceipt.status === 'pending' 
                    ? 'Withdrawal Pending' 
                    : 'Withdrawal Rejected'}
              </div>
              <div className="receipt-row">
                <span className="receipt-label">Amount</span>
                <span className="receipt-value">₹{selectedReceipt.amount?.toLocaleString('en-IN')}</span>
              </div>
              <div className="receipt-row">
                <span className="receipt-label">Method</span>
                <span className="receipt-value">{selectedReceipt.method?.toUpperCase() || 'UNKNOWN'}</span>
              </div>
              <div className="receipt-row">
                <span className="receipt-label">Beneficiary</span>
                <span className="receipt-value">{selectedReceipt.beneficiaryName || 'Self Account'}</span>
              </div>
              <div className="receipt-row">
                <span className="receipt-label">Description</span>
                <span className="receipt-value">{selectedReceipt.description || '—'}</span>
              </div>
              <div className="receipt-row">
                <span className="receipt-label">Request ID</span>
                <span className="receipt-value" style={{ fontFamily: 'monospace', fontSize: '12px' }}>{selectedReceipt._id || '—'}</span>
              </div>
              <div className="receipt-row">
                <span className="receipt-label">Date & Time</span>
                <span className="receipt-value">{new Date(selectedReceipt.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric', month: 'short', year: 'numeric',
                  hour: '2-digit', minute: '2-digit'
                })}</span>
              </div>
              {selectedReceipt.approvedAt && (
                <div className="receipt-row">
                  <span className="receipt-label">Processed Date</span>
                  <span className="receipt-value">{new Date(selectedReceipt.approvedAt).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                  })}</span>
                </div>
              )}
              {selectedReceipt.rejectionReason && (
                <div className="receipt-row">
                  <span className="receipt-label">Reason</span>
                  <span className="receipt-value">{selectedReceipt.rejectionReason}</span>
                </div>
              )}
            </div>
            <div className="receipt-footer">
              <button className="receipt-close-btn" onClick={() => setSelectedReceipt(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Withdraw;