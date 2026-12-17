import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '../services/api';
import { formatDateTime } from '../utils/formatters';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = () => {
    api
      .get('/notifications')
      .then((res) => setNotifications(res.data.notifications || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markRead = async (id) => {
    await api.put(`/notifications/${id}/read`);
    loadNotifications();
  };

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    loadNotifications();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Real-time alerts for transfers, airtime, bill payments, and security events.
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={markAllRead}>
          <CheckCheck size={16} /> Mark All as Read
        </button>
      </div>

      <div className="card">
        {loading ? (
          <p>Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <p style={{ color: '#64748b' }}>You have no notifications.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {notifications.map((n) => (
              <div
                key={n._id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                  padding: '0.95rem',
                  borderRadius: '10px',
                  background: n.isRead ? '#f8fafc' : '#eff6ff',
                  border: '1px solid #e2e8f0',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
                    <Bell size={15} color="#2563eb" />
                    <span>{n.title}</span>
                    <span className="badge badge-blue">{n.category}</span>
                  </div>
                  <p style={{ fontSize: '0.9rem', color: '#334155', marginTop: '0.25rem' }}>{n.message}</p>
                  <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{formatDateTime(n.createdAt)}</span>
                </div>

                {!n.isRead && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => markRead(n._id)}>
                    Mark Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
