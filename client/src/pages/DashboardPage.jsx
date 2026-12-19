import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Send,
  QrCode,
  Smartphone,
  Receipt,
  History,
  ArrowUpRight,
  ArrowDownLeft,
  Bell,
  Eye,
  EyeOff,
  Copy,
  Check,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatETB, formatDateTime, maskAccount } from '../utils/formatters';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export function DashboardPage() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hideBalance, setHideBalance] = useState(false);
  const [copiedAcc, setCopiedAcc] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/accounts'),
      api.get('/banking/transactions?limit=25'),
      api.get('/notifications'),
    ])
      .then(([accRes, txnRes, notifRes]) => {
        setAccounts(accRes.data.accounts || []);
        setTransactions(txnRes.data.transactions || []);
        setNotifications(notifRes.data.notifications || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const primaryAccount = accounts[0];

  const { incomeMinor, expenseMinor, chartData } = useMemo(() => {
    let income = 0;
    let expense = 0;
    const monthly = {};

    transactions.forEach((t) => {
      const monthKey = new Date(t.createdAt).toLocaleString('en-US', { month: 'short' });
      if (!monthly[monthKey]) monthly[monthKey] = { in: 0, out: 0 };

      const isIncoming = t.recipientUser === user?.id && t.senderUser !== user?.id;
      if (isIncoming) {
        income += t.amountMinor;
        monthly[monthKey].in += t.amountMinor / 100;
      } else {
        expense += t.amountMinor;
        monthly[monthKey].out += t.amountMinor / 100;
      }
    });

    const labels = Object.keys(monthly);
    return {
      incomeMinor: income,
      expenseMinor: expense,
      chartData: {
        labels: labels.length ? labels : ['Current'],
        datasets: [
          {
            label: 'Income (ETB)',
            data: labels.length ? labels.map((l) => monthly[l].in) : [0],
            backgroundColor: '#2563eb',
            borderRadius: 6,
          },
          {
            label: 'Expenses (ETB)',
            data: labels.length ? labels.map((l) => monthly[l].out) : [0],
            backgroundColor: '#93c5fd',
            borderRadius: 6,
          },
        ],
      },
    };
  }, [transactions, user?.id]);

  if (loading) {
    return <div className="card">Loading your EthioPay dashboard...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Customer Dashboard</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Overview of your EthioPay account and recent activity.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #0b2545, #1d4ed8)',
            color: '#ffffff',
            border: 'none',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
            <span style={{ fontSize: '0.82rem', color: '#bfdbfe' }}>Available Balance</span>
            <button
              type="button"
              onClick={() => setHideBalance((v) => !v)}
              aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
              style={{ color: '#dbeafe', display: 'inline-flex', alignItems: 'center' }}
            >
              {hideBalance ? <Eye size={17} /> : <EyeOff size={17} />}
            </button>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginBottom: '0.5rem' }}>
            {hideBalance
              ? '•••••••• ETB'
              : primaryAccount
                ? formatETB(primaryAccount.balanceMinor)
                : '0.00 ETB'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', fontSize: '0.85rem', color: '#dbeafe' }}>
            <span>
              Account: {primaryAccount ? maskAccount(primaryAccount.accountNumber) : '—'} •{' '}
              {primaryAccount?.accountType || 'Savings'}
            </span>
            {primaryAccount && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(primaryAccount.accountNumber);
                  setCopiedAcc(true);
                  setTimeout(() => setCopiedAcc(false), 1800);
                }}
                style={{
                  color: '#ffffff',
                  background: 'rgba(255,255,255,0.16)',
                  padding: '0.2rem 0.5rem',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                }}
              >
                {copiedAcc ? <Check size={13} /> : <Copy size={13} />}
                {copiedAcc ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Total Incoming</span>
            <ArrowDownLeft size={18} color="#059669" />
          </div>
          <div style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: '0.5rem', color: '#059669' }}>
            +{formatETB(incomeMinor)}
          </div>
          <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.25rem' }}>
            Credits &amp; incoming transfers
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Total Outgoing</span>
            <ArrowUpRight size={18} color="#dc2626" />
          </div>
          <div style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: '0.5rem', color: '#0f172a' }}>
            -{formatETB(expenseMinor)}
          </div>
          <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.25rem' }}>
            Transfers, airtime &amp; bills
          </div>
        </div>
      </div>

      <div className="quick-actions-grid">
        <Link to="/send-money" className="quick-action-btn">
          <Send size={22} color="#2563eb" />
          <span>Send Money</span>
        </Link>
        <Link to="/receive-money" className="quick-action-btn">
          <QrCode size={22} color="#2563eb" />
          <span>Receive Money</span>
        </Link>
        <Link to="/airtime" className="quick-action-btn">
          <Smartphone size={22} color="#2563eb" />
          <span>Airtime Recharge</span>
        </Link>
        <Link to="/bills" className="quick-action-btn">
          <Receipt size={22} color="#2563eb" />
          <span>Bill Payment</span>
        </Link>
        <Link to="/transactions" className="quick-action-btn">
          <History size={22} color="#2563eb" />
          <span>Transaction History</span>
        </Link>
      </div>

      <div className="two-col-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <h2 style={{ fontSize: '1.08rem', marginBottom: '1rem' }}>Monthly Transaction Summary</h2>
          <Bar
            data={chartData}
            options={{
              responsive: true,
              plugins: { legend: { position: 'bottom' } },
            }}
          />
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.08rem' }}>Recent Notifications</h2>
            <Link to="/notifications" style={{ fontSize: '0.85rem', color: '#2563eb', fontWeight: 600 }}>
              View All
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No notifications yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {notifications.slice(0, 4).map((n) => (
                <div
                  key={n._id}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '8px',
                    background: n.isRead ? '#f8fafc' : '#eff6ff',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, fontSize: '0.88rem' }}>
                    <Bell size={14} color="#2563eb" />
                    <span>{n.title}</span>
                  </div>
                  <p style={{ fontSize: '0.83rem', color: '#475569', marginTop: '0.2rem' }}>{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.08rem' }}>Recent Transactions</h2>
          <Link to="/transactions" style={{ fontSize: '0.85rem', color: '#2563eb', fontWeight: 600 }}>
            Full History
          </Link>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Type</th>
                <th>Counterparty</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.slice(0, 6).map((t) => {
                const isIncoming = t.recipientUser === user?.id && t.senderUser !== user?.id;
                return (
                  <tr key={t._id}>
                    <td style={{ fontWeight: 600 }}>{t.referenceNumber}</td>
                    <td><span className="badge badge-blue">{t.type}</span></td>
                    <td>{isIncoming ? t.senderName : t.recipientName}</td>
                    <td style={{ fontWeight: 600, color: isIncoming ? '#059669' : '#0f172a' }}>
                      {isIncoming ? '+' : '-'}{formatETB(t.amountMinor)}
                    </td>
                    <td><span className="badge badge-success">{t.status}</span></td>
                    <td>{formatDateTime(t.createdAt)}</td>
                  </tr>
                );
              })}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#64748b' }}>
                    No transactions recorded yet.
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
