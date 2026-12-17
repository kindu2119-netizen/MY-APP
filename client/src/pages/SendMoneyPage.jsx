import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Send, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { formatETB } from '../utils/formatters';

export function SendMoneyPage() {
  const [accounts, setAccounts] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [recipientAccountNumber, setRecipientAccountNumber] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [pin, setPin] = useState('');
  const [step, setStep] = useState('form'); // 'form' | 'confirm' | 'receipt'
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/accounts'), api.get('/beneficiaries')]).then(([aRes, bRes]) => {
      setAccounts(aRes.data.accounts || []);
      setBeneficiaries(bRes.data.beneficiaries || []);
    });
  }, []);

  const handleLookup = async () => {
    setError('');
    setRecipientName('');
    if (!recipientAccountNumber.trim()) {
      return setError('Enter a recipient account number first.');
    }
    try {
      const res = await api.get(`/accounts/lookup/${recipientAccountNumber.trim()}`);
      setRecipientName(res.data.recipientName);
    } catch (err) {
      setError(err.response?.data?.message || 'Recipient account not found.');
    }
  };

  const handleProceedToConfirm = async (e) => {
    e.preventDefault();
    setError('');
    const numAmount = Number(amount);
    if (!recipientAccountNumber.trim() || !numAmount || numAmount <= 0) {
      return setError('Recipient account number and a positive transfer amount are required.');
    }
    try {
      const res = await api.get(`/accounts/lookup/${recipientAccountNumber.trim()}`);
      setRecipientName(res.data.recipientName);
      setIdempotencyKey(`TRF-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      setStep('confirm');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid recipient account number.');
    }
  };

  const handleConfirmTransfer = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{4}$/.test(pin)) {
      return setError('Enter your 4-digit transaction PIN.');
    }
    setLoading(true);
    try {
      const res = await api.post('/banking/transfers', {
        senderAccountId: accounts[0]?._id,
        recipientAccountNumber: recipientAccountNumber.trim(),
        amount: Number(amount),
        description,
        pin,
        idempotencyKey,
      });
      setReceipt(res.data.transaction);
      setStep('receipt');
      setPin('');
    } catch (err) {
      setError(err.response?.data?.message || 'Transfer failed.');
    } finally {
      setLoading(false);
    }
  };

  const resetTransfer = () => {
    setStep('form');
    setRecipientAccountNumber('');
    setRecipientName('');
    setAmount('');
    setDescription('');
    setPin('');
    setReceipt(null);
    setError('');
  };

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Send Money</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Transfer ETB securely between EthioPay accounts.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {step === 'form' && (
        <div className="card">
          {beneficiaries.length > 0 && (
            <div className="form-group">
              <label className="form-label" htmlFor="savedBeneficiary">Quick Fill from Beneficiaries</label>
              <select
                id="savedBeneficiary"
                className="form-control"
                defaultValue=""
                onChange={(e) => {
                  const selected = beneficiaries.find((b) => b._id === e.target.value);
                  if (selected) {
                    setRecipientAccountNumber(selected.accountNumber);
                    setRecipientName(selected.recipientName);
                  }
                }}
              >
                <option value="">-- Select a saved beneficiary --</option>
                {beneficiaries.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.nickname} ({b.recipientName} - {b.accountNumber})
                  </option>
                ))}
              </select>
            </div>
          )}

          <form onSubmit={handleProceedToConfirm}>
            <div className="form-group">
              <label className="form-label" htmlFor="recipientAcc">Recipient Account Number</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="recipientAcc"
                  className="form-control"
                  value={recipientAccountNumber}
                  onChange={(e) => setRecipientAccountNumber(e.target.value)}
                  placeholder="e.g. 1000100000002"
                  required
                />
                <button type="button" className="btn btn-outline btn-sm" onClick={handleLookup}>
                  Verify
                </button>
              </div>
              {recipientName && (
                <span style={{ fontSize: '0.84rem', color: '#059669', fontWeight: 600 }}>
                  Verified Recipient: {recipientName}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="transferAmount">Amount (ETB)</label>
              <input
                id="transferAmount"
                type="number"
                step="0.01"
                min="1"
                className="form-control"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500.00"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="transferDesc">Description</label>
              <input
                id="transferDesc"
                className="form-control"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Payment note (optional)"
              />
            </div>

            <button type="submit" className="btn btn-primary">
              <Send size={16} />
              Continue to Confirmation
            </button>
          </form>
        </div>
      )}

      {step === 'confirm' && (
        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={20} color="#2563eb" /> Confirm Transfer
          </h2>
          <div style={{ display: 'grid', gap: '0.5rem', background: '#f8fafc', padding: '1rem', borderRadius: '8px', marginBottom: '1.25rem' }}>
            <div><strong>Recipient:</strong> {recipientName} ({recipientAccountNumber})</div>
            <div><strong>Amount:</strong> {Number(amount).toFixed(2)} ETB</div>
            <div><strong>Description:</strong> {description || 'Demo Fund Transfer'}</div>
          </div>

          <form onSubmit={handleConfirmTransfer}>
            <div className="form-group">
              <label className="form-label" htmlFor="transferPin">4-Digit Transaction PIN</label>
              <input
                id="transferPin"
                type="password"
                maxLength={4}
                className="form-control"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter 4-digit PIN"
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Processing...' : 'Confirm & Send'}
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setStep('form')}>
                Back
              </button>
            </div>
          </form>
        </div>
      )}

      {step === 'receipt' && receipt && (
        <div className="card">
          <div className="alert alert-success">
            <CheckCircle2 size={18} />
            <span>Transfer completed successfully!</span>
          </div>
          <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <div><strong>Reference Number:</strong> {receipt.referenceNumber}</div>
            <div><strong>Recipient:</strong> {receipt.recipientName} ({receipt.recipientAccountNumber})</div>
            <div><strong>Amount:</strong> {formatETB(receipt.amountMinor)}</div>
            <div><strong>Status:</strong> {receipt.status}</div>
          </div>
          <button type="button" className="btn btn-primary" onClick={resetTransfer}>
            Make Another Transfer
          </button>
        </div>
      )}
    </div>
  );
}
