import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Wallet,
  Send,
  QrCode,
  Smartphone,
  Receipt,
  History,
  Users,
  Bell,
  User,
  Settings,
  LogOut,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { EthioPayLogo } from '../components/EthioPayLogo';

export function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/accounts', label: 'My Accounts', icon: Wallet },
    { to: '/send-money', label: 'Send Money', icon: Send },
    { to: '/receive-money', label: 'Receive Money', icon: QrCode },
    { to: '/airtime', label: 'Airtime', icon: Smartphone },
    { to: '/bills', label: 'Bill Payment', icon: Receipt },
    { to: '/transactions', label: 'Transactions', icon: History },
    { to: '/beneficiaries', label: 'Beneficiaries', icon: Users },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <EthioPayLogo light />
          <button
            type="button"
            className="mobile-only"
            style={{ color: '#fff' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Banking navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {user?.role === 'Administrator' && (
            <NavLink
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <ShieldCheck size={18} />
              <span>Admin Panel</span>
            </NavLink>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="sidebar-link"
            style={{ marginTop: 'auto', color: '#fca5a5', textAlign: 'left', width: '100%' }}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              className="mobile-only"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} color="#0b2545" />
            </button>
            <span style={{ fontWeight: 600, color: '#334155' }}>
              Welcome, {user?.fullName}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <span className="badge badge-blue">{user?.role}</span>
            <NavLink to="/notifications" aria-label="Notifications" style={{ color: '#334155' }}>
              <Bell size={20} />
            </NavLink>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
