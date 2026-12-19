import React, { useEffect, useState } from 'react';
import { Search, Eye, X, Download, Printer } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatETB, formatDateTime } from '../utils/formatters';

export function TransactionsPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    type: '',
    startDate: '',
    endDate: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
  });
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    params.set('limit', '8');

    api
      .get(`/banking/transactions?${params.toString()}`)
      .then((res) => {
        setTransactions(res.data.transactions || []);
        setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .finally(() => setLoading(false));
  }, [filters]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: key === 'page' ? value : 1 }));
  };

  const exportCsv = () => {
    const headers = ['Reference', 'Date', 'Sender', 'Recipient', 'Type', 'Amount (ETB)', 'Status', 'Description'];
    const rows = transactions.map((t) => [
      t.referenceNumber,
      new Date(t.createdAt).toISOString(),
      t.senderName || '',
      t.recipientName || '',
      t.type,
      (Number(t.amountMinor || 0) / 100).toFixed(2),
      t.status,
      (t.description || '').replace(/,/g, ' '),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ethiopay-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transaction History</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Search, filter, sort, and inspect your EthioPay transactions.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={exportCsv}
          disabled={transactions.length === 0}
        >
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 10, top: 13, color: '#64748b' }} />
            <input
              className="form-control"
              style={{ paddingLeft: '2.1rem' }}
              placeholder="Search ref, name..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </div>

          <select
            className="form-control"
            value={filters.type}
            onChange={(e) => updateFilter('type', e.target.value)}
          >
            <option value="">All Types</option>
            <option value="TRANSFER">Transfer</option>
            <option value="AIRTIME">Airtime</option>
            <option value="BILL_PAYMENT">Bill Payment</option>
          </select>

          <input
            type="date"
            className="form-control"
            value={filters.startDate}
            onChange={(e) => updateFilter('startDate', e.target.value)}
            aria-label="Start date"
          />

          <input
            type="date"
            className="form-control"
            value={filters.endDate}
            onChange={(e) => updateFilter('endDate', e.target.value)}
            aria-label="End date"
          />

          <select
            className="form-control"
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(':');
              setFilters((prev) => ({ ...prev, sortBy, sortOrder, page: 1 }));
            }}
          >
            <option value="createdAt:desc">Newest First</option>
            <option value="createdAt:asc">Oldest First</option>
            <option value="amountMinor:desc">Highest Amount</option>
            <option value="amountMinor:asc">Lowest Amount</option>
          </select>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <p>Loading transactions...</p>
        ) : (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Date &amp; Time</th>
                    <th>Sender</th>
                    <th>Recipient</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => {
                    const isIncoming = t.recipientUser === user?.id && t.senderUser !== user?.id;
                    return (
                      <tr key={t._id}>
                        <td style={{ fontWeight: 600 }}>{t.referenceNumber}</td>
                        <td>{formatDateTime(t.createdAt)}</td>
                        <td>{t.senderName || '—'}</td>
                        <td>{t.recipientName || '—'}</td>
                        <td><span className="badge badge-blue">{t.type}</span></td>
                        <td style={{ fontWeight: 600, color: isIncoming ? '#059669' : '#0f172a' }}>
                          {isIncoming ? '+' : '-'}{formatETB(t.amountMinor)}
                        </td>
                        <td><span className="badge badge-success">{t.status}</span></td>
                        <td>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedTxn(t)}>
                            <Eye size={14} /> View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {transactions.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', color: '#64748b' }}>
                        No transactions match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
              <span style={{ fontSize: '0.86rem', color: '#64748b' }}>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => updateFilter('page', pagination.page - 1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => updateFilter('page', pagination.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {selectedTxn && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 100,
            padding: '1rem',
          }}
          onClick={() => setSelectedTxn(null)}
        >
          <div className="card" style={{ maxWidth: 480, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem' }}>Transaction Details</h3>
              <button type="button" onClick={() => setSelectedTxn(null)} aria-label="Close modal">
                <X size={20} />
              </button>
            </div>
            <div style={{ display: 'grid', gap: '0.5rem', fontSize: '0.92rem' }}>
              <div><strong>Reference:</strong> {selectedTxn.referenceNumber}</div>
              <div><strong>Type:</strong> {selectedTxn.type}</div>
              <div><strong>Sender:</strong> {selectedTxn.senderName} ({selectedTxn.senderAccountNumber || '—'})</div>
              <div><strong>Recipient:</strong> {selectedTxn.recipientName} ({selectedTxn.recipientAccountNumber || '—'})</div>
              <div><strong>Amount:</strong> {formatETB(selectedTxn.amountMinor)}</div>
              <div><strong>Description:</strong> {selectedTxn.description}</div>
              <div><strong>Status:</strong> {selectedTxn.status}</div>
              <div><strong>Date:</strong> {formatDateTime(selectedTxn.createdAt)}</div>
            </div>
            <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
                <Printer size={15} /> Print Receipt
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setSelectedTxn(null)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
