import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import Login from './pages/Login';
import OrganizationLogin from './pages/OrganizationLogin';
import ApplicationList from './pages/ApplicationList';
import OrganizationChatbot from './pages/OrganizationChatbot';
import Chatbot from './pages/Chatbot';
import DocumentList from './pages/DocumentList';
import SystemEng from './pages/SystemEng';
import Refacto from './pages/Refacto';
import AdminLogin from './pages/AdminLogin';
// import AdminSignup from './pages/AdminSignup';
import AdminDashboard from './pages/AdminDashboard';
import Landing from './pages/Landing';

// Protected Route Component for Organization Users
const ProtectedOrgRoute = ({ children }) => {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  const userType = localStorage.getItem('userType');
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (userType !== 'organization') {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

// Protected Route Component for Regular Users
const ProtectedUserRoute = ({ children }) => {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  const userType = localStorage.getItem('userType');
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (userType !== 'user') {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

// Protected Route Component for Admin Users
const ProtectedAdminRoute = ({ children }) => {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  const userType = localStorage.getItem('userType');
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (userType !== 'admin') {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/organization-login" element={<OrganizationLogin />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          {/* <Route path="/admin-signup" element={<AdminSignup />} /> */}
          <Route 
            path="/app" 
            element={
              <ProtectedOrgRoute>
                <ApplicationList />
              </ProtectedOrgRoute>
            } 
          />
          <Route
            path="/organization-chatbot"
            element={
              <ProtectedOrgRoute>
                <OrganizationChatbot />
              </ProtectedOrgRoute>
            }
          />
          <Route
            path="/chatbot"
            element={
              <ProtectedUserRoute>
                <Chatbot />
              </ProtectedUserRoute>
            }
          />
          <Route
            path="/documentlist"
            element={
              <ProtectedUserRoute>
                <DocumentList />
              </ProtectedUserRoute>
            }
          />
          <Route
            path="/organization-documentlist"
            element={
              <ProtectedOrgRoute>
                <DocumentList />
              </ProtectedOrgRoute>
            }
          />
          <Route
            path="/system-engineering"
            element={
              <ProtectedOrgRoute>
                <SystemEng />
              </ProtectedOrgRoute>
            }
          />
          <Route
            path="/Refacto"
            element={
              <ProtectedOrgRoute>
                <Refacto />
              </ProtectedOrgRoute>
            }
          />
          <Route
            path="/admin-dashboard"
            element={
              <ProtectedAdminRoute>
                <AdminDashboard />
              </ProtectedAdminRoute>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App; 