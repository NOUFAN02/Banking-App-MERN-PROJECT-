import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../lib/api';
import '../styles/login.css';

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

function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email) {
      setError('Email is required');
      return;
    }
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address');
      return;
    }

    if (!formData.password) {
      setError('Password is required');
      return;
    }

    setLoading(true);
    try {
      const response = await API.post('/auth/login', formData);
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      if (response.data.user.role === 'admin') {
        navigate('/admin');
      } else if (!response.data.user.profileComplete) {
        navigate('/setup');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-root">

      {/* ── LEFT PANEL ── */}
      <div className="login-left">
        <div className="login-logo">
          <AuraIcon size={34} />
          <span className="login-logo-name">Aura</span>
        </div>

        <div className="login-form-wrap">
          <div className="login-welcome-pill">
            <span className="pill-dot"></span>
            Secure Login Portal
          </div>

          <h1 className="login-heading">Sign in to your account</h1>
          <p className="login-sub">Enter your credentials to access your banking dashboard.</p>

          {error && <div className="login-alert">{error}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="login-field">
              <label>Email Address</label>
              <div className="login-input-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="2">
                  <rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 7 10-7"/>
                </svg>
                <input name="email" type="email" placeholder="you@example.com" value={formData.email} onChange={handleChange} required />
              </div>
            </div>

            <div className="login-field">
              <div className="login-label-row">
                <label>Password</label>
                <a href="/forgot-password" className="login-forgot">Forgot password?</a>
              </div>
              <div className="login-input-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="2">
                  <rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>
                </svg>
                <input name="password" type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={formData.password} onChange={handleChange} required />
                <button type="button" className="toggle-pw" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  ) : (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button type="submit" className="login-btn" disabled={loading}>
              <span className="login-btn-inner">
                {loading ? <><span className="spinner"></span> Signing in...</> : <>Sign In <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></>}
              </span>
            </button>
          </form>

          <p className="login-signup-link">New to Aura Bank? <a href="/signup">Open a free account</a></p>

          <div className="login-security">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#bbb" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            <span>Protected by 256-bit SSL encryption</span>
          </div>
        </div>

        <div className="login-footer">
          <span className="footer-badge">🏦 RBI Regulated</span>
          <span className="footer-sep">·</span>
          <span className="footer-badge">✅ FDIC Insured</span>
          <span className="footer-sep">·</span>
          <span className="footer-badge">🔒 Secure</span>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="login-right">
        <div className="beam1"></div>
        <div className="beam2"></div>
        <div className="login-right-inner">

          {/* top brand */}
          <div className="right-brand">
            <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="10" fill="rgba(255,255,255,0.1)"/>
              <path d="M18 6L30 28H6L18 6Z" fill="white" opacity="0.85"/>
              <path d="M18 14L24 28H12L18 14Z" fill="rgba(255,255,255,0.1)"/>
            </svg>
            <span>Aura Bank</span>
          </div>

          {/* center — headline + trust stats */}
          <div className="right-center">
            <div className="right-eyebrow">Trusted by thousands</div>
            <h2 className="right-headline">
              The smarter way<br/>to bank in India.
            </h2>
            <p className="right-desc">
              Aura Bank combines security, simplicity and speed —
              giving you complete control over your savings,
              deposits and financial future.
            </p>

            {/* horizontal divider */}
            <div className="right-divider"></div>

            {/* 3 trust stats */}
            <div className="right-stats-row">
              <div className="right-stat-item">
                <div className="right-stat-number">₹2.4Cr+</div>
                <div className="right-stat-label">Total deposits managed</div>
              </div>
              <div className="right-stat-sep"></div>
              <div className="right-stat-item">
                <div className="right-stat-number">3.5%</div>
                <div className="right-stat-label">Annual interest rate</div>
              </div>
              <div className="right-stat-sep"></div>
              <div className="right-stat-item">
                <div className="right-stat-number">50K+</div>
                <div className="right-stat-label">Active customers</div>
              </div>
            </div>

            {/* trust badges row */}
            <div className="right-trust-row">
              <div className="right-trust-item">
                <div className="right-trust-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                </div>
                <span>Bank-level security</span>
              </div>
              <div className="right-trust-item">
                <div className="right-trust-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
                <span>RBI compliant</span>
              </div>
              <div className="right-trust-item">
                <div className="right-trust-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                  </svg>
                </div>
                <span>24/7 support</span>
              </div>
            </div>
          </div>

          {/* bottom quote */}
          <div className="right-quote">
            <div className="quote-line"></div>
            <p>"Your financial security is not just our promise — it's our purpose."</p>
            <span>— Aura Bank, est. 2024</span>
          </div>

        </div>
      </div>

    </div>
  );
}

export default Login;
