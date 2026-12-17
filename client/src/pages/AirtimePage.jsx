import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Smartphone } from 'lucide-react';
import { api } from '../services/api';
import { formatETB } from '../utils/formatters';

export function AirtimePage() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [networkProvider, setNetworkProvider] = useState('Ethio Telecom');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleContinue = (e) => {
    e.preventDefault();
    setError('');
    if (!phoneNumber.trim() || Number(amount) <= 0) {
      return setError('Enter a valid phone number and positive recharge amount.');
    }
    setConfirming(true);
  };

  const handleRecharge = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/banking/airtime', {
        phoneNumber,
        networkProvider,
        amount: Number(amount),
        pin,
      });
      setReceipt(res.data.recharge);
      setConfirming(false);
      setPin('');
    } catch (err) {
      setError(err.response?.data?.message || 'Airtime recharge failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 620 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Airtime Recharge</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Top up mobile airtime for Ethio Telecom or Safaricom Ethiopia.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {!confirming && !receipt && (
        <form className="card" onSubmit={handleContinue}>
          <div className="form-group">
            <label className="form-label" htmlFor="networkProvider">Network Provider</label>
            <select
              id="networkProvider"
              className="form-control"
              value={networkProvider}
              onChange={(e) => setNetworkProvider(e.target.value)}
            >
              <option value="Ethio Telecom">Ethio Telecom</option>
              <option value="Safaricom Ethiopia">Safaricom Ethiopia</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="airtimePhone">Mobile Phone Number</label>
            <input
              id="airtimePhone"
              className="form-control"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+251911223344"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="airtimeAmount">Recharge Amount (ETB)</label>
            <input
              id="airtimeAmount"
              type="number"
              min="5"
              step="1"
              className="form-control"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="50"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary">
            <Smartphone size={16} /> Continue
          </button>
        </form>
      )}

      {confirming && (
        <form className="card" onSubmit={handleRecharge}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Confirm Airtime Recharge</h2>
          <p style={{ marginBottom: '1rem', color: '#334155' }}>
            Recharge <strong>{Number(amount).toFixed(2)} ETB</strong> to <strong>{phoneNumber}</strong> ({networkProvider}).
          </p>
          <div className="form-group">
            <label className="form-label" htmlFor="airtimePin">4-Digit Transaction PIN</label>
            <input
              id="airtimePin"
              type="password"
              maxLength={4}
              className="form-control"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Processing...' : 'Confirm Recharge'}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setConfirming(false)}>
              Back
            </button>
          </div>
        </form>
      )}

      {receipt && (
        <div className="card">
          <div className="alert alert-success">
            <CheckCircle2 size={18} />
            <span>Airtime recharge successful!</span>
          </div>
          <div style={{ display: 'grid', gap: '0.45rem', marginBottom: '1rem' }}>
            <div><strong>Receipt Number:</strong> {receipt.receiptNumber}</div>
            <div><strong>Provider:</strong> {receipt.networkProvider}</div>
            <div><strong>Phone Number:</strong> {receipt.phoneNumber}</div>
            <div><strong>Amount:</strong> {formatETB(receipt.amountMinor)}</div>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setReceipt(null);
              setAmount('');
              setPhoneNumber('');
            }}
          >
            New Recharge
          </button>
        </div>
      )}
    </div>
  );
}
