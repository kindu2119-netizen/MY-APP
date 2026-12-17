import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Wallet } from 'lucide-react';
import { api } from '../services/api';
import { formatETB, formatDateTime, maskAccount } from '../utils/formatters';

export function AccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [showFull, setShowFull] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/accounts')
      .then((res) => setAccounts(res.data.accounts || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="card">Loading accounts...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Accounts</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            View your EthioPay accounts and balances.
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowFull((v) => !v)}>
          {showFull ? <EyeOff size={16} /> : <Eye size={16} />}
          {showFull ? 'Mask Account Numbers' : 'Show Full Numbers'}
        </button>
      </div>

      <div className="stats-grid">
        {accounts.map((acc) => (
          <div key={acc._id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <Wallet size={20} color="#2563eb" />
                <strong>{acc.accountType} Account</strong>
              </div>
              <span className={`badge ${acc.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                {acc.status}
              </span>
            </div>

            <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#0b2545', marginBottom: '0.75rem' }}>
              {formatETB(acc.balanceMinor)}
            </div>

            <div style={{ fontSize: '0.9rem', color: '#475569', display: 'grid', gap: '0.35rem' }}>
              <div>
                <strong>Account Number:</strong>{' '}
                {showFull ? acc.accountNumber : maskAccount(acc.accountNumber)}
              </div>
              <div>
                <strong>Currency:</strong> {acc.currency}
              </div>
              <div>
                <strong>Opened:</strong> {formatDateTime(acc.createdAt)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
