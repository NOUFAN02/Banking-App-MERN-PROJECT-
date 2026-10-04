import React, { useState } from 'react';
import '../styles/signup.css';
import img1 from '../image/image1.jpg';
import img2 from '../image/image2.jpg';
import img3 from '../image/image3.jpg';
import img4 from '../image/image4.jpg';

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

export default function Signup() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!form.email) {
      setError('Email is required');
      return;
    }
    if (!emailRegex.test(form.email)) {
      setError('Please enter a valid email address');
      return;
    }

    // Password validation
    if (!form.password) {
      setError('Password is required');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    if (!/(?=.*[A-Z])(?=.*[a-z])(?=.*\d)/.test(form.password)) {
      setError('Password must include uppercase, lowercase, and a number');
      return;
    }
    if (!/(?=.*[@$!%*?&_\-#])/.test(form.password)) {
      setError('Password must include at least one special character (@$!%*?&_-#)');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setSuccess('Account created! You can now sign in.');
    } catch (err) { setError(err.message); }
    setLoading(false);
  };

  return (
    <div className="signup-root">

      {/* ── LEFT PANEL ── */}
      <div className="signup-left">
        <div className="signup-logo">
          <AuraIcon size={34} />
          <span className="signup-logo-name">Aura</span>
        </div>

        <div className="signup-form-wrap">
          <h1 className="signup-heading">Create account</h1>
          <p className="signup-sub">Join thousands of customers managing their finances smarter.</p>

          {error && <div className="signup-alert error">{error}</div>}
          {success && <div className="signup-alert success">{success}</div>}

          <form onSubmit={handleSubmit} className="signup-form">
            <div className="signup-field">
              <label>Full Name</label>
              <div className="signup-input-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#bbb" strokeWidth="2">
                  <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                </svg>
                <input name="name" type="text" placeholder="John Doe" value={form.name} onChange={handleChange} required />
              </div>
            </div>

            <div className="signup-field">
              <label>Email Address</label>
              <div className="signup-input-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#bbb" strokeWidth="2">
                  <rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 7 10-7"/>
                </svg>
                <input name="email" type="email" placeholder="johndoe@gmail.com" value={form.email} onChange={handleChange} required />
              </div>
            </div>

            <div className="signup-field">
              <label>Password</label>
              <div className="signup-input-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#bbb" strokeWidth="2">
                  <rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>
                </svg>
                <input name="password" type="password" placeholder="••••••••" value={form.password} onChange={handleChange} required />
              </div>
            </div>

            <div className="signup-field">
              <label>Confirm Password</label>
              <div className="signup-input-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#bbb" strokeWidth="2">
                  <rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>
                </svg>
                <input name="confirm" type="password" placeholder="••••••••" value={form.confirm} onChange={handleChange} required />
              </div>
            </div>

            <button type="submit" className="signup-btn" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="signup-signin">Already have an account? <a href="/login">Sign in</a></p>

          <div className="signup-divider"><span>Trusted &amp; Secured by</span></div>
          <div className="signup-badges">
            <span className="badge">🔒 256-bit SSL</span>
            <span className="badge">🏦 RBI Compliant</span>
            <span className="badge">✅ FDIC Insured</span>
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="signup-right">
        <div className="beam1"></div>
        <div className="beam2"></div>

        <div className="signup-right-inner">

          {/* PROFESSIONAL BANK BUILDING ICON */}
          <div className="right-big-a">
            <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="big-a-svg">
              <rect x="20" y="160" width="160" height="14" rx="4" fill="#2e2e2e"/>
              <rect x="35" y="148" width="130" height="14" rx="3" fill="#333"/>
              <rect x="48" y="80" width="16" height="70" rx="3" fill="#2e2e2e"/>
              <rect x="78" y="80" width="16" height="70" rx="3" fill="#2e2e2e"/>
              <rect x="108" y="80" width="16" height="70" rx="3" fill="#2e2e2e"/>
              <rect x="138" y="80" width="16" height="70" rx="3" fill="#2e2e2e"/>
              <rect x="48" y="80" width="4" height="70" rx="2" fill="#3e3e3e"/>
              <rect x="78" y="80" width="4" height="70" rx="2" fill="#3e3e3e"/>
              <rect x="108" y="80" width="4" height="70" rx="2" fill="#3e3e3e"/>
              <rect x="138" y="80" width="4" height="70" rx="2" fill="#3e3e3e"/>
              <rect x="30" y="68" width="140" height="14" rx="3" fill="#383838"/>
              <rect x="30" y="68" width="140" height="4" rx="2" fill="#444"/>
              <path d="M100 20L172 66H28L100 20Z" fill="#2a2a2a"/>
              <path d="M100 20L28 66H52L100 36Z" fill="#363636"/>
              <path d="M100 20L172 66H148L100 36Z" fill="#222"/>
              <path d="M100 20L106 30L100 27L94 30Z" fill="#505050"/>
              <path d="M28 66L172 66" stroke="#7a5c3a" strokeWidth="2"/>
              <circle cx="100" cy="110" r="18" fill="#7a5c3a" opacity="0.15"/>
              <circle cx="100" cy="110" r="14" fill="none" stroke="#9a7050" strokeWidth="1.5"/>
              <text x="100" y="115" textAnchor="middle" fill="#9a7050" fontSize="14" fontWeight="bold" fontFamily="serif">₹</text>
            </svg>
          </div>

          {/* Brand name */}
          <div className="right-logo">
            <span className="right-logo-name">Aura</span>
          </div>

          {/* PROFESSIONAL BANKING CONTENT */}
          <div className="right-hero">
            <h2>Your wealth,<br/>secured and growing.</h2>
            <p>
              Aura Bank delivers enterprise-grade financial management
              for individuals — real-time balance tracking, automated interest
              accrual, and instant transaction history, all protected by
              bank-level encryption.
            </p>

            <div className="right-features">
              <div className="right-feature-item">
                <div className="feature-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                </div>
                <span>256-bit encrypted transactions</span>
              </div>
              <div className="right-feature-item">
                <div className="feature-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                  </svg>
                </div>
                <span>3.5% p.a. interest on savings</span>
              </div>
              <div className="right-feature-item">
                <div className="feature-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
                  </svg>
                </div>
                <span>Real-time dashboard &amp; analytics</span>
              </div>
              <div className="right-feature-item">
                <div className="feature-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                  </svg>
                </div>
                <span>24/7 account access &amp; support</span>
              </div>
            </div>
          </div>

          {/* bottom card — real images */}
          <div className="right-card">
            <div className="right-card-title">Join 50,000+ customers banking smarter</div>
            <div className="right-card-bottom">
              <div className="right-card-desc">
                Open a free savings account in under 2 minutes. No paperwork, no hidden fees.
              </div>
              <div className="right-avatars">
                <div className="avatar">
                  <img src={img1} alt="customer 1" />
                </div>
                <div className="avatar">
                  <img src={img2} alt="customer 2" />
                </div>
                <div className="avatar">
                  <img src={img3} alt="customer 3" />
                </div>
                <div className="avatar">
                  <img src={img4} alt="customer 4" />
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}