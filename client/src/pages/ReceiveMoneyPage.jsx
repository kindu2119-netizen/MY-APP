import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatETB, formatDateTime, maskAccount } from '../utils/formatters';

export function ReceiveMoneyPage() {
  const { user } = useAuth();
  const [account, setAccount] = useState(null);
  const [incoming, setIncoming] = useState([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/accounts'),
      api.get('/banking/transactions?direction=incoming&limit=10'),
    ]).then(([accRes, txnRes]) => {
      setAccount(accRes.data.accounts?.[0] || null);
      setIncoming(txnRes.data.transactions || []);
    });
  }, []);

  const handleCopy = () => {
    if (!account) return;
    navigator.clipboard.writeText(account.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const qrPayload = account
    ? JSON.stringify({
        bank: 'EthioPay Demo',
        accountNumber: account.accountNumber,
        accountHolder: user?.fullName,
      })
    : '';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Receive Money</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Share your account number or QR code to receive instant transfers.
          </p>
        </div>
      </div>

      <div className="two-col-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Account Information</h2>
          <div style={{ display: 'grid', gap: '0.65rem', marginBottom: '1.25rem' }}>
            <div><strong>Account Holder:</strong> {user?.fullName}</div>
            <div><strong>Masked Account:</strong> {account ? maskAccount(account.accountNumber) : '—'}</div>
            <div><strong>Account Number:</strong> {account?.accountNumber || '—'}</div>
            <div><strong>Current Balance:</strong> {account ? formatETB(account.balanceMinor) : '—'}</div>
          </div>
          <button type="button" className="btn btn-primary" onClick={handleCopy} disabled={!account}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copied Account Number' : 'Copy Account Number'}
          </button>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Account QR Code</h2>
          {qrPayload ? (
            <div style={{ padding: '1rem', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
              <QRCodeSVG value={qrPayload} size={170} />
            </div>
          ) : (
            <p>Loading QR...</p>
          )}
          <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.75rem', textAlign: 'center' }}>
            Scan to pay this EthioPay account
          </p>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Incoming Transactions</h2>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Sender</th>
                <th>Amount</th>
                <th>Description</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {incoming.map((t) => (
                <tr key={t._id}>
                  <td style={{ fontWeight: 600 }}>{t.referenceNumber}</td>
                  <td>{t.senderName}</td>
                  <td style={{ color: '#059669', fontWeight: 600 }}>+{formatETB(t.amountMinor)}</td>
                  <td>{t.description}</td>
                  <td>{formatDateTime(t.createdAt)}</td>
                </tr>
              ))}
              {incoming.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: '#64748b' }}>
                    No incoming transfers yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
