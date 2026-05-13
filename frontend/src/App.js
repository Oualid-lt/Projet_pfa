import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import Login          from './pages/login';
import Register       from './pages/register';
import Dashboard      from './pages/Dashboard';

import ClientDashboard from './pages/ClientDashboard';


// ── Protection des routes ──────────────────────────────────────
const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('access_token');
  return token ? children : <Navigate to="/login" />;
};

// ── Redirection selon le rôle après login ──────────────────────
const HomeRedirect = () => {
  const token = localStorage.getItem('access_token');
  const role  = localStorage.getItem('role');

  if (!token) return <Navigate to="/login" />;
  if (role === 'admin')   return <Navigate to="/dashboard" />;
  if (role === 'livreur') return <Navigate to="/livreur-home" />;
  return <Navigate to="/client-shop" />;
};

function App() {
  return (
    <Router>
      <Routes>

        {/* ── Page d'accueil → redirection selon rôle ── */}
        <Route path="/" element={<HomeRedirect />} />

        {/* ── Pages publiques ── */}
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />

       

        <Route path="/client-shop" element={
          <PrivateRoute><ClientDashboard /></PrivateRoute>
        } />

        <Route path="/dashboard" element={
          <PrivateRoute><Dashboard /></PrivateRoute>
        } />

        {/* ── Route inconnue → login ── */}
        <Route path="*" element={<Navigate to="/login" />} />

        
      </Routes>
    </Router>
  );
}

export default App;