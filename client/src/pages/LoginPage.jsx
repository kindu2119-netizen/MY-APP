import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, LogIn } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { EthioPayLogo } from '../components/EthioPayLogo';

export function LoginPage() {
  const navigate = useNavigate();
  const { loginSuccess } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim() || !password) {
      return setError('Please enter your email/phone number and password.');
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/login', { identifier, password });
      loginSuccess(res.data.token, res.data.user);
      navigate(res.data.user.role === 'Administrator' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/">
            <EthioPayLogo />
          </Link>
          <span className="badge badge-blue">Secure Login</span>
        </div>

        <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: '1.45rem', marginBottom: '0.35rem' }}>
          Welcome Back
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
          Sign in with your registered email or phone number.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="identifier">Email or Phone Number</label>
            <input
              id="identifier"
              className="form-control"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="abebe@ethiopay.et or +251911223344"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                style={{ paddingRight: '2.75rem' }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b',
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            <LogIn size={17} />
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.9rem', color: '#64748b' }}>
          New to EthioPay?{' '}
          <Link to="/register" style={{ color: '#2563eb', fontWeight: 600 }}>
            Create Demo Account
          </Link>
        </p>
      </div>
    </div>
  );
}
