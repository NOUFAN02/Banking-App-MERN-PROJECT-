import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../lib/api';
import '../styles/Interest.css';

const Interest = () => {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    if (!user || !user.isAdmin) {
      navigate('/dashboard');
    } else {
      setIsAdmin(true);
    }
  }, [navigate]);

  const [balance, setBalance] = useState(null);
  const [interestRate, setInterestRate] = useState(3.5);
  const [totalInterest, setTotalInterest] = useState(0);
  const [monthlyInterest, setMonthlyInterest] = useState(0);
  const [interestHistory, setInterestHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [calcAmount, setCalcAmount] = useState('');
  const [calculatedInterest, setCalculatedInterest] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const balanceRes = await API.get('/accounts/balance');
      setBalance(balanceRes.data.balance);
      
      const interestRes = await API.get('/interest/earned');
      if (interestRes.data) {
        setTotalInterest(interestRes.data.total || 0);
        setMonthlyInterest(interestRes.data.monthly || 0);
      }
      
      const historyRes = await API.get('/interest/history');
      setInterestHistory(historyRes.data || []);
      
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateInterest = () => {
    const amount = parseFloat(calcAmount);
    if (!amount || amount <= 0) {
      setCalculatedInterest(null);
      return;
    }
    const yearlyInterest = amount * (interestRate / 100);
    const monthlyInterestCalc = yearlyInterest / 12;
    setCalculatedInterest({
      yearly: yearlyInterest,
      monthly: monthlyInterestCalc,
      amount: amount
    });
  };

  useEffect(() => {
    calculateInterest();
  }, [calcAmount]);

  const formatCurrency = (amount) => {
    return `₹${(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  };

  if (loading) {
    return <div className="interest-page"><div className="interest-container"><div className="loading">Loading...</div></div></div>;
  }

  if (!isAdmin) {
    return <div className="interest-page"><div className="interest-container"><div className="loading">Access Denied</div></div></div>;
  }

  return (
    <div className="interest-page">
      <div className="interest-container">
        
        {/* Header */}
        <div className="interest-header">
          <button className="back-btn" onClick={() => navigate('/dashboard')}>← Back</button>
          <h1>Interest & Savings</h1>
        </div>

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Current Interest Rate</div>
            <div className="stat-value">{interestRate}% <span>p.a.</span></div>
            <div className="stat-note">Daily compounding | Credited monthly</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-label">Your Balance</div>
            <div className="stat-value">{formatCurrency(balance)}</div>
            <div className="stat-note">Available for withdrawal</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-label">Total Interest Earned</div>
            <div className="stat-value">{formatCurrency(totalInterest)}</div>
            <div className="stat-note">This month: {formatCurrency(monthlyInterest)}</div>
          </div>
        </div>

        {/* Simple Calculator */}
        <div className="calculator-card">
          <h3>Interest Calculator</h3>
          <p>Calculate how much you can earn</p>
          
          <div className="calculator-input">
            <label>Enter Amount</label>
            <div className="amount-input">
              <span>₹</span>
              <input
                type="text"
                placeholder="0"
                value={calcAmount}
                onChange={(e) => setCalcAmount(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          </div>
          
          {calculatedInterest && (
            <div className="calculator-result">
              <div className="result-row">
                <span>Yearly Interest</span>
                <strong>{formatCurrency(calculatedInterest.yearly)}</strong>
              </div>
              <div className="result-row">
                <span>Monthly Interest</span>
                <strong>{formatCurrency(calculatedInterest.monthly)}</strong>
              </div>
            </div>
          )}
          <p className="calculator-note">*Based on {interestRate}% p.a. with daily compounding</p>
        </div>

        {/* Interest History */}
        <div className="history-card">
          <h3>Interest Credited History</h3>
          
          {interestHistory.length === 0 ? (
            <div className="empty-state">
              <p>No interest history available</p>
            </div>
          ) : (
            <div className="history-list">
              {interestHistory.map((item, index) => (
                <div key={index} className="history-item">
                  <div className="history-month">{item.month}</div>
                  <div className="history-interest">+{formatCurrency(item.interest)}</div>
                  <div className="history-status">✓ Credited</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info Note */}
        <div className="info-note">
          <p>💡 Interest is calculated daily on your end-of-day balance and credited to your account at the end of each month.</p>
        </div>

      </div>
    </div>
  );
};

export default Interest;