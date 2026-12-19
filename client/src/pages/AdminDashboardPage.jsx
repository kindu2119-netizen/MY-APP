import React, { useEffect, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { Users, Wallet, Activity, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import { formatETB, formatDateTime } from '../utils/formatters';

export function AdminDashboardPage() {
  const [stats, setStats] = useState({ totalUsers: 0, totalAccounts: 0, totalTransactions: 0, totalVolumeMinor: 0 });
  const [monthlyChart, setMonthlyChart] = useState([]);
  const [users, setUsers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [activeTab, setActiveTab] = useState('users');

  const loadAll = () => {
    Promise.all([
      api.get('/admin/stats'),
      api.get(`/admin/users?search=${encodeURIComponent(userSearch)}`),
      api.get('/admin/accounts'),
      api.get('/admin/transactions'),
      api.get('/admin/audit-logs'),
    ]).then(([sRes, uRes, aRes, tRes, lRes]) => {
      setStats(sRes.data.stats);
      setMonthlyChart(sRes.data.monthlyChart || []);
      setUsers(uRes.data.users || []);
      setAccounts(aRes.data.accounts || []);
      setTransactions(tRes.data.transactions || []);
      setAuditLogs(lRes.data.logs || []);
    });
  };

  useEffect(() => {
    loadAll();
  }, [userSearch]);

  const toggleUserStatus = async (u) => {
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    await api.patch(`/admin/users/${u._id}/status`, { status: nextStatus });
    loadAll();
  };

  const changeAccountStatus = async (acc, status) => {
    await api.patch(`/admin/accounts/${acc._id}/status`, { status });
    loadAll();
  };

  const handleCreditAccount = async (acc) => {
    const input = window.prompt(`Enter amount in ETB to credit ${acc.user?.fullName || acc.maskedAccountNumber}:`, '1000');
    if (!input) return;
    const amount = Number(input);
    if (!Number.isFinite(amount) || amount <= 0) return;
    await api.post(`/admin/accounts/${acc._id}/credit`, {
      amount,
      description: 'Administrative Treasury Credit',
    });
    loadAll();
  };

  const chartData = {
    labels: monthlyChart.length ? monthlyChart.map((m) => m.label) : ['Current'],
    datasets: [
      {
        label: 'Simulated Volume (ETB)',
        data: monthlyChart.length ? monthlyChart.map((m) => m.volumeMinor / 100) : [0],
        backgroundColor: '#1d4ed8',
        borderRadius: 6,
      },
    ],
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Administrator Dashboard</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Monitor users, accounts, transactions, and security audit logs.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b', fontSize: '0.86rem' }}>Registered Users</span>
            <Users size={18} color="#2563eb" />
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, marginTop: '0.4rem' }}>{stats.totalUsers}</div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b', fontSize: '0.86rem' }}>Active Accounts</span>
            <Wallet size={18} color="#2563eb" />
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, marginTop: '0.4rem' }}>{stats.totalAccounts}</div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b', fontSize: '0.86rem' }}>Total Transactions</span>
            <Activity size={18} color="#2563eb" />
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, marginTop: '0.4rem' }}>{stats.totalTransactions}</div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b', fontSize: '0.86rem' }}>Total Volume</span>
            <ShieldAlert size={18} color="#2563eb" />
          </div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.4rem' }}>
            {formatETB(stats.totalVolumeMinor)}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Monthly Transaction Volume</h2>
        <div style={{ maxHeight: 280 }}>
          <Bar data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {[
          { id: 'users', label: 'Users' },
          { id: 'accounts', label: 'Accounts' },
          { id: 'transactions', label: 'Transactions' },
          { id: 'logs', label: 'Audit Logs' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`btn btn-sm ${activeTab === tab.id ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'users' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <h2 style={{ fontSize: '1.08rem' }}>User Management</h2>
            <input
              className="form-control"
              style={{ maxWidth: 260 }}
              placeholder="Search name, email, phone..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>{u.fullName}</td>
                    <td>{u.email}</td>
                    <td>{u.phoneNumber}</td>
                    <td><span className="badge badge-blue">{u.role}</span></td>
                    <td>
                      <span className={`badge ${u.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                        {u.status}
                      </span>
                    </td>
                    <td>
                      {u.role !== 'Administrator' && (
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleUserStatus(u)}>
                          {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'accounts' && (
        <div className="card">
          <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Account Management</h2>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Owner</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((acc) => (
                  <tr key={acc._id}>
                    <td>{acc.maskedAccountNumber}</td>
                    <td>{acc.user?.fullName}</td>
                    <td>{formatETB(acc.balanceMinor)}</td>
                    <td>
                      <span className={`badge ${acc.status === 'active' ? 'badge-success' : 'badge-warning'}`}>
                        {acc.status}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: '0.4rem' }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleCreditAccount(acc)}>
                        + Credit
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => changeAccountStatus(acc, 'active')}>
                        Activate
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => changeAccountStatus(acc, 'frozen')}>
                        Freeze
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="card">
          <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Transaction Monitoring</h2>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Type</th>
                  <th>Sender</th>
                  <th>Recipient</th>
                  <th>Amount</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t._id}>
                    <td>{t.referenceNumber}</td>
                    <td><span className="badge badge-blue">{t.type}</span></td>
                    <td>{t.senderName}</td>
                    <td>{t.recipientName}</td>
                    <td>{formatETB(t.amountMinor)}</td>
                    <td>{formatDateTime(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="card">
          <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Security Audit Logs</h2>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Actor</th>
                  <th>Role</th>
                  <th>Action</th>
                  <th>Details</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((l) => (
                  <tr key={l._id}>
                    <td>{formatDateTime(l.createdAt)}</td>
                    <td>{l.actorEmail || 'System'}</td>
                    <td>{l.actorRole}</td>
                    <td><strong>{l.action}</strong></td>
                    <td>{l.details}</td>
                    <td>
                      <span className={`badge ${l.status === 'SUCCESS' ? 'badge-success' : 'badge-danger'}`}>
                        {l.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
