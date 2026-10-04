import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../lib/api';
import '../styles/Deposit.css';

const QUICK_AMOUNTS = [500, 1000, 5000, 10000, 25000, 50000];

const QR_PATTERN = [1,0,1,1,0,1,1,0,1,0,0,1,0,0,1,1,1,0,1,1,0,0,0,1,1,0,0,1,1,1,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1,0,1,1,0];

const Deposit = () => {
  const navigate = useNavigate();

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [referenceId, setReferenceId] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  const [balance, setBalance] = useState(null);
  const [activeTab, setActiveTab] = useState('deposit');
  const [depositHistory, setDepositHistory] = useState([]);
  const [copied, setCopied] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    fetchBalance();
    fetchDepositHistory();
  }, []);

  const fetchBalance = async () => {
    try {
      const res = await API.get('/accounts/balance');
      setBalance(res.data.balance);
    } catch (err) {
      console.error('Balance fetch error:', err);
    }
  };

  const fetchDepositHistory = async () => {
    try {
      const res = await API.get('/accounts/deposits/history'); // FIXED: Correct endpoint
      console.log('Deposit history response:', res.data);
      setDepositHistory(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('History fetch error:', err);
      setDepositHistory([]);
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
      setError('Minimum deposit amount is ₹500');
      return false;
    }
    if (n > 200000) {
      setError('Maximum per transaction is ₹2,00,000');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAmount()) return;

    setLoading(true);
    setError('');
    setSuccess(null);

    try {
      const payload = {
        amount: parseInt(amount),
        method: 'upi',
        description: description || 'UPI Deposit',
        referenceId: referenceId || undefined,
      };
      console.log('Sending deposit request with payload:', payload);
      
      const res = await API.post('/accounts/deposit', payload);
      console.log('Deposit response:', res.data);

      setSuccess({
        requestId: res.data.depositRequest._id,
        amount,
      });

      setAmount('');
      setDescription('');
      setReferenceId('');
      
      await fetchDepositHistory();
      
    } catch (err) {
      console.error('Deposit error:', err.response?.data || err);
      setError(err.response?.data?.message || 'Deposit request failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyUPI = () => {
    navigator.clipboard?.writeText('aura@icici').catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const filteredHistory = depositHistory;

  const formatAmount = (n) => parseInt(n || 0).toLocaleString('en-IN');

  const getStatusBadge = (status) => {
    const map = {
      approved: { label: 'Approved', cls: 'approved' },
      rejected: { label: 'Rejected', cls: 'rejected' },
      pending:  { label: 'Pending',  cls: 'pending' },
    };
    const { label, cls } = map[status] || map.pending;
    return <span className={`status-badge ${cls}`}>{label}</span>;
  };

  return (
    <div className="deposit-page">
      <div className="deposit-inner">

        {/* Top bar */}
        <div className="deposit-topbar">
          <div className="deposit-logo">
            <div className="deposit-logo-icon">
              <svg viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="1.5" fill="none" />
              </svg>
            </div>
            <span className="deposit-logo-text">Aura</span>
          </div>
          <div className="deposit-balance">
            <span className="deposit-balance-label">Available Balance</span>
            <span className="deposit-balance-value">
              ₹{balance !== null ? balance.toLocaleString('en-IN') : '—'}
            </span>
          </div>
        </div>

        {/* Page header */}
        <div className="deposit-header">
          <button className="back-btn" onClick={() => navigate('/dashboard')}>
            <span className="icon-text">←</span>
            Back
          </button>
          <div>
            <div className="deposit-title">Add Money</div>
            <div className="deposit-subtitle">Securely deposit funds to your Aura Bank account</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="deposit-tabs">
          <button
            className={`tab-btn ${activeTab === 'deposit' ? 'active' : ''}`}
            onClick={() => setActiveTab('deposit')}
          >
            Add Money
          </button>
          <button
            className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            Deposit History
          </button>
        </div>

        {/* DEPOSIT TAB */}
        {activeTab === 'deposit' && (
          <>
            {error && <div className="error-message">{error}</div>}

            {success ? (
              <div className="success-card">
                <div className="success-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </div>
                <div className="success-title">Deposit Request Submitted!</div>
                <p className="success-note">Your request has been sent for admin approval.</p>
                <div className="success-details">
                  <div className="detail-row">
                    <span>Amount</span>
                    <strong>₹{formatAmount(success.amount)}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Method</span>
                    <strong>UPI</strong>
                  </div>
                  <div className="detail-row">
                    <span>Request ID</span>
                    <strong className="request-id">{success.requestId}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Status</span>
                    <span className="pending-pill">Pending Approval</span>
                  </div>
                </div>
                <p className="success-note">
                  Funds will be credited after admin verification. You'll be notified once approved.
                </p>
                <button className="new-deposit-btn" onClick={() => setSuccess(null)}>
                  Make Another Deposit
                </button>
              </div>
            ) : (
              <form className="form-card" onSubmit={handleSubmit}>

                {/* Amount */}
                <div>
                  <label className="section-label" htmlFor="deposit-amount">Enter Amount</label>
                  <div className="amount-wrapper">
                    <span className="rupee-symbol">₹</span>
                    <input
                      id="deposit-amount"
                      name="depositAmount"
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
                  <p className="amount-hint">Minimum ₹500 · Maximum ₹2,00,000 per transaction</p>
                </div>

                {/* Description */}
                <div>
                  <label className="section-label" htmlFor="deposit-description">
                    Description <span className="optional-tag">(Optional)</span>
                  </label>
                  <input
                    id="deposit-description"
                    name="description"
                    className="form-input"
                    type="text"
                    placeholder="e.g. Salary deposit, Savings"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                {/* Reference */}
                <div>
                  <label className="section-label" htmlFor="deposit-reference">
                    Reference / UTR <span className="optional-tag">(Optional)</span>
                  </label>
                  <input
                    id="deposit-reference"
                    name="referenceId"
                    className="form-input"
                    type="text"
                    placeholder="Enter transaction reference for faster processing"
                    value={referenceId}
                    onChange={(e) => setReferenceId(e.target.value)}
                  />
                </div>

                {/* Submit */}
                <div>
                  <button
                    type="submit"
                    className="submit-btn"
                    disabled={loading || !amount}
                  >
                    <span className="icon-text">🔒</span>
                    {loading
                      ? 'Submitting…'
                      : `Proceed to Pay ₹${formatAmount(amount)}`}
                  </button>
                  <p className="terms-note">
                    By proceeding, you agree to our terms and conditions. Deposits are subject to admin verification.
                  </p>
                </div>
              </form>
            )}
          </>
        )}

        {/* HISTORY TAB */}
        {activeTab === 'history' && (
          <div className="form-card">
            {filteredHistory.length === 0 ? (
              <div className="empty-state">
                <span className="icon-text">📥</span>
                <p>No deposit requests found</p>
                <button className="make-deposit-btn" onClick={() => setActiveTab('deposit')}>
                  Make a Deposit
                </button>
              </div>
            ) : (
              <div className="history-list">
                {filteredHistory.map((deposit, i) => (
                  <div 
                    key={deposit._id || i} 
                    className="history-card"
                    onClick={() => setSelectedReceipt(deposit)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="history-header">
                      <span className="history-method">
                        {deposit.method?.toUpperCase() || 'UNKNOWN'}
                      </span>
                      {getStatusBadge(deposit.status)}
                    </div>
                    <div className="history-amount">
                      ₹{deposit.amount?.toLocaleString('en-IN')}
                    </div>
                    <div className="history-meta">
                      {new Date(deposit.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric',
                        hour: '2-digit', minute: '2-digit',
                      })}
                      {deposit.referenceId && ` · Ref: ${deposit.referenceId}`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* RECEIPT MODAL - MOVED OUTSIDE THE HISTORY TAB */}
      {selectedReceipt && (
        <div className="receipt-overlay" onClick={() => setSelectedReceipt(null)}>
          <div className="receipt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="receipt-header">
              <h3>Deposit Receipt</h3>
              <button className="receipt-close" onClick={() => setSelectedReceipt(null)}>✕</button>
            </div>
            <div className="receipt-body">
              <div className="receipt-status-check">✓</div>
              <div className="receipt-title">{selectedReceipt.status === 'approved' ? 'Deposit Approved' : selectedReceipt.status === 'pending' ? 'Deposit Pending' : 'Deposit Rejected'}</div>
              <div className="receipt-row">
                <span className="receipt-label">Amount</span>
                <span className="receipt-value">₹{selectedReceipt.amount?.toLocaleString('en-IN')}</span>
              </div>
              <div className="receipt-row">
                <span className="receipt-label">Payment Method</span>
                <span className="receipt-value">{selectedReceipt.method?.toUpperCase() || 'UNKNOWN'}</span>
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
              {selectedReceipt.referenceId && (
                <div className="receipt-row">
                  <span className="receipt-label">Reference ID</span>
                  <span className="receipt-value">{selectedReceipt.referenceId}</span>
                </div>
              )}
              {selectedReceipt.approvedAt && (
                <div className="receipt-row">
                  <span className="receipt-label">Approved Date</span>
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

export default Deposit;