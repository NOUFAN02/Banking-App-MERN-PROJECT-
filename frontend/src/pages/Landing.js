import React, { useState, useEffect } from 'react';
import '../styles/Landing.css';
import img1 from '../image/image5.jpg';
import img2 from '../image/image2.jpg';
import img3 from '../image/image3.jpg';
import img4 from '../image/image4.jpg';

export default function LandingPage() {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="lp-root">

      {/* ── NAVBAR ── */}
      <nav className={`lp-nav ${scrollY > 20 ? 'scrolled' : ''}`}>
        <div className="lp-nav-inner">
          <a href="/" className="lp-nav-logo">
            <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="8" fill="#1a1a2e"/>
              <path d="M18 6L30 28H6L18 6Z" fill="white" opacity="0.9"/>
              <path d="M18 14L24 28H12L18 14Z" fill="#1a1a2e"/>
            </svg>
            <span>Aura</span>
          </a>

          <div className="lp-nav-links">
            <a href="#about">About us</a>
            <a href="#features">Features</a>
            <a href="#accounts">Accounts</a>
            <a href="#security">Security</a>
            <a href="#faq">Insights</a>
          </div>

          <div className="lp-nav-actions">
            <a href="/login" className="lp-nav-login">Log in</a>
            <a href="/signup" className="lp-nav-signup">Sign up</a>
          </div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="lp-hero">

        {/* top left pill */}
        <div className="lp-hero-pill">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
          </svg>
          Trust, Innovation, Prosperity
        </div>

        {/* big headline + right content in same row */}
        <div className="lp-hero-top">
          <h1 className="lp-hero-title">
            Effortless banking,<br/>total financial ease
          </h1>

          <div className="lp-hero-right">
            <p className="lp-hero-desc">
              Your financial needs evolve — and your bank should too. From
              managing daily expenses to planning for life's biggest moments,
              our platform adapts to support your goals at every stage.
            </p>
            <div className="lp-hero-cta-row">
              <a href="/signup" className="lp-hero-btn">Open an Account</a>
              <div className="lp-hero-trust">
                <div className="lp-hero-avatars">
                  <div className="lp-avatar"><img src={img1} alt="client" /></div>
                  <div className="lp-avatar"><img src={img2} alt="client" /></div>
                  <div className="lp-avatar"><img src={img3} alt="client" /></div>
                </div>
                <span className="lp-hero-clients">135K+ New clients</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4 cards grid */}
        <div className="lp-hero-cards">

          {/* card 1 — photo */}
          <div className="lp-hcard lp-hcard-photo">
            <img src={img1} alt="Mobile banking" className="lp-hcard-img"/>
            <div className="lp-hcard-caption">
              <span>Mobile banking</span>
              <span>at your fingertips</span>
            </div>
          </div>

          {/* card 2 — credit card mockup */}
          <div className="lp-hcard lp-hcard-orange">
            <div className="lp-hcard-orange-inner">
              <div className="lp-cc-top">
                <div className="lp-cc-logo">
                  <svg width="18" height="18" viewBox="0 0 36 36" fill="none">
                    <rect width="36" height="36" rx="8" fill="rgba(255,255,255,0.3)"/>
                    <path d="M18 6L30 28H6L18 6Z" fill="white" opacity="0.9"/>
                    <path d="M18 14L24 28H12L18 14Z" fill="rgba(255,255,255,0.3)"/>
                  </svg>
                  <span>Aura</span>
                </div>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5">
                  <path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>
                </svg>
              </div>

              <div className="lp-cc-chip">
                <svg width="32" height="24" viewBox="0 0 32 24" fill="none">
                  <rect width="32" height="24" rx="4" fill="rgba(255,255,255,0.25)"/>
                  <line x1="0" y1="8" x2="32" y2="8" stroke="rgba(255,255,255,0.2)" strokeWidth="1"/>
                  <line x1="0" y1="16" x2="32" y2="16" stroke="rgba(255,255,255,0.2)" strokeWidth="1"/>
                  <line x1="16" y1="0" x2="16" y2="24" stroke="rgba(255,255,255,0.2)" strokeWidth="1"/>
                </svg>
              </div>

              <div className="lp-cc-type">Credit Card</div>
              <div className="lp-cc-number">•••• •••• •••• 5769</div>

              <div className="lp-cc-bottom">
                <div className="lp-cc-name">
                  <div>Aura</div>
                  <div>Winklevoss</div>
                </div>
                <div className="lp-cc-visa">VISA</div>
              </div>
            </div>

            {/* small user info below card */}
            <div className="lp-cc-user">
              <div className="lp-cc-user-avatar"><img src={img2} alt="user"/></div>
              <div className="lp-cc-user-info">
                <span className="lp-cc-user-name">Jerry Wick</span>
                <span className="lp-cc-user-bal">$329,394.23</span>
              </div>
              <div className="lp-cc-user-actions">
                <button className="lp-cc-action">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                  </svg>
                </button>
                <button className="lp-cc-action">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* card 3 — photo */}
          <div className="lp-hcard lp-hcard-photo">
            <img src={img3} alt="Advising" className="lp-hcard-img"/>
            <div className="lp-hcard-caption">
              <span>Advising our</span>
              <span>customers 24/7</span>
            </div>
          </div>

          {/* card 4 — custom cards */}
          <div className="lp-hcard lp-hcard-light">
            <img src={img4} alt="Custom cards" className="lp-hcard-img lp-hcard-img-contain"/>
            <div className="lp-hcard-caption dark">
              <span>Custom cards</span>
            </div>
          </div>

        </div>

        {/* bottom bar */}
        <div className="lp-hero-bottom">
          <div className="lp-partners">
            <span className="lp-partners-label">Our trusted partners</span>
            <div className="lp-partner-names">
              <span>Revolute</span>
              <span>Payoneer</span>
              <span>PayPal</span>
              <span>Monobank</span>
            </div>
          </div>

          <div className="lp-scroll-hint">
            <div className="lp-scroll-mouse">
              <div className="lp-scroll-wheel"></div>
            </div>
            <span>Scroll down to discover more</span>
          </div>

          <div className="lp-since">Since 2024</div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="lp-features" id="features">
        <div className="lp-features-inner">
          <div className="lp-features-tag">What we offer</div>
          <h2 className="lp-features-title">Everything you need,<br/>nothing you don't.</h2>

          <div className="lp-features-grid">
            {[
              { icon: '🛡', title: 'Bank-level Security', desc: 'Your data and funds are protected by 256-bit SSL encryption and multi-layer authentication at all times.' },
              { icon: '💰', title: 'High Interest Savings', desc: 'Earn 3.5% interest per annum on your savings — automatically calculated and credited instantly.' },
              { icon: '⚡', title: 'Instant Transactions', desc: 'Deposit and withdraw funds instantly. No processing delays, no hidden charges, ever.' },
              { icon: '📊', title: 'Real-time Dashboard', desc: 'Monitor your balance, track transactions and visualise your financial growth in real time.' },
              { icon: '🕐', title: '24/7 Access', desc: 'Your account is always accessible. Bank anytime, from anywhere, on any device.' },
              { icon: '📋', title: 'Full Transaction History', desc: 'Every transaction logged with date, amount and description. Complete transparency always.' },
            ].map((f, i) => (
              <div key={i} className="lp-feat-card">
                <div className="lp-feat-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── STATS ── */}
      <section className="lp-stats" id="accounts">
        <div className="lp-stats-inner">
          {[
            { val: '50,000+', label: 'Active Customers' },
            { val: '₹2.4Cr+', label: 'Deposits Managed' },
            { val: '3.5%', label: 'Annual Interest Rate' },
            { val: '99.9%', label: 'Uptime Guarantee' },
          ].map((s, i) => (
            <div key={i} className="lp-stat-item">
              <div className="lp-stat-val">{s.val}</div>
              <div className="lp-stat-lbl">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── SECURITY ── */}
      <section className="lp-security" id="security">
        <div className="lp-security-inner">
          <div className="lp-features-tag light">Security first</div>
          <h2 className="lp-features-title light">Your money is safe<br/>with us. Always.</h2>
          <div className="lp-security-grid">
            {[
              { icon: '🔒', title: '256-bit SSL Encryption', desc: 'Every transaction is protected by bank-grade encryption.' },
              { icon: '🏦', title: 'RBI Compliant', desc: 'Fully regulated and compliant with Reserve Bank of India guidelines.' },
              { icon: '✅', title: 'FDIC Insured', desc: 'Your deposits are insured for an additional layer of protection.' },
              { icon: '🔐', title: 'Secure Authentication', desc: 'JWT-based sessions ensure only you can access your account.' },
            ].map((s, i) => (
              <div key={i} className="lp-sec-card">
                <div className="lp-sec-icon">{s.icon}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="lp-faq" id="faq">
        <div className="lp-faq-inner">
          <div className="lp-features-tag">Got questions?</div>
          <h2 className="lp-features-title">Frequently asked questions.</h2>
          <div className="lp-faq-list">
            {[
              { q: 'Is Aura Bank really free to use?', a: 'Yes! Opening and maintaining an account is completely free. No monthly fees, no minimum balance requirements.' },
              { q: 'How is interest calculated?', a: 'Interest is calculated at 3.5% per annum on your account balance and credited whenever you request it.' },
              { q: 'How secure is my money?', a: 'Your account is protected by 256-bit SSL encryption, JWT authentication, and is fully RBI compliant.' },
              { q: 'Can I withdraw my money anytime?', a: 'Yes. You can deposit and withdraw funds instantly at any time with no restrictions or processing delays.' },
              { q: 'How do I contact support?', a: 'Our support team is available 24/7 through the dashboard once you have an account.' },
            ].map((item, i) => <FaqItem key={i} q={item.q} a={item.a} />)}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="lp-cta">
        <div className="lp-cta-inner">
          <h2>Ready to take control<br/>of your finances?</h2>
          <p>Join 50,000+ customers who trust Aura Bank with their savings.</p>
          <div className="lp-cta-btns">
            <a href="/signup" className="lp-hero-btn">Open Free Account</a>
            <a href="/login" className="lp-cta-ghost">Sign In</a>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-brand">
            <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="8" fill="#1a1a2e"/>
              <path d="M18 6L30 28H6L18 6Z" fill="white" opacity="0.9"/>
              <path d="M18 14L24 28H12L18 14Z" fill="#1a1a2e"/>
            </svg>
            <span>Aura Bank</span>
            <p>Secure banking for the modern era.</p>
          </div>
          <div className="lp-footer-links">
            {[
              { title: 'Product', links: ['Features', 'Security', 'Accounts'] },
              { title: 'Account', links: ['Sign Up', 'Sign In', 'Dashboard'] },
              { title: 'Legal', links: ['Privacy Policy', 'Terms', 'Cookies'] },
            ].map((col, i) => (
              <div key={i} className="lp-footer-col">
                <h4>{col.title}</h4>
                {col.links.map((l, j) => <a key={j} href="#">{l}</a>)}
              </div>
            ))}
          </div>
        </div>
        <div className="lp-footer-bottom">
          <span>© 2026 Aura Bank. All rights reserved.</span>
          <span>Built with security and trust.</span>
        </div>
      </footer>

    </div>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`lp-faq-item ${open ? 'open' : ''}`} onClick={() => setOpen(!open)}>
      <div className="lp-faq-q">
        <span>{q}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="faq-arrow">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </div>
      {open && <div className="lp-faq-a">{a}</div>}
    </div>
  );
}