import React from 'react';
import { Link } from 'react-router-dom';
import './Landing.css';

const Landing = () => {
  return (
    <div className="landing-container">
      <div className="landing-background">
        <div className="landing-overlay"></div>
      </div>
      
      <div className="landing-content">
        <div className="landing-header">
          {/* <div className="landing-logo">
            <img src="/logo192.png" alt="Logo" />
          </div> */}
          <h1>SAM-SANVAD</h1>
          <p>Advanced System Engineering & Document Management Platform</p>
        </div>

        <div className="landing-options">
          <div className="option-card admin-card">
            <div className="option-icon">👨‍💼</div>
            <h3>Administrator</h3>
            <p>Manage users, organizations, and system settings</p>
            <div className="option-actions">
              <Link to="/admin-login" className="option-btn primary">Admin Login</Link>
              {/* <Link to="/admin-signup" className="option-btn secondary">Admin Signup</Link> */}
            </div>
          </div>

          <div className="option-card org-card">
            <div className="option-icon">🏢</div>
            <h3>Organization User</h3>
            <p>Access organization-specific tools and documents</p>
            <div className="option-actions">
              <Link to="/organization-login" className="option-btn primary">Organization Login</Link>
            </div>
          </div>

          <div className="option-card user-card">
            <div className="option-icon">👤</div>
            <h3>Regular User</h3>
            <p>Access chatbot and document management tools</p>
            <div className="option-actions">
              <Link to="/login" className="option-btn primary">User Login</Link>
            </div>
          </div>
        </div>

        <div className="landing-features">
          <h2>Platform Features</h2>
          <div className="features-grid">
            <div className="feature-item">
              <div className="feature-icon">🤖</div>
              <h4>AI Chatbot</h4>
              <p>Intelligent document analysis and Q&A</p>
            </div>
            <div className="feature-item">
              <div className="feature-icon">📊</div>
              <h4>System Engineering</h4>
              <p>Advanced system design and analysis tools</p>
            </div>
            <div className="feature-item">
              <div className="feature-icon">📁</div>
              <h4>Document Management</h4>
              <p>Organized file storage and retrieval</p>
            </div>
            <div className="feature-item">
              <div className="feature-icon">🔒</div>
              <h4>Secure Access</h4>
              <p>Role-based permissions and security</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
