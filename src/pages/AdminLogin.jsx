import React, { useState } from 'react';
import { useNavigate ,Link} from 'react-router-dom';
import axios from 'axios';
import './AdminLogin.css';

const AdminLogin = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetData, setResetData] = useState({
    email: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [resetMessage, setResetMessage] = useState('');
  
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleResetInputChange = (e) => {
    setResetData({
      ...resetData,
      [e.target.name]: e.target.value
    });
    setResetMessage('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('http://localhost:5000/admin/login', formData);
      
      if (response.data.message === 'Login successful') {
        // Store admin data in localStorage
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('userType', 'admin');
        localStorage.setItem('adminData', JSON.stringify(response.data.admin));
        localStorage.setItem('adminToken', response.data.admin.id);
        
        // Redirect to admin dashboard
        navigate('/admin-dashboard');
      }
    } catch (error) {
      if (error.response && error.response.data.error) {
        setError(error.response.data.error);
      } else {
        setError('Login failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    
    if (resetData.newPassword !== resetData.confirmPassword) {
      setResetMessage('Passwords do not match');
      return;
    }

    if (resetData.newPassword.length < 6) {
      setResetMessage('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    setResetMessage('');

    try {
      const response = await axios.post('http://localhost:5000/admin/reset-password', {
        email: resetData.email,
        new_password: resetData.newPassword
      });
      
      setResetMessage(response.data.message);
      if (response.data.message === 'Password updated successfully') {
        setTimeout(() => {
          setShowResetForm(false);
          setResetData({ email: '', newPassword: '', confirmPassword: '' });
        }, 2000);
      }
    } catch (error) {
      if (error.response && error.response.data.error) {
        setResetMessage(error.response.data.error);
      } else {
        setResetMessage('Password reset failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleResetForm = () => {
    setShowResetForm(!showResetForm);
    setResetData({ email: '', newPassword: '', confirmPassword: '' });
    setResetMessage('');
  };

  return (
    <div className="admin-login-container">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <div className="admin-logo">
            <img src="/logo192.png" alt="Admin Logo" />
          </div>
          <h1>Admin Panel</h1>
          <p>Access your administrative dashboard</p>
        </div>

        {!showResetForm ? (
          <form onSubmit={handleLogin} className="admin-login-form">
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Enter your password"
                required
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <button 
              type="submit" 
              className="login-btn"
              disabled={loading}
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>

            <div className="form-footer">
              <button 
                type="button" 
                className="forgot-password-btn"
                onClick={toggleResetForm}
              >
                Forgot Password?
              </button>
              <p className="signup-link">
                Don't have an admin account? <Link to="/admin-signup" className="signup-link-text">Sign Up</Link>
              </p>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="admin-reset-form">
            <h3>Reset Password</h3>
            
            <div className="form-group">
              <label htmlFor="reset-email">Email Address</label>
              <input
                type="email"
                id="reset-email"
                name="email"
                value={resetData.email}
                onChange={handleResetInputChange}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="new-password">New Password</label>
              <input
                type="password"
                id="new-password"
                name="newPassword"
                value={resetData.newPassword}
                onChange={handleResetInputChange}
                placeholder="Enter new password"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirm-password">Confirm Password</label>
              <input
                type="password"
                id="confirm-password"
                name="confirmPassword"
                value={resetData.confirmPassword}
                onChange={handleResetInputChange}
                placeholder="Confirm new password"
                required
              />
            </div>

            {resetMessage && (
              <div className={`message ${resetMessage.includes('successfully') ? 'success' : 'error'}`}>
                {resetMessage}
              </div>
            )}

            <div className="reset-form-buttons">
              <button 
                type="submit" 
                className="reset-btn"
                disabled={loading}
              >
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>
              <button 
                type="button" 
                className="back-to-login-btn"
                onClick={toggleResetForm}
              >
                Back to Login
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AdminLogin;
