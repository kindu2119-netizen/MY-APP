import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Edit2, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';

export function BeneficiariesPage() {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [form, setForm] = useState({ nickname: '', accountNumber: '', recipientName: '', notes: '' });
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const loadBeneficiaries = () => {
    api
      .get('/beneficiaries')
      .then((res) => setBeneficiaries(res.data.beneficiaries || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBeneficiaries();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      if (editingId) {
        await api.put(`/beneficiaries/${editingId}`, {
          nickname: form.nickname,
          recipientName: form.recipientName,
          notes: form.notes,
        });
        setFeedback({ type: 'success', text: 'Beneficiary updated.' });
      } else {
        await api.post('/beneficiaries', form);
        setFeedback({ type: 'success', text: 'Beneficiary added.' });
      }
      setForm({ nickname: '', accountNumber: '', recipientName: '', notes: '' });
      setEditingId(null);
      loadBeneficiaries();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Operation failed.' });
    }
  };

  const handleDelete = async (id) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.delete(`/beneficiaries/${id}`);
      setFeedback({ type: 'success', text: 'Beneficiary removed.' });
      loadBeneficiaries();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Delete failed.' });
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Beneficiaries</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Manage saved EthioPay recipients for faster transfers.
          </p>
        </div>
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="two-col-grid">
        <form className="card" onSubmit={handleSubmit}>
          <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>
            {editingId ? 'Edit Beneficiary' : 'Add New Beneficiary'}
          </h2>
          <div className="form-group">
            <label className="form-label" htmlFor="benNick">Nickname</label>
            <input
              id="benNick"
              className="form-control"
              value={form.nickname}
              onChange={(e) => setForm((p) => ({ ...p, nickname: e.target.value }))}
              required
            />
          </div>
          {!editingId && (
            <div className="form-group">
              <label className="form-label" htmlFor="benAcc">Account Number</label>
              <input
                id="benAcc"
                className="form-control"
                value={form.accountNumber}
                onChange={(e) => setForm((p) => ({ ...p, accountNumber: e.target.value }))}
                required
              />
            </div>
          )}
          <div className="form-group">
            <label className="form-label" htmlFor="benName">Recipient Full Name</label>
            <input
              id="benName"
              className="form-control"
              value={form.recipientName}
              onChange={(e) => setForm((p) => ({ ...p, recipientName: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="benNotes">Notes</label>
            <input
              id="benNotes"
              className="form-control"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button type="submit" className="btn btn-primary">
              <Plus size={16} /> {editingId ? 'Save Changes' : 'Add Beneficiary'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setEditingId(null);
                  setForm({ nickname: '', accountNumber: '', recipientName: '', notes: '' });
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="card">
          <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Saved Beneficiaries</h2>
          {loading ? (
            <p>Loading...</p>
          ) : beneficiaries.length === 0 ? (
            <p style={{ color: '#64748b' }}>No beneficiaries saved yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {beneficiaries.map((b) => (
                <div
                  key={b._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.85rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{b.nickname}</div>
                    <div style={{ fontSize: '0.86rem', color: '#475569' }}>
                      {b.recipientName} • {b.accountNumber}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setEditingId(b._id);
                        setForm({
                          nickname: b.nickname,
                          accountNumber: b.accountNumber,
                          recipientName: b.recipientName,
                          notes: b.notes || '',
                        });
                      }}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(b._id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
