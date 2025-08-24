import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './ApplicationList.css';
import SAMSANLogo from '../assets/SAMSAN_Logo.png';

const ApplicationList = () => {
  const [orgUserName, setOrgUserName] = useState('');
  const [orgUserEmail, setOrgUserEmail] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [notifications] = useState([
    { id: 1, message: 'Welcome to SAMSAN Dashboard', type: 'info', time: '2 min ago' },
    { id: 2, message: 'RefactoFlow updated successfully', type: 'success', time: '1 hour ago' }
  ]);
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  const applications = [
    {
      id: 'chatbot',
      name: 'Organization Chatbot',
      description: 'AI-powered conversational assistant for organizational queries, support, and intelligent automation',
      icon: '🤖',
      color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      status: 'active',
      features: ['AI-Powered', '24/7 Support', 'Smart Responses', 'Multi-Language'],
      lastUsed: '2 hours ago',
      usageCount: 142,
      category: 'AI Tools'
    },
    {
      id: 'system-engineering',
      name: 'System Engineering',
      description: 'Advanced system architecture, design patterns, analysis tools, and engineering workflows for complex projects',
      icon: '⚙️',
      color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      status: 'active',
      features: ['System Design', 'Architecture Patterns', 'Analysis Tools', 'Project Management'],
      lastUsed: '1 day ago',
      usageCount: 89,
      category: 'Engineering'
    },
    {
      id: 'refacto',
      name: 'RefactoFlow',
      description: 'Intelligent code refactoring, automated testing, quality analysis, and AI-assisted code optimization platform',
      icon: '📊',
      color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      status: 'active',
      features: ['Code Analysis', 'AI Refactoring', 'Test Generation', 'Quality Metrics'],
      lastUsed: '30 minutes ago',
      usageCount: 256,
      category: 'Development'
    },
    {
      id: 'project-management',
      name: 'Project Management',
      description: 'Comprehensive project planning, team collaboration, milestone tracking, and resource management suite',
      icon: '📋',
      color: 'linear-gradient(135deg, #fd746c 0%, #ff9068 100%)',
      status: 'beta',
      features: ['Task Tracking', 'Team Collaboration', 'Progress Monitoring', 'Resource Planning'],
      lastUsed: '3 days ago',
      usageCount: 67,
      category: 'Management'
    },
    {
      id: 'document-management',
      name: 'Document Management',
      description: 'Secure document storage, version control, collaboration tools, and intelligent document organization',
      icon: '📁',
      color: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
      status: 'coming-soon',
      features: ['Secure Storage', 'Version Control', 'Team Sharing', 'Smart Search'],
      lastUsed: 'Never',
      usageCount: 0,
      category: 'Productivity'
    },
    {
      id: 'communication-hub',
      name: 'Communication Hub',
      description: 'Integrated team communication, video conferencing, file sharing, and project collaboration platform',
      icon: '💬',
      color: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
      status: 'coming-soon',
      features: ['Team Chat', 'Video Calls', 'File Sharing', 'Project Rooms'],
      lastUsed: 'Never',
      usageCount: 0,
      category: 'Communication'
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const name = localStorage.getItem('orgUserName');
    const email = localStorage.getItem('orgUserEmail');
    if (!name || !email) {
      navigate('/organization-login');
      return;
    }
    setOrgUserName(name);
    setOrgUserEmail(email);

    const darkModePref = localStorage.getItem('darkMode') === 'true';
    setIsDarkMode(darkModePref);
    document.body.classList.toggle('dark-mode', darkModePref);
  }, [navigate]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleApplicationClick = (app) => {
    if (app.status === 'active' || app.status === 'beta') {
      if (app.id === 'chatbot') {
        navigate('/organization-chatbot');
      } else if (app.id === 'system-engineering') {
        navigate('/system-engineering');
      } else if (app.id === 'refacto') {
        navigate('/Refacto');
      } else if (app.status === 'beta') {
        alert(`${app.name} is in beta testing. Limited access available.`);
      }
    } else {
      alert(`${app.name} is coming soon!`);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/organization-login');
  };

  const toggleDarkMode = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);
    localStorage.setItem('darkMode', newDarkMode.toString());
    document.body.classList.toggle('dark-mode', newDarkMode);
  };
  
  const toggleDropdown = () => {
      setIsDropdownOpen(!isDropdownOpen);
  };

  const allowedApps = JSON.parse(localStorage.getItem("allowedApps")) || [];
  // If allowedApps is empty → show all apps
  // Otherwise → show only allowed apps
  let filteredApplications = applications.filter(app =>
    (allowedApps.length === 0 || allowedApps.includes(app.id)) &&
    (
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.category.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );


  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', { 
      hour12: true, 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  return (
    <div className="application-list">
      <div className="header">
        <div className="header-content">
          <div className="logo-section">
            <img src={SAMSANLogo} alt="SAMSAN Logo" className="samsan-logo" />
          </div>
          
          <div className="welcome-section">
            <div className="welcome-header">
              <h1 className="samsan-title">Welcome to SAMSAN</h1>
              <div className="welcome-underline"></div>
            </div>
            <p className="welcome-subtitle">Select an application to get started</p>
          </div>
          
          <div className="header-controls">
            <div className="time-display">
              <div className="current-time">{formatTime(currentTime)}</div>
              <div className="current-date">{formatDate(currentTime)}</div>
            </div>
            
            <div className="user-profile-dropdown" onClick={toggleDropdown} ref={dropdownRef}>
              <div className="user-avatar">
                <span>{orgUserName.charAt(0).toUpperCase()}</span>
              </div>
              <div className="dropdown-arrow">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M7 10L12 15L17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>

              {isDropdownOpen && (
                <div className="dropdown-menu">
                  <div className="dropdown-item user-email-display">{orgUserEmail}</div>
                  <div className="dropdown-item toggle-switch-container">
                    <span>Dark Mode</span>
                    <label className="toggle-switch">
                      <input type="checkbox" checked={isDarkMode} onChange={toggleDarkMode} />
                      <span className="slider round"></span>
                    </label>
                  </div>
                  <div className="dropdown-item notifications-section">
                    <div className="notifications-header">
                      <span>Notifications</span>
                      <span className="notification-count">{notifications.length}</span>
                    </div>
                    <div className="notifications-list">
                      {notifications.map(notification => (
                        <div key={notification.id} className={`notification-item ${notification.type}`}>
                          <div className="notification-content">
                            <p>{notification.message}</p>
                            <span className="notification-time">{notification.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="dropdown-item logout-link" onClick={handleLogout}>Logout</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      <div className="main-content">
        <div className="search-section">
          <div className="search-container">
            <input
              type="text"
              placeholder="Search applications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
            <span className="search-icon">🔍</span>
          </div>
        </div>
        
        <div className="applications-grid">
          {filteredApplications.map((app, index) => (
            <div
              key={app.id}
              className={`application-card ${app.status}`}
              onClick={() => handleApplicationClick(app)}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="card-header" style={{ background: app.color }}>
                <div className="app-icon">{app.icon}</div>
                <div className="status-badge">
                  {app.status === 'active' ? 'Available' : app.status === 'beta' ? 'Beta' : 'Coming Soon'}
                </div>
              </div>
              <div className="card-body">
                <div className="app-category">{app.category}</div>
                <h3 className="app-name">{app.name}</h3>
                <p className="app-description">{app.description}</p>
                
                <div className="app-features">
                  {app.features.map((feature, idx) => (
                    <span key={idx} className="feature-tag">{feature}</span>
                  ))}
                </div>
                
                <div className="app-stats">
                  <div className="stat-item">
                    <span className="stat-label">Last Used:</span>
                    <span className="stat-value">{app.lastUsed}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Usage:</span>
                    <span className="stat-value">{app.usageCount} times</span>
                  </div>
                </div>
                
                <div className="card-actions">
                  {app.status === 'active' || app.status === 'beta' ? (
                    <button className="launch-btn" style={{ background: app.color }}>
                      {app.status === 'beta' ? 'Try Beta' : 'Launch App'}
                    </button>
                  ) : (
                    <button className="coming-soon-btn" disabled>Coming Soon</button>
                  )}
                </div>
              </div>
              <div className="card-overlay" style={{ background: app.color }}>
                <span className="overlay-text">
                  {app.status === 'active' ? 'Click to Launch' : app.status === 'beta' ? 'Try Beta Version' : 'Coming Soon'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      <div className="dashboard-footer">
        <p>&copy; 2024 SAMSAN. All rights reserved.</p>
      </div>
    </div>
  );
};

export default ApplicationList;