import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../lib/api';
import '../styles/Dashboard.css';

const DEBIT_TRANSACTION_TYPES = new Set(['withdrawal', 'bill_payment']);
const isDebitTransaction = (type) => DEBIT_TRANSACTION_TYPES.has(type);

/* ─── Pay Bills data ─────────────────────────────── */
const BILL_CATEGORIES = [
  { id: 'electricity', icon: '⚡', label: 'Electricity', billers: ['KSEB Kerala', 'BESCOM', 'MSEDCL', 'TATA Power', 'Adani Electricity'] },
  { id: 'water',       icon: '💧', label: 'Water',       billers: ['KWA Kerala', 'BWSSB', 'MCGM Water', 'Chennai Metrowater'] },
  { id: 'gas',         icon: '🔥', label: 'Gas',         billers: ['Indane LPG', 'HP Gas', 'Bharat Gas', 'Mahanagar Gas'] },
  { id: 'broadband',   icon: '🌐', label: 'Broadband',   billers: ['BSNL', 'Airtel Broadband', 'Jio Fiber', 'ACT Fibernet', 'Hathway'] },
  { id: 'mobile',      icon: '📱', label: 'Mobile',      billers: ['Airtel Postpaid', 'Jio Postpaid', 'Vi (Vodafone Idea)', 'BSNL Mobile'] },
  { id: 'dth',         icon: '📺', label: 'DTH / Cable', billers: ['Tata Sky', 'Dish TV', 'Airtel DTH', 'Sun Direct', 'Videocon d2h'] },
  { id: 'insurance',   icon: '🛡️', label: 'Insurance',   billers: ['LIC', 'HDFC Life', 'ICICI Prudential', 'SBI Life', 'Star Health'] },
  { id: 'loan',        icon: '🏦', label: 'Loan EMI',    billers: ['SBI Home Loan', 'HDFC Home Loan', 'Bajaj Finserv', 'Muthoot Finance'] },
  { id: 'education',   icon: '🎓', label: 'Education',   billers: ['NSDL Education', 'Student Loan Fees', 'University Fees'] },
  { id: 'credit',      icon: '💳', label: 'Credit Card', billers: ['SBI Card', 'HDFC Credit Card', 'ICICI Credit Card', 'Axis Credit Card'] },
];

/* ─── Exact Aura icon from screenshot ────────────── */
const AuraIcon = ({ size = 34 }) => (
  <div style={{
    width: size,
    height: size,
    background: '#111827',
    borderRadius: Math.round(size * 0.28),
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    boxShadow: '0 10px 24px rgba(0, 0, 0, 0.18)'
  }}>
    <svg
      width={size * 0.65}
      height={size * 0.65}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="0" y="0" width="48" height="48" rx="12" fill="#111827" />
      <path
        d="M15 36L24 12L33 36H29L24 24L19 36H15Z"
        fill="#f8fafc"
      />
      <rect x="18" y="25" width="12" height="3" rx="1.5" fill="#111827" />
    </svg>
  </div>
);

/* ═══════════════════════════════════════════════════
   PAY BILLS MODAL WITH VALIDATIONS & PIN
═══════════════════════════════════════════════════ */
function PayBillsModal({ balance, onClose, onSuccess }) {
  const [step, setStep] = useState('category');
  const [category, setCategory] = useState(null);
  const [biller, setBiller] = useState('');
  const [consumerNo, setConsumerNo] = useState('');
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [fetchedBill, setFetchedBill] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [errors, setErrors] = useState({});
  const [pinError, setPinError] = useState('');
  const [verifyingPin, setVerifyingPin] = useState(false);

  const validateConsumerNumber = (number, categoryId) => {
    const trimmed = number.trim();
    if (!trimmed) return 'Consumer number is required';
    const cleanNumber = trimmed.replace(/[\s-]/g, '');
    
    switch(categoryId) {
      case 'mobile':
        if (!/^[6-9][0-9]{9}$/.test(cleanNumber)) {
          return 'Mobile number must be 10 digits starting with 6,7,8, or 9';
        }
        break;
      case 'electricity':
      case 'water':
      case 'gas':
        if (!/^\d{10,12}$/.test(cleanNumber)) {
          return `${category?.label || 'Bill'} number must be 10-12 digits`;
        }
        break;
      case 'broadband':
      case 'dth':
        if (!/^\d{10,12}$/.test(cleanNumber)) {
          return 'Account number must be 10-12 digits';
        }
        break;
      case 'insurance':
      case 'loan':
      case 'education':
      case 'credit':
        if (cleanNumber.length < 8 || cleanNumber.length > 16) {
          return 'Account number must be 8-16 digits';
        }
        break;
      default:
        if (cleanNumber.length < 4) {
          return 'Consumer number must be at least 4 characters';
        }
    }
    return null;
  };

  function validate() {
    const e = {};
    const consumerError = validateConsumerNumber(consumerNo, category?.id);
    if (consumerError) e.consumerNo = consumerError;
    
    if (amount !== '') {
      const num = parseFloat(amount);
      if (isNaN(num) || num <= 0) e.amount = 'Amount must be a positive number.';
      else if (num > balance) e.amount = `Amount exceeds available balance (₹${balance.toLocaleString('en-IN')}).`;
      else if (num > 100000) e.amount = 'Amount cannot exceed ₹1,00,000 per transaction.';
    }
    return e;
  }

  function reset() {
    setStep('category'); setCategory(null); setBiller('');
    setConsumerNo(''); setAmount(''); setRemarks('');
    setPin(''); setShowPin(false);
    setFetchedBill(null); setErrors({}); setPinError(''); setReceipt(null);
  }

  function handleCategorySelect(cat) { setCategory(cat); setStep('biller'); }
  function handleBillerSelect(b) { setBiller(b); setStep('form'); }

  async function handleFetchBill(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setFetching(true);
    await new Promise(r => setTimeout(r, 1200));
    const dueAmt = amount ? parseFloat(amount) : Math.floor(Math.random() * 2000 + 200);
    const dueDateObj = new Date(Date.now() + 7 * 86400000);
    setFetchedBill({
      consumerName: 'Account Holder',
      billNo: 'BILL' + Math.random().toString(36).slice(2, 8).toUpperCase(),
      dueDate: dueDateObj.toISOString(),
      dueAmount: dueAmt,
    });
    setAmount(dueAmt.toString());
    setFetching(false);
    setStep('pin');
  }

  async function handleVerifyPin() {
    if (!pin || pin.length !== 4) {
      setPinError('Please enter a valid 4-digit PIN');
      return;
    }
    setVerifyingPin(true);
    setPinError('');
    try {
      const response = await API.post('/accounts/verify-pin', { pin });
      if (response.data.message === 'PIN verified successfully') {
        setStep('confirm');
      }
    } catch (err) {
      setPinError(err.response?.data?.message || 'Invalid PIN. Please try again.');
    } finally {
      setVerifyingPin(false);
    }
  }

  async function handlePay() {
    const amt = parseFloat(amount);
    const payErrors = {};
    if (isNaN(amt) || amt <= 0) payErrors.pay = 'Invalid amount.';
    else if (amt > balance) payErrors.pay = `Insufficient balance. Available: ₹${balance.toLocaleString('en-IN')}.`;
    if (Object.keys(payErrors).length) { setErrors(payErrors); return; }

    setErrors({});
    setPaying(true);

    try {
      const response = await API.post('/bill/pay', {
        billerName: biller,
        billType: category?.label,
        amount: amt,
        pin,
        dueDate: fetchedBill?.dueDate || null,
        consumerNo,
        remarks
      });

      const { billPayment, transactionDetails, newBalance } = response.data;
      const rec = {
        refNo: transactionDetails.transactionId,
        transactionId: transactionDetails.transactionId,
        biller: billPayment?.billerName || biller,
        category: billPayment?.billType || category?.label,
        consumerNo,
        amount: transactionDetails.amount,
        remarks,
        date: transactionDetails.paidDate ? new Date(transactionDetails.paidDate).toLocaleString('en-IN') : new Date().toLocaleString('en-IN'),
        status: 'Success'
      };

      setReceipt(rec);
      setPaying(false);
      setStep('success');
      await onSuccess(amt, rec, newBalance);
    } catch (err) {
      console.error('Bill payment failed:', err);
      setErrors({ pay: err.response?.data?.message || 'Bill payment failed. Please try again.' });
      setPaying(false);
    }
  }

  const progressSteps = ['Category', 'Biller', 'Details', 'PIN', 'Confirm'];
  const stepIdx = { category: 0, biller: 1, form: 2, pin: 3, confirm: 4, success: 5 };
  const current = stepIdx[step];

  return (
    <div className="pb-overlay">
      <div className="pb-modal" onClick={e => e.stopPropagation()}>
        <div className="pb-header">
          <div className="pb-header-left">
            {step !== 'category' && step !== 'success' && (
              <button className="pb-back" onClick={() => {
                if (step === 'biller') { setCategory(null); setStep('category'); }
                if (step === 'form') { setBiller(''); setErrors({}); setStep('biller'); }
                if (step === 'pin') { setErrors({}); setPin(''); setPinError(''); setStep('form'); }
                if (step === 'confirm') { setErrors({}); setStep('pin'); }
              }}>← Back</button>
            )}
            <h2 className="pb-title">Pay Bills</h2>
          </div>
          <button className="pb-close" onClick={onClose}>✕</button>
        </div>

        {step !== 'success' && (
          <div className="pb-progress">
            {progressSteps.map((s, i) => (
              <React.Fragment key={s}>
                <div className={`pb-step ${i < current ? 'done' : i === current ? 'active' : ''}`}>
                  <div className="pb-step-dot">{i < current ? '✓' : i + 1}</div>
                  <span className="pb-step-label">{s}</span>
                </div>
                {i < progressSteps.length - 1 && <div className={`pb-step-line ${i < current ? 'done' : ''}`} />}
              </React.Fragment>
            ))}
          </div>
        )}

        {step === 'category' && (
          <div className="pb-body">
            <p className="pb-subtitle">Select a bill category to continue</p>
            <div className="pb-category-grid">
              {BILL_CATEGORIES.map(cat => (
                <button key={cat.id} className="pb-cat-card" onClick={() => handleCategorySelect(cat)}>
                  <span className="pb-cat-icon">{cat.icon}</span>
                  <span className="pb-cat-label">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'biller' && category && (
          <div className="pb-body">
            <p className="pb-subtitle">
              <span className="pb-cat-pill">{category.icon} {category.label}</span>
              &nbsp;Select your service provider
            </p>
            <div className="pb-biller-list">
              {category.billers.map(b => (
                <button key={b} className="pb-biller-item" onClick={() => handleBillerSelect(b)}>
                  <span className="pb-biller-name">{b}</span>
                  <span className="pb-biller-arrow">›</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'form' && (
          <div className="pb-body">
            <p className="pb-subtitle">
              <span className="pb-cat-pill">{category?.icon} {biller}</span>
            </p>
            <form onSubmit={handleFetchBill} className="pb-form" noValidate>
              <div className="pb-field">
                <label className="pb-label">Consumer / Account Number <span className="pb-req">*</span>
                  {category?.id === 'mobile' && <span className="pb-label-hint"> (10 digits, starting with 6-9)</span>}
                  {(category?.id === 'electricity' || category?.id === 'water' || category?.id === 'gas') && 
                    <span className="pb-label-hint"> (10-12 digits)</span>}
                </label>
                <input
                  className={`pb-input ${errors.consumerNo ? 'pb-input-error' : ''}`}
                  placeholder={category?.id === 'mobile' ? 'e.g. 9876543210' : 'Enter your consumer number'}
                  value={consumerNo}
                  onChange={e => { setConsumerNo(e.target.value); setErrors(prev => ({ ...prev, consumerNo: '' })); }}
                />
                {errors.consumerNo && <span className="pb-field-error">{errors.consumerNo}</span>}
              </div>

              <div className="pb-field">
                <label className="pb-label">Amount <span className="pb-label-hint">(optional — leave blank to auto-fetch)</span></label>
                <div className="pb-input-prefix">
                  <span className="pb-prefix">₹</span>
                  <input
                    className={`pb-input no-left-radius ${errors.amount ? 'pb-input-error' : ''}`}
                    type="number"
                    placeholder="0.00"
                    value={amount}
                    onChange={e => { setAmount(e.target.value); setErrors(prev => ({ ...prev, amount: '' })); }}
                  />
                </div>
                {errors.amount && <span className="pb-field-error">{errors.amount}</span>}
                <span className="pb-balance-hint">Available: ₹{balance.toLocaleString('en-IN')}</span>
              </div>

              <div className="pb-field">
                <label className="pb-label">Remarks <span className="pb-label-hint">(optional)</span></label>
                <input className="pb-input" placeholder="e.g. March electricity bill" value={remarks} maxLength={60} onChange={e => setRemarks(e.target.value)} />
                <span className="pb-char-count">{remarks.length}/60</span>
              </div>

              <button type="submit" className="pb-cta" disabled={fetching}>
                {fetching ? <><span className="pb-spinner" /> Fetching bill details…</> : 'Fetch Bill Details →'}
              </button>
            </form>
          </div>
        )}

        {step === 'pin' && fetchedBill && (
          <div className="pb-body">
            <div className="pb-confirm-card">
              <div className="pb-confirm-biller">
                <span className="pb-cat-icon-sm">{category?.icon}</span>
                <div>
                  <div className="pb-confirm-biller-name">{biller}</div>
                  <div className="pb-confirm-biller-cat">{category?.label}</div>
                </div>
              </div>
              <div className="pb-confirm-rows">
                {[
                  ['Consumer No.', consumerNo],
                  ['Consumer Name', fetchedBill.consumerName],
                  ['Bill No.', fetchedBill.billNo],
                  ['Due Date', new Date(fetchedBill.dueDate).toLocaleDateString('en-IN')],
                ].map(([k, v]) => (
                  <div key={k} className="pb-confirm-row">
                    <span className="pb-confirm-key">{k}</span>
                    <span className="pb-confirm-val">{v}</span>
                  </div>
                ))}
              </div>
              <div className="pb-confirm-amount-row">
                <span>Amount Payable</span>
                <span className="pb-confirm-amount">₹ {parseFloat(amount).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="pb-pin-section">
              <label className="pb-label">Transaction PIN <span className="pb-req">*</span></label>
              <div className="pb-pin-input-group">
                <input
                  type={showPin ? "text" : "password"}
                  className="pb-pin-input"
                  placeholder="Enter 4-digit PIN"
                  value={pin}
                  onChange={(e) => { const val = e.target.value.replace(/\D/g, '').slice(0, 4); setPin(val); setPinError(''); }}
                  maxLength="4"
                  autoFocus
                />
                <button type="button" className="pb-pin-toggle" onClick={() => setShowPin(!showPin)}>{showPin ? '🙈' : '👁️'}</button>
              </div>
              {pinError && <span className="pb-field-error">{pinError}</span>}
              <p className="pb-pin-hint">Enter your 4-digit transaction PIN to confirm payment</p>
            </div>

            <div className="pb-confirm-actions">
              <button className="pb-cta-outline" onClick={() => { setPin(''); setStep('form'); }}>Edit Details</button>
              <button className="pb-cta" onClick={handleVerifyPin} disabled={verifyingPin || pin.length !== 4}>
                {verifyingPin ? <><span className="pb-spinner" /> Verifying…</> : 'Verify PIN →'}
              </button>
            </div>
          </div>
        )}

        {step === 'confirm' && fetchedBill && (
          <div className="pb-body">
            <div className="pb-confirm-card">
              <div className="pb-confirm-biller">
                <span className="pb-cat-icon-sm">{category?.icon}</span>
                <div>
                  <div className="pb-confirm-biller-name">{biller}</div>
                  <div className="pb-confirm-biller-cat">{category?.label}</div>
                </div>
              </div>
              <div className="pb-confirm-rows">
                {[
                  ['Consumer No.', consumerNo],
                  ['Consumer Name', fetchedBill.consumerName],
                  ['Bill No.', fetchedBill.billNo],
                  ['Due Date', fetchedBill.dueDate],
                  ['Remarks', remarks || '—'],
                ].map(([k, v]) => (
                  <div key={k} className="pb-confirm-row">
                    <span className="pb-confirm-key">{k}</span>
                    <span className="pb-confirm-val">{v}</span>
                  </div>
                ))}
              </div>
              <div className="pb-confirm-amount-row">
                <span>Amount Payable</span>
                <span className="pb-confirm-amount">₹ {parseFloat(amount).toLocaleString('en-IN')}</span>
              </div>
              <div className="pb-balance-check">Balance after: <strong>₹ {(balance - parseFloat(amount)).toLocaleString('en-IN')}</strong></div>
            </div>
            {errors.pay && <p className="pb-error">{errors.pay}</p>}
            <div className="pb-confirm-actions">
              <button className="pb-cta-outline" onClick={() => { setErrors({}); setStep('pin'); }}>Back to PIN</button>
              <button className="pb-cta" onClick={handlePay} disabled={paying}>
                {paying ? <><span className="pb-spinner" /> Processing…</> : `Pay ₹${parseFloat(amount).toLocaleString('en-IN')}`}
              </button>
            </div>
          </div>
        )}

        {step === 'success' && receipt && (
          <div className="pb-body pb-success-body">
            <div className="pb-success-icon">✓</div>
            <h3 className="pb-success-title">Payment Successful!</h3>
            <p className="pb-success-sub">Your bill has been paid. The transaction has been added to your statement.</p>
            <div className="pb-receipt">
              {[
                ['Reference No.', receipt.refNo],
                ['Transaction ID', receipt.transactionId],
                ['Biller', receipt.biller],
                ['Consumer No.', receipt.consumerNo],
                ['Amount Paid', `₹ ${receipt.amount.toLocaleString('en-IN')}`],
                ['Date & Time', receipt.date],
                ['Status', receipt.status],
              ].map(([k, v]) => (
                <div key={k} className="pb-receipt-row">
                  <span className="pb-receipt-key">{k}</span>
                  <span className={`pb-receipt-val ${k === 'Status' ? 'pb-status-ok' : ''}`}>{v}</span>
                </div>
              ))}
            </div>
            <div className="pb-success-actions">
              <button className="pb-cta-outline" onClick={reset}>Pay Another Bill</button>
              <button className="pb-cta" onClick={onClose}>Done</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}



/* ═══════════════════════════════════════════════════
   TRANSACTION DETAIL MODAL
═══════════════════════════════════════════════════ */
function TxModal({ tx, onClose }) {
  if (!tx) return null;
  const isDebit = isDebitTransaction(tx.type);
  return (
    <div className="ab-modal-overlay" onClick={onClose}>
      <div className="ab-modal" onClick={e => e.stopPropagation()}>
        <div className="ab-modal-header"><h3>Transaction Details</h3><button className="ab-modal-close" onClick={onClose}>✕</button></div>
        <div className="ab-modal-body">
          <div className="ab-modal-amount-row"><span className={`ab-modal-amount ${isDebit ? 'neg' : 'pos'}`}>{isDebit ? '−' : '+'} ₹{tx.amount?.toFixed(2)}</span><span className="ab-badge ab-badge-success">Success</span></div>
          <div className="ab-modal-grid">
            {[
              ['Transaction ID', tx.transactionId || 'TXN000000001'],
              ['Date', tx.date ? new Date(tx.date).toLocaleDateString('en-IN') : '—'],
              ['Time', tx.date ? new Date(tx.date).toLocaleTimeString() : '—'],
              ['Type', isDebit ? 'Debit' : 'Credit'],
              ['Payment Method', tx.method || 'Bill Payment'],
              ['Description', tx.description || 'Account Transaction'],
              ['Reference No.', tx.ref || '—'],
              ['Balance After', `₹ ${(tx.balanceAfter || 0).toFixed(2)}`],
            ].map(([k, v]) => (<div key={k} className="ab-modal-row"><span className="ab-modal-key">{k}</span><span className="ab-modal-val">{v}</span></div>))}
          </div>
        </div>
        <div className="ab-modal-footer"><button className="ab-primary-btn" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   DASHBOARD MAIN
═══════════════════════════════════════════════════ */
function Dashboard() {
  const [account, setAccount] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('mini');
  const [selectedTx, setSelectedTx] = useState(null);
  const [showPayBills, setShowPayBills] = useState(false);
  const navigate = useNavigate();

  const fetchBillHistory = async () => {
    try {
      const response = await API.get('/bill/history');
      return Array.isArray(response.data) ? response.data : [];
    } catch (err) {
      console.error('Failed to load bill history:', err);
      return [];
    }
  };

  const fetchAccount = async () => {
    try {
      const token = localStorage.getItem('token');
      const userData = JSON.parse(localStorage.getItem('user') || 'null');
      if (!token) { navigate('/login'); return; }
      if (!userData?.profileComplete) { navigate('/setup'); return; }
      setUser(userData);
      const response = await API.get('/accounts');
      const accountData = response.data;
      const billHistory = await fetchBillHistory();
      const billTx = billHistory.map(payment => ({
        type: 'bill_payment',
        amount: payment.amount,
        date: payment.paidDate || payment.createdAt || new Date().toISOString(),
        description: `Bill payment to ${payment.billerName}`,
        transactionId: payment.transactionId,
        method: 'Bill Payment',
        reference: payment.billerId ? String(payment.billerId) : 'manual'
      }));
      const existingIds = new Set((accountData.transactions || []).map(tx => tx.transactionId));
      const merged = [...(accountData.transactions || []), ...billTx.filter(tx => !existingIds.has(tx.transactionId))];
      setAccount({ ...accountData, transactions: merged });
    } catch (err) {
      setError('Failed to load account details');
    }
  };

  useEffect(() => {
    fetchAccount().finally(() => setLoading(false));
  }, [navigate]);

  const handleLogout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); navigate('/login'); };
  
  const handleBillPaid = async (amt, rec, newBalance) => {
    if (typeof newBalance === 'number') {
      setAccount(prev => prev ? { ...prev, balance: newBalance } : prev);
    }
    await fetchAccount();
  };

  if (loading) return <div className="ab-loading">Loading your account…</div>;
  if (error) return <div className="ab-error">{error}</div>;

  const allTx = account?.transactions || [];
  const formattedBalance = (account?.balance ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
  let runBal = account?.balance || 0;
  const txWithBal = [...allTx].reverse().map(tx => { const b = runBal; runBal = isDebitTransaction(tx.type) ? runBal + tx.amount : runBal - tx.amount; return { ...tx, balanceAfter: b }; }).reverse();
  const displayWithBal = activeTab === 'mini'
    ? txWithBal.slice(-8).reverse()
    : [...txWithBal].reverse();

  return (
    <div className="ab-page">
      {/* Top Bar */}
      <div style={{background: '#1e2952', padding: '12px 36px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 10px rgba(30,41,82,0.10)'}}>
        <h1 style={{color: '#fff', margin: 0, fontSize: '20px', fontWeight: '500'}}>Aura Bank</h1>
        <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          <span style={{color: 'rgba(255,255,255,0.7)', fontSize: '13px'}}>{user?.fullName || user?.name || 'Customer'}</span>
          <button className="ab-logout-btn" onClick={handleLogout} style={{background: '#1e2952', color: '#fff', border: '1px solid rgba(255,255,255,0.2)', padding: '6px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: '500', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.2s'}}>Log Out</button>
        </div>
      </div>
      {showPayBills && <PayBillsModal balance={account?.balance || 0} onClose={() => setShowPayBills(false)} onSuccess={handleBillPaid} />}
      <TxModal tx={selectedTx} onClose={() => setSelectedTx(null)} />
      <div className="ab-main">
        <div className="ab-account-summary">
          <div className="ab-balance-hero">
            <div className="ab-balance-left"><div className="ab-balance-greeting">Welcome back</div><div className="ab-balance-name">{user?.fullName || user?.name || 'Valued Customer'}</div><div className="ab-balance-label">Available Balance</div><div className="ab-balance-amount">₹ {formattedBalance}</div></div>
            <div className="ab-balance-right"><span className="ab-acno-label">Account No.</span><span className="ab-acno-value">{user?.accountNumber || 'Not linked'}</span><span className="ab-account-type-badge">Savings Account</span></div>
          </div>
          <div className="ab-stat-tiles"><div className="ab-stat-tile"><div className="ab-stat-tile-label">Total Transactions</div><div className="ab-stat-tile-value">{allTx.length}</div></div><div className="ab-stat-tile"><div className="ab-stat-tile-label">Linked Cards</div><div className="ab-stat-tile-value">2</div></div></div>
          <div className="ab-quick-actions"><button className="ab-action-btn" onClick={() => navigate('/deposit')}>⬇ Deposit</button><button className="ab-action-btn" onClick={() => navigate('/withdraw')}>⬆ Withdraw</button><button className="ab-action-btn" onClick={() => setShowPayBills(true)}>🧾 Pay Bills</button></div>
        </div>
        <div className="ab-two-col">
          <div className="ab-card ab-statement-card">
            <div className="ab-tabs"><button className={`ab-tab ${activeTab === 'mini' ? 'active' : ''}`} onClick={() => setActiveTab('mini')}>Mini Statement</button><button className={`ab-tab ${activeTab === 'detailed' ? 'active' : ''}`} onClick={() => setActiveTab('detailed')}>Detailed Statement</button></div>
            <div className="ab-tab-body">
              <div className="ab-table-header"><h4>{activeTab === 'mini' ? 'Recent Transactions' : 'Full Transaction History'}</h4></div>
              <div className="ab-table-wrap"><table><thead><tr><th>Transaction ID</th><th>Date & Time</th>{activeTab === 'detailed' && <th>Description</th>}{activeTab === 'detailed' && <th>Method</th>}<th>Amount</th>{activeTab === 'detailed' && <th>Balance After</th>}<th>Status</th></tr></thead>
              <tbody>{displayWithBal.length > 0 ? displayWithBal.map((tx, i) => (<tr key={tx.transactionId || i} className="ab-tx-row" onClick={() => setSelectedTx(tx)}><td className="ab-tx-id">{tx.transactionId || `TXN${String(i + 1).padStart(9, '0')}`}</td><td><div>{tx.date ? new Date(tx.date).toLocaleDateString('en-IN') : '—'}</div><div className="ab-tx-time">{tx.date ? new Date(tx.date).toLocaleTimeString() : ''}</div></td>{activeTab === 'detailed' && <td className="ab-tx-desc">{tx.description || 'Account Transaction'}</td>}{activeTab === 'detailed' && <td><span className="ab-method-badge">{tx.method || 'UPI'}</span></td>}<td className={`ab-tx-amt ${isDebitTransaction(tx.type) ? 'neg' : 'pos'}`}>{isDebitTransaction(tx.type) ? '−' : '+'} ₹{Number(tx.amount).toFixed(2)}</td>{activeTab === 'detailed' && <td className="ab-bal-after">₹{(tx.balanceAfter || 0).toFixed(2)}</td>}<td><span className="ab-badge ab-badge-success">Success</span></td></tr>)) : (<tr><td colSpan={activeTab === 'detailed' ? 7 : 4} className="ab-no-data">No transactions found</td></tr>)}</tbody></table></div>
              {activeTab === 'mini' && txWithBal.length > 8 && (<div className="ab-load-more"><button className="ab-load-more-btn" onClick={() => setActiveTab('detailed')}>View all {txWithBal.length} transactions →</button></div>)}
            </div>
          </div>

          <div className="ab-card ab-fund-transfer-card">
            <div className="ab-tab-body">
              <h4 className="ab-section-title">Fund Transfer</h4>
              <form onSubmit={(e) => { e.preventDefault(); navigate('/fund-transfer'); }} className="ab-quick-transfer-form">
                <div className="pb-field">
                  <label className="pb-label">Beneficiary Name</label>
                  <input type="text" className="pb-input" placeholder="Enter name" />
                </div>
                <div className="pb-form-grid" style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px'}}>
                  <div className="pb-field">
                    <label className="pb-label">Account Number</label>
                    <input type="text" className="pb-input" placeholder="Enter account no." />
                  </div>
                  <div className="pb-field">
                    <label className="pb-label">IFSC Code</label>
                    <input type="text" className="pb-input" placeholder="SBIN0001234" />
                  </div>
                </div>
                <div className="pb-field">
                  <label className="pb-label">Amount</label>
                  <div className="pb-input-prefix">
                    <span className="pb-prefix">₹</span>
                    <input type="number" className="pb-input no-left-radius" placeholder="0.00" />
                  </div>
                </div>
                <button type="submit" className="ab-action-btn" style={{width: '100%', marginTop: '10px'}}>Continue to Fund Transfer →</button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;