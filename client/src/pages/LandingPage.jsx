import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Send,
  Smartphone,
  Receipt,
  QrCode,
  Lock,
  ArrowRight,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';
import { EthioPayLogo } from '../components/EthioPayLogo';

export function LandingPage() {
  return (
    <div style={{ background: '#ffffff', minHeight: '100vh' }}>
      <header className="public-nav">
        <div className="container public-nav-inner">
          <Link to="/">
            <EthioPayLogo />
          </Link>

          <nav className="public-nav-links" aria-label="Public navigation">
            <a href="#home">Home</a>
            <a href="#about">About</a>
            <a href="#services">Services</a>
            <a href="#security">Security</a>
            <a href="#contact">Contact</a>
          </nav>

          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <Link to="/login" className="btn btn-outline btn-sm">
              Login
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm">
              Register
            </Link>
          </div>
        </div>
      </header>

      <section id="home" className="hero-banking">
        <div className="container hero-banking-grid">
          <div>
            <span className="demo-pill">
              <ShieldCheck size={16} />
              Trusted Digital Banking Platform
            </span>
            <h1
              style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: 'clamp(2.2rem, 4.2vw, 3.2rem)',
                fontWeight: 800,
                lineHeight: 1.12,
                marginBottom: '1rem',
              }}
            >
              Modern Digital Banking, Built for Speed &amp; Security.
            </h1>
            <p style={{ color: '#dbeafe', fontSize: '1.08rem', marginBottom: '1.75rem', maxWidth: '58ch' }}>
              Welcome to <strong>EthioPay</strong> — a modern online banking platform
              enabling instant transfers, QR account payments, mobile airtime top-ups, utility
              bill payments, and real-time transaction tracking.
            </p>
            <div style={{ display: 'flex', gap: '0.9rem', flexWrap: 'wrap' }}>
              <Link to="/register" className="btn btn-primary" style={{ background: '#ffffff', color: '#0b2545' }}>
                Open Account <ArrowRight size={17} />
              </Link>
              <Link
                to="/login"
                className="btn btn-outline"
                style={{ borderColor: '#93c5fd', color: '#ffffff', background: 'transparent' }}
              >
                Sign In to Dashboard
              </Link>
            </div>
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '16px',
              padding: '1.75rem',
            }}
          >
            <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#93c5fd', marginBottom: '0.5rem' }}>
              Savings Account Overview
            </div>
            <div style={{ fontSize: '1.9rem', fontWeight: 800, marginBottom: '0.25rem' }}>
              10,000.00 ETB
            </div>
            <div style={{ fontSize: '0.88rem', color: '#dbeafe', marginBottom: '1.25rem' }}>
              EthioPay Digital Savings • Instant Access
            </div>
            <div style={{ display: 'grid', gap: '0.65rem', fontSize: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0.8rem', background: 'rgba(6,24,54,0.45)', borderRadius: '8px' }}>
                <span>Instant Fund Transfers</span>
                <span style={{ color: '#6ee7b7', fontWeight: 600 }}>Active</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0.8rem', background: 'rgba(6,24,54,0.45)', borderRadius: '8px' }}>
                <span>PIN &amp; JWT Security</span>
                <span style={{ color: '#6ee7b7', fontWeight: 600 }}>Enabled</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" style={{ padding: '4.5rem 0', background: '#f8fafc' }}>
        <div className="container">
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: '1.9rem', marginBottom: '0.75rem', color: '#0b2545' }}>
            About EthioPay
          </h2>
          <p style={{ color: '#475569', maxWidth: '72ch', fontSize: '1.02rem' }}>
            EthioPay delivers a fast, intuitive online banking experience with real-time
            account management, instant transfers, utility bill payments, and comprehensive
            transaction security.
          </p>
        </div>
      </section>

      <section id="services" style={{ padding: '4.5rem 0' }}>
        <div className="container">
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: '1.9rem', marginBottom: '2rem', color: '#0b2545' }}>
            Core Banking Services
          </h2>
          <div className="stats-grid">
            {[
              { icon: Send, title: 'Instant Transfers', desc: 'Send ETB securely between EthioPay accounts with PIN confirmation and duplicate protection.' },
              { icon: QrCode, title: 'QR Receive & Lookup', desc: 'Share your masked account number or QR code to receive transfers effortlessly.' },
              { icon: Smartphone, title: 'Airtime Recharge', desc: 'Top up mobile airtime instantly for Ethio Telecom and Safaricom Ethiopia.' },
              { icon: Receipt, title: 'Utility Bill Payments', desc: 'Pay electricity, water, and internet bills with instant digital receipts.' },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.title} className="card">
                  <div style={{ width: 42, height: 42, borderRadius: 10, background: '#eff6ff', color: '#2563eb', display: 'grid', placeItems: 'center', marginBottom: '1rem' }}>
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontSize: '1.08rem', marginBottom: '0.45rem', color: '#0b2545' }}>{s.title}</h3>
                  <p style={{ fontSize: '0.92rem', color: '#64748b' }}>{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="security" style={{ padding: '4.5rem 0', background: '#eff6ff' }}>
        <div className="container">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.75rem', color: '#1d4ed8' }}>
            <Lock size={22} />
            <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: '1.8rem', color: '#0b2545' }}>
              Security Architecture
            </h2>
          </div>
          <p style={{ color: '#334155', maxWidth: '72ch' }}>
            Built with bcrypt password &amp; PIN hashing, signed JWT sessions, server-side
            integer currency math, rate limiting, Helmet HTTP headers, idempotency keys, and
            role-based access control separating Customer and Administrator privileges.
          </p>
        </div>
      </section>

      <section id="contact" style={{ padding: '4rem 0' }}>
        <div className="container">
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: '1.75rem', marginBottom: '1.25rem', color: '#0b2545' }}>
            Contact Support
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', color: '#475569' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <Mail size={18} color="#2563eb" /> support@ethiopay.et
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <Phone size={18} color="#2563eb" /> +251 11 000 0000
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={18} color="#2563eb" /> Addis Ababa, Ethiopia
            </span>
          </div>
        </div>
      </section>

      <footer style={{ background: '#0b2545', color: '#cbd5e1', padding: '2rem 0' }}>
        <div className="container" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <EthioPayLogo light />
          <p style={{ fontSize: '0.86rem' }}>
            &copy; {new Date().getFullYear()} EthioPay Online Banking. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
