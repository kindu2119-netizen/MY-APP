import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Receipt } from 'lucide-react';
import { api } from '../services/api';
import { formatETB } from '../utils/formatters';

const PROVIDERS_BY_CATEGORY = {
  ELECTRICITY: 'Ethiopian Electric Utility',
  WATER: 'Addis Ababa Water & Sewerage',
  INTERNET: 'Ethio Telecom Broadband',
  OTHER: 'Municipal Utility Service',
};

export function BillPaymentPage() {
  const [category, setCategory] = useState('ELECTRICITY');
  const [providerName, setProviderName] = useState(PROVIDERS_BY_CATEGORY.ELECTRICITY);
  const [customerReference, setCustomerReference] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCategoryChange = (val) => {
    setCategory(val);
    setProviderName(PROVIDERS_BY_CATEGORY[val]);
  };

  const handleContinue = (e) => {
    e.preventDefault();
    setError('');
    if (!customerReference.trim() || Number(amount) <= 0) {
      return setError('Customer reference and positive payment amount are required.');
    }
    setConfirming(true);
  };

  const handlePayBill = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/banking/bills', {
        category,
        providerName,
        customerReference,
        amount: Number(amount),
        pin,
      });
      setReceipt(res.data.billPayment);
      setConfirming(false);
      setPin('');
    } catch (err) {
      setError(err.response?.data?.message || 'Bill payment failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 620 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bill Payment</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Pay electricity, water, internet, and other utility bills.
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
            <label className="form-label" htmlFor="billCategory">Utility Category</label>
            <select
              id="billCategory"
              className="form-control"
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value)}
            >
              <option value="ELECTRICITY">Electricity Bill</option>
              <option value="WATER">Water Bill</option>
              <option value="INTERNET">Internet Bill</option>
              <option value="OTHER">Other Utility Bill</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="billProvider">Utility Provider</label>
            <input
              id="billProvider"
              className="form-control"
              value={providerName}
              onChange={(e) => setProviderName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="billRef">Customer Reference / Meter No.</label>
            <input
              id="billRef"
              className="form-control"
              value={customerReference}
              onChange={(e) => setCustomerReference(e.target.value)}
              placeholder="e.g. CUST-889922"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="billAmount">Payment Amount (ETB)</label>
            <input
              id="billAmount"
              type="number"
              min="1"
              step="0.01"
              className="form-control"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="350.00"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary">
            <Receipt size={16} /> Continue
          </button>
        </form>
      )}

      {confirming && (
        <form className="card" onSubmit={handlePayBill}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Confirm Bill Payment</h2>
          <p style={{ marginBottom: '1rem', color: '#334155' }}>
            Pay <strong>{Number(amount).toFixed(2)} ETB</strong> to <strong>{providerName}</strong> (Ref: {customerReference}).
          </p>
          <div className="form-group">
            <label className="form-label" htmlFor="billPin">4-Digit Transaction PIN</label>
            <input
              id="billPin"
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
              {loading ? 'Paying...' : 'Confirm & Pay'}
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
            <span>Bill payment completed!</span>
          </div>
          <div style={{ display: 'grid', gap: '0.45rem', marginBottom: '1rem' }}>
            <div><strong>Receipt Number:</strong> {receipt.receiptNumber}</div>
            <div><strong>Category:</strong> {receipt.category}</div>
            <div><strong>Provider:</strong> {receipt.providerName}</div>
            <div><strong>Customer Reference:</strong> {receipt.customerReference}</div>
            <div><strong>Amount:</strong> {formatETB(receipt.amountMinor)}</div>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setReceipt(null);
              setCustomerReference('');
              setAmount('');
            }}
          >
            Pay Another Bill
          </button>
        </div>
      )}
    </div>
  );
}
