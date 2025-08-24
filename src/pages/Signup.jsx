import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import logo from '../assets/SAM-SANVAD2.gif';
import backgroundImage from '../assets/background_1.png';
import './Auth.css';

const Signup = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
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

    try {
      const response = await axios.post('http://localhost:5000/signup', formData);
      
      if (response.data.message) {
        setSuccess('Account created successfully! Redirecting to login...');
        setTimeout(() => {
          navigate('/');
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Signup failed. Please try again.');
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
            <div className="center-brand-text">
              <h1>SamSanvad AI</h1>
            </div>
          </div>
        </div>

        {/* Gap - 5% */}
        <div className="auth-gap"></div>

        {/* Signup Form Section - 75% */}
        <div className="auth-form-section">
          <div className="auth-form-container">
          <form className="auth-form" onSubmit={handleSubmit}>
            <h2>Create Account</h2>
            
            {error && <div className="error-message">{error}</div>}
            {success && <div className="success-message">{success}</div>}
            
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                type="text"
                id="name"
                name="name"
                className="form-input"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
            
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
                placeholder="Create a password"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>
            
            <button type="submit" className="auth-button" disabled={loading}>
              {loading && <span className="loading"></span>}
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
            
            <div className="auth-switch">
              <p>Already have an account?</p>
              <Link to="/">Sign In</Link>
            </div>
          </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup; 