/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { ThemeProvider } from './ThemeContext';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PhonePromptModal } from './components/PhonePromptModal';
import { AdminShell } from './components/admin/AdminShell';

import Home from './pages/public/Home';
import AvailableWork from './pages/public/AvailableWork';
import WorkDetails from './pages/public/WorkDetails';
import ApplyWork from './pages/public/ApplyWork';
import MyWork from './pages/public/MyWork';
import Profile from './pages/public/Profile';
import ApplySuccess from './pages/public/ApplySuccess';

import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AddWork from './pages/admin/AddWork';
import AllWork from './pages/admin/AllWork';
import Applications from './pages/admin/Applications';
import AdminWorkDetails from './pages/admin/AdminWorkDetails';
import RequestAccess from './pages/admin/RequestAccess';
import AdminRequests from './pages/admin/AdminRequests';

function AppRoutes() {
  const location = useLocation();

  const isAdminConsoleRoute =
    location.pathname.startsWith('/admin') &&
    location.pathname !== '/admin/login' &&
    location.pathname !== '/admin/request-access';

  return (
    <div className="min-h-screen flex flex-col bg-theme-main text-theme-main font-sans transition-colors duration-200">
      {!isAdminConsoleRoute && <Navbar />}
      <PhonePromptModal />
      <main
        className={
          isAdminConsoleRoute
            ? 'flex-grow flex flex-col relative z-10'
            : 'flex-grow flex flex-col relative z-10 pt-16 md:pt-20 pb-20 md:pb-0'
        }
      >
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/work" element={<AvailableWork />} />
          <Route path="/work/:id" element={<WorkDetails />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/request-access" element={<RequestAccess />} />

          {/* User Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/work/:id/apply" element={<ApplyWork />} />
            <Route path="/work/:id/success" element={<ApplySuccess />} />
            <Route path="/my-work" element={<MyWork />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          {/* Admin Protected Routes wrapped in AdminShell */}
          <Route element={<ProtectedRoute requireAdmin />}>
            <Route
              path="/admin"
              element={
                <AdminShell>
                  <AdminDashboard />
                </AdminShell>
              }
            />
            <Route
              path="/admin/add-work"
              element={
                <AdminShell>
                  <AddWork />
                </AdminShell>
              }
            />
            <Route
              path="/admin/all-work"
              element={
                <AdminShell>
                  <AllWork />
                </AdminShell>
              }
            />
            <Route
              path="/admin/work/:id"
              element={
                <AdminShell>
                  <AdminWorkDetails />
                </AdminShell>
              }
            />
            <Route
              path="/admin/applications"
              element={
                <AdminShell>
                  <Applications />
                </AdminShell>
              }
            />
          </Route>

          {/* Super Admin Protected Routes */}
          <Route element={<ProtectedRoute requireSuperAdmin />}>
            <Route
              path="/admin/requests"
              element={
                <AdminShell>
                  <AdminRequests />
                </AdminShell>
              }
            />
          </Route>
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppRoutes />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}
