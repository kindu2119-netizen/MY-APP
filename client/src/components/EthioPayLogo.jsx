import React from 'react';

export function EthioPayLogo({ light = false }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
      <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill={light ? '#2563eb' : '#0b2545'} />
        <path
          d="M11 13H29M11 20H25M11 27H29"
          stroke="#ffffff"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="29" cy="20" r="3" fill="#60a5fa" />
      </svg>
      <div style={{ lineHeight: 1.1 }}>
        <span
          style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 800,
            fontSize: '1.18rem',
            color: light ? '#ffffff' : '#0b2545',
            letterSpacing: '-0.02em',
          }}
        >
          Ethio<span style={{ color: light ? '#60a5fa' : '#2563eb' }}>Pay</span>
        </span>
        <div
          style={{
            fontSize: '0.64rem',
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: light ? '#93c5fd' : '#64748b',
          }}
        >
          Online Banking
        </div>
      </div>
    </div>
  );
}
