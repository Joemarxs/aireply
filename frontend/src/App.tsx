import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Collection } from './pages/Collection';
import { ItemDetail } from './pages/ItemDetail';
import { About } from './pages/About';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { ArchiveProvider } from './context/ArchiveContext';
import { AuthProvider, useAuth } from './context/AuthContext';

/** Redirects unauthenticated users to /login, preserving intended destination. */
function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return null; // Let Dashboard handle its own loading UI

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <ArchiveProvider>
        <Router>
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/collection/:category" element={<Collection />} />
              <Route path="/item/:id" element={<ItemDetail />} />
              <Route path="/about" element={<About />} />
              <Route path="/login" element={<Login />} />
              <Route
                path="/dashboard"
                element={
                  <RequireAuth>
                    <Dashboard />
                  </RequireAuth>
                }
              />
            </Routes>
          </Layout>
        </Router>
      </ArchiveProvider>
    </AuthProvider>
  );
}
