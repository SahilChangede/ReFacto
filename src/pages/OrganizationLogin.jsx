import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import logo from '../assets/SAM-SANVAD2.gif';
import backgroundImage from '../assets/background_1.png';
import './Auth.css';

const OrganizationLogin = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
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

    try {
      // Organization Login logic
      const response = await axios.post('http://localhost:5000/organizationuser/login', {
        email: formData.email,
        password: formData.password
      });
      
      if (response.data.message === 'Login successful') {
        const user = response.data.user;
        localStorage.setItem('orgUserEmail', user.email);
        localStorage.setItem('orgUserName', user.name);
        localStorage.setItem('orgUserDepartment', user.department);
        localStorage.setItem('orgUserOrganization', user.organizationname);
        localStorage.setItem('orgUserIsDphead', user.is_dphead);
        localStorage.setItem('orgUserId', user.id);
      
        // ✅ New: set allowed apps for this organization/customer
        // Example: only "System Engineering"
        localStorage.setItem('allowedApps', JSON.stringify(['system-engineering']));
        
        // Existing authentication flags
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('userType', 'organization');
        
        navigate('/app');
      }      
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      {/* Full Background Image */}
      <div className="auth-background" style={{ backgroundImage: `url(${backgroundImage})` }}></div>

      {/* Main Container Box */}
      <div className="main-auth-box">
        {/* GIF Section - 20% */}
        <div className="gif-section">
          <div className="center-gif-container">
            <img src={logo} alt="SamSanvad" className="center-gif" />
            {/* <div className="center-brand-text">
              <h1>SamSanvad AI</h1>
            </div> */}
          </div>
        </div>

        {/* Gap - 5% */}
        <div className="auth-gap"></div>

        {/* Login Form Section - 75% */}
        <div className="auth-form-section">
          <div className="auth-form-container">
            <form className="auth-form" onSubmit={handleSubmit}>
              <h2>Welcome Back</h2>
              
              {error && <div className="error-message">{error}</div>}
              
              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  className="form-input"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  className="form-input"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>
              
              <div className="auth-links">
                <Link to="/reset-password">Forgot Password?</Link>
              </div>
              
              <button type="submit" className="auth-button" disabled={loading}>
                {loading && <span className="loading"></span>}
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrganizationLogin; 