import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import { RegisterPage } from './pages/RegisterPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { AccountsPage } from './pages/AccountsPage';
import { SendMoneyPage } from './pages/SendMoneyPage';
import { ReceiveMoneyPage } from './pages/ReceiveMoneyPage';
import { AirtimePage } from './pages/AirtimePage';
import { BillPaymentPage } from './pages/BillPaymentPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { BeneficiariesPage } from './pages/BeneficiariesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function ProtectedShell({ children, requiredRole }) {
  return (
    <ProtectedRoute requiredRole={requiredRole}>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route path="/dashboard" element={<ProtectedShell><DashboardPage /></ProtectedShell>} />
          <Route path="/accounts" element={<ProtectedShell><AccountsPage /></ProtectedShell>} />
          <Route path="/send-money" element={<ProtectedShell><SendMoneyPage /></ProtectedShell>} />
          <Route path="/receive-money" element={<ProtectedShell><ReceiveMoneyPage /></ProtectedShell>} />
          <Route path="/airtime" element={<ProtectedShell><AirtimePage /></ProtectedShell>} />
          <Route path="/bills" element={<ProtectedShell><BillPaymentPage /></ProtectedShell>} />
          <Route path="/transactions" element={<ProtectedShell><TransactionsPage /></ProtectedShell>} />
          <Route path="/beneficiaries" element={<ProtectedShell><BeneficiariesPage /></ProtectedShell>} />
          <Route path="/notifications" element={<ProtectedShell><NotificationsPage /></ProtectedShell>} />
          <Route path="/profile" element={<ProtectedShell><ProfilePage /></ProtectedShell>} />
          <Route path="/settings" element={<ProtectedShell><ProfilePage /></ProtectedShell>} />

          <Route
            path="/admin"
            element={
              <ProtectedShell requiredRole="Administrator">
                <AdminDashboardPage />
              </ProtectedShell>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
