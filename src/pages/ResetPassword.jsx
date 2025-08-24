import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import logo from '../assets/SAM-SANVAD2.gif';
import './Auth.css';

const ResetPassword = () => {
  const [formData, setFormData] = useState({
    email: '',
    oldPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (formData.newPassword !== formData.confirmNewPassword) {
      setError('New passwords do not match');
      setLoading(false);
      return;
    }

    if (formData.newPassword.length < 6) {
      setError('New password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post('http://localhost:5000/reset_password', {
        email: formData.email,
        old_password: formData.oldPassword,
        new_password: formData.newPassword
      });
      
      setSuccess('Password reset successfully! Please sign in with your new password.');
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      {/* Left Side - Reset Password Form */}
      <div className="auth-form-section">
        <div className="auth-form-container">
          <div className="auth-header">
            <h1>Reset Password</h1>
            <p>Update your SamSanvad account password</p>
          </div>
          
          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}
          
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                placeholder="Enter your email"
                className="form-input"
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="oldPassword">Current Password</label>
              <input
                type="password"
                id="oldPassword"
                name="oldPassword"
                value={formData.oldPassword}
                onChange={handleChange}
                required
                placeholder="Enter your current password"
                className="form-input"
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="newPassword">New Password</label>
              <input
                type="password"
                id="newPassword"
                name="newPassword"
                value={formData.newPassword}
                onChange={handleChange}
                required
                placeholder="Enter your new password"
                minLength="6"
                className="form-input"
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="confirmNewPassword">Confirm New Password</label>
              <input
                type="password"
                id="confirmNewPassword"
                name="confirmNewPassword"
                value={formData.confirmNewPassword}
                onChange={handleChange}
                required
                placeholder="Confirm your new password"
                minLength="6"
                className="form-input"
              />
            </div>
            
            <button type="submit" className="auth-button" disabled={loading}>
              {loading ? (
                <span className="loading-spinner">
                  <div className="spinner"></div>
                  Resetting password...
                </span>
              ) : (
                'Reset Password'
              )}
            </button>
          </form>
          
          <div className="auth-footer">
            <p><Link to="/" className="signup-link">Back to Sign In</Link></p>
          </div>
        </div>
      </div>

      {/* Center - GIF in Oval */}
      <div className="center-gif-section">
        <div className="oval-container">
          <img src={logo} alt="SamSanvad Logo" className="center-gif" />
        </div>
      </div>

      {/* Right Side - Empty for balance */}
      <div className="right-section"></div>
    </div>
  );
};

export default ResetPassword; 