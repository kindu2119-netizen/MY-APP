import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { maskAccount } from '../utils/formatters';

export function ProfilePage() {
  const { user, updateUserState, logout } = useAuth();
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [prefs, setPrefs] = useState(
    user?.notificationPreferences || { transfers: true, airtime: true, bills: true, security: true }
  );
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
  const [pinForm, setPinForm] = useState({ currentPassword: '', newPin: '', confirmNewPin: '' });
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    api.get('/accounts').then((res) => setAccount(res.data.accounts?.[0] || null));
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.put('/auth/profile', {
        fullName,
        phoneNumber,
        notificationPreferences: prefs,
      });
      updateUserState(res.data.user);
      setFeedback({ type: 'success', text: 'Profile and notification settings updated.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Update failed.' });
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      await api.put('/auth/change-password', passwords);
      setPasswords({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      setFeedback({ type: 'success', text: 'Password changed successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Password update failed.' });
    }
  };

  const handlePinChange = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      await api.put('/auth/change-pin', pinForm);
      setPinForm({ currentPassword: '', newPin: '', confirmNewPin: '' });
      setFeedback({ type: 'success', text: 'Transaction PIN updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'PIN update failed.' });
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile &amp; Settings</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Manage your personal details, security password, and notification preferences.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
        >
          <LogOut size={15} /> Logout
        </button>
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="two-col-grid">
        <form className="card" onSubmit={handleProfileSave}>
          <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Personal &amp; Account Information</h2>
          <div className="form-group">
            <label className="form-label" htmlFor="profName">Full Name</label>
            <input id="profName" className="form-control" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="profEmail">Email Address</label>
            <input id="profEmail" className="form-control" value={user?.email || ''} disabled />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="profPhone">Phone Number</label>
            <input id="profPhone" className="form-control" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Account</label>
            <input className="form-control" value={account ? `${maskAccount(account.accountNumber)} (${account.accountType})` : '—'} disabled />
          </div>

          <h3 style={{ fontSize: '0.96rem', margin: '1rem 0 0.65rem' }}>Notification Settings</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.9rem' }}>
            {['transfers', 'airtime', 'bills', 'security'].map((k) => (
              <label key={k} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[k])}
                  onChange={(e) => setPrefs((p) => ({ ...p, [k]: e.target.checked }))}
                />
                <span style={{ textTransform: 'capitalize' }}>{k}</span>
              </label>
            ))}
          </div>

          <button type="submit" className="btn btn-primary">Save Profile</button>
        </form>

        <form className="card" onSubmit={handlePasswordChange}>
          <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Change Password</h2>
          <div className="form-group">
            <label className="form-label" htmlFor="curPass">Current Password</label>
            <input
              id="curPass"
              type="password"
              className="form-control"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="newPass">New Password (min 8 chars)</label>
            <input
              id="newPass"
              type="password"
              className="form-control"
              value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="confNewPass">Confirm New Password</label>
            <input
              id="confNewPass"
              type="password"
              className="form-control"
              value={passwords.confirmNewPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, confirmNewPassword: e.target.value }))}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary">Update Password</button>
        </form>
      </div>

      <form className="card" style={{ marginTop: '1.5rem', maxWidth: 560 }} onSubmit={handlePinChange}>
        <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Change 4-Digit Transaction PIN</h2>
        <div className="form-group">
          <label className="form-label" htmlFor="pinCurPass">Account Password</label>
          <input
            id="pinCurPass"
            type="password"
            className="form-control"
            value={pinForm.currentPassword}
            onChange={(e) => setPinForm((p) => ({ ...p, currentPassword: e.target.value }))}
            required
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="newPin">New 4-Digit PIN</label>
            <input
              id="newPin"
              type="password"
              maxLength={4}
              className="form-control"
              value={pinForm.newPin}
              onChange={(e) => setPinForm((p) => ({ ...p, newPin: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="confPin">Confirm New PIN</label>
            <input
              id="confPin"
              type="password"
              maxLength={4}
              className="form-control"
              value={pinForm.confirmNewPin}
              onChange={(e) => setPinForm((p) => ({ ...p, confirmNewPin: e.target.value }))}
              required
            />
          </div>
        </div>
        <button type="submit" className="btn btn-primary">Update Transaction PIN</button>
      </form>
    </div>
  );
}
