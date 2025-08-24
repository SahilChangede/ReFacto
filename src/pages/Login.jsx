import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import logo from '../assets/SAM-SANVAD2.gif';
import backgroundImage from '../assets/background_1.png';
import './Auth.css';

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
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

    if (!isLogin && formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      if (isLogin) {
        // Login logic
        const response = await axios.post('http://localhost:5000/login', {
          email: formData.email,
          password: formData.password
        });
        
        if (response.data.uuid && response.data.name) {
          localStorage.setItem('userUuid', response.data.uuid);
          localStorage.setItem('userName', response.data.name);
          localStorage.setItem('userEmail', formData.email);
        
          // ✅ New: set allowed apps for this user (example: chatbot + refacto)
          localStorage.setItem('allowedApps', JSON.stringify(['chatbot', 'refacto']));
        
          // Existing authentication flags
          localStorage.setItem('isAuthenticated', 'true');
          localStorage.setItem('userType', 'user');
          
          navigate('/chatbot');
        }
         else {
          setError('Login failed. Invalid response from server.');
        }
      } else {
        // Signup logic
        const response = await axios.post('http://localhost:5000/signup', {
          name: formData.name,
          email: formData.email,
          password: formData.password
        });
        
        if (response.data.message === 'User registered successfully') {
          setError('Account created successfully! Please login.');
          setIsLogin(true);
          setFormData({ name: '', email: '', password: '', confirmPassword: '' });
        } else {
          setError('Signup failed. Please try again.');
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || `${isLogin ? 'Login' : 'Signup'} failed. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError('');
    setFormData({ name: '', email: '', password: '', confirmPassword: '' });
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

          </div>
        </div>

        {/* Gap - 5% */}
        <div className="auth-gap"></div>

        {/* Login/Signup Form Section - 75% */}
        <div className="auth-form-section">
          <div className="auth-form-container">
            <form className="auth-form" onSubmit={handleSubmit}>
              <h2>{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
              
              {error && <div className={`${error.includes('successfully') ? 'success-message' : 'error-message'}`}>{error}</div>}
              
              {!isLogin && (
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
                    required={!isLogin}
                  />
                </div>
              )}
              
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

              {!isLogin && (
                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirm Password</label>
                  <input
                    type="password"
                    id="confirmPassword"
                    name="confirmPassword"
                    className="form-input"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required={!isLogin}
                  />
                </div>
              )}
              
              {isLogin && (
                <div className="auth-links">
                  <Link to="/reset-password">Forgot Password?</Link>
                  <Link to="/admin-login" className="admin-link">Admin Login</Link>
                </div>
              )}
              
              <button type="submit" className="auth-button" disabled={loading}>
                {loading && <span className="loading"></span>}
                {loading ? (isLogin ? 'Signing In...' : 'Creating Account...') : (isLogin ? 'Sign In' : 'Create Account')}
              </button>
              
              <div className="auth-switch">
                <p>{isLogin ? "Don't have an account?" : "Already have an account?"}</p>
                <button type="button" onClick={toggleMode} className="auth-switch-link">
                  {isLogin ? 'Create Account' : 'Sign In'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login; 