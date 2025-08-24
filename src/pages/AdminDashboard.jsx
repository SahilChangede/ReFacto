import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalOrganizations: 0,
    activeUsers: 0,
    totalFiles: 0
  });
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showAddOrgModal, setShowAddOrgModal] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    organizationname: '',
    department: '',
    is_dphead: false,
    is_user: true
  });
  const [newOrg, setNewOrg] = useState({
    name: '',
    email: '',
    password: '',
    organization_name: ''
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  
  const navigate = useNavigate();
  const adminData = JSON.parse(localStorage.getItem('adminData') || '{}');

  useEffect(() => {
    // Check if user is authenticated as admin
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    const userType = localStorage.getItem('userType');
    
    if (!isAuthenticated || userType !== 'admin') {
      navigate('/admin-login');
      return;
    }

    loadDashboardData();
  }, [navigate]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Load users
      const usersResponse = await axios.get('http://localhost:5000/admin/users');
      setUsers(usersResponse.data.users || []);
      
      // Load organizations
      const orgsResponse = await axios.get('http://localhost:5000/admin/organizations');
      setOrganizations(orgsResponse.data.organizations || []);
      
      // Calculate stats
      const totalUsers = usersResponse.data.users?.length || 0;
      const totalOrganizations = orgsResponse.data.organizations?.length || 0;
      const activeUsers = usersResponse.data.users?.filter(u => u.is_active)?.length || 0;
      
      setStats({
        totalUsers,
        totalOrganizations,
        activeUsers,
        totalFiles: 0 // This would come from file management API
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const userData = {
        ...newUser,
        created_by_admin: adminData.id
      };
      
      await axios.post('http://localhost:5000/organizationuser/signup', userData);
      
      setShowAddUserModal(false);
      setNewUser({
        name: '',
        email: '',
        password: '',
        organizationname: '',
        department: '',
        is_dphead: false,
        is_user: true
      });
      
      loadDashboardData(); // Refresh data
    } catch (error) {
      console.error('Error adding user:', error);
      alert('Failed to add user. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddOrganization = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await axios.post('http://localhost:5000/admin/signup', newOrg);
      
      setShowAddOrgModal(false);
      setNewOrg({
        name: '',
        email: '',
        password: '',
        organization_name: ''
      });
      
      loadDashboardData(); // Refresh data
    } catch (error) {
      console.error('Error adding organization:', error);
      alert('Failed to add organization. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('userType');
    localStorage.removeItem('adminData');
    localStorage.removeItem('adminToken');
    navigate('/admin-login');
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.organizationname?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (filterType === 'all') return matchesSearch;
    if (filterType === 'dphead') return matchesSearch && user.is_dphead;
    if (filterType === 'users') return matchesSearch && user.is_user;
    
    return matchesSearch;
  });

  const filteredOrganizations = organizations.filter(org => {
    return org.organization_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           org.email?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const renderOverview = () => (
    <div className="overview-section">
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon users-icon">👥</div>
          <div className="stat-content">
            <h3>{stats.totalUsers}</h3>
            <p>Total Users</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon orgs-icon">🏢</div>
          <div className="stat-content">
            <h3>{stats.totalOrganizations}</h3>
            <p>Organizations</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon active-icon">✅</div>
          <div className="stat-content">
            <h3>{stats.activeUsers}</h3>
            <p>Active Users</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon files-icon">📁</div>
          <div className="stat-content">
            <h3>{stats.totalFiles}</h3>
            <p>Total Files</p>
          </div>
        </div>
      </div>
      
      <div className="recent-activity">
        <h3>Recent Activity</h3>
        <div className="activity-list">
          <div className="activity-item">
            <span className="activity-time">2 hours ago</span>
            <span className="activity-text">New user registered: john.doe@company.com</span>
          </div>
          <div className="activity-item">
            <span className="activity-time">4 hours ago</span>
            <span className="activity-text">Organization "TechCorp" added to system</span>
          </div>
          <div className="activity-item">
            <span className="activity-time">1 day ago</span>
            <span className="activity-text">System maintenance completed</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderUsers = () => (
    <div className="users-section">
      <div className="section-header">
        <h3>User Management</h3>
        <button 
          className="add-btn"
          onClick={() => setShowAddUserModal(true)}
        >
          + Add User
        </button>
      </div>
      
      <div className="filters">
        <input
          type="text"
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        <select 
          value={filterType} 
          onChange={(e) => setFilterType(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Users</option>
          <option value="dphead">Department Heads</option>
          <option value="users">Regular Users</option>
        </select>
      </div>
      
      <div className="table-container">
        <table className="users-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Organization</th>
              <th>Department</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user, index) => (
              <tr key={user.id || index}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.organizationname}</td>
                <td>{user.department}</td>
                <td>
                  <span className={`role-badge ${user.is_dphead ? 'dphead' : 'user'}`}>
                    {user.is_dphead ? 'Department Head' : 'User'}
                  </span>
                </td>
                <td>
                  <span className="status-badge active">Active</span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button className="edit-btn">Edit</button>
                    <button className="delete-btn">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderOrganizations = () => (
    <div className="organizations-section">
      <div className="section-header">
        <h3>Organization Management</h3>
        <button 
          className="add-btn"
          onClick={() => setShowAddOrgModal(true)}
        >
          + Add Organization
        </button>
      </div>
      
      <div className="filters">
        <input
          type="text"
          placeholder="Search organizations..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </div>
      
      <div className="table-container">
        <table className="organizations-table">
          <thead>
            <tr>
              <th>Organization Name</th>
              <th>Admin Name</th>
              <th>Admin Email</th>
              <th>Created Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrganizations.map((org, index) => (
              <tr key={org.id || index}>
                <td>{org.organization_name}</td>
                <td>{org.name}</td>
                <td>{org.email}</td>
                <td>{new Date().toLocaleDateString()}</td>
                <td>
                  <div className="action-buttons">
                    <button className="edit-btn">Edit</button>
                    <button className="delete-btn">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <div className="header-left">
          <h1>Admin Dashboard</h1>
          <p>Welcome back, {adminData.name}</p>
        </div>
        <div className="header-right">
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <nav className="admin-nav">
        <button 
          className={`nav-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={`nav-tab ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Users
        </button>
        <button 
          className={`nav-tab ${activeTab === 'organizations' ? 'active' : ''}`}
          onClick={() => setActiveTab('organizations')}
        >
          Organizations
        </button>
        <button 
          className={`nav-tab ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          Settings
        </button>
      </nav>

      <main className="admin-main">
        {loading && <div className="loading">Loading...</div>}
        
        {!loading && (
          <>
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'users' && renderUsers()}
            {activeTab === 'organizations' && renderOrganizations()}
            {activeTab === 'settings' && (
              <div className="settings-section">
                <h3>System Settings</h3>
                <p>Settings configuration will be available here.</p>
              </div>
            )}
          </>
        )}
      </main>

      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Add New User</h3>
              <button 
                className="close-btn"
                onClick={() => setShowAddUserModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAddUser} className="modal-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Name</label>
                  <input
                    type="text"
                    value={newUser.name}
                    onChange={(e) => setNewUser({...newUser, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                    required
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Password</label>
                  <input
                    type="password"
                    value={newUser.password}
                    onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Organization</label>
                  <input
                    type="text"
                    value={newUser.organizationname}
                    onChange={(e) => setNewUser({...newUser, organizationname: e.target.value})}
                    required
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Department</label>
                  <input
                    type="text"
                    value={newUser.department}
                    onChange={(e) => setNewUser({...newUser, department: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Role</label>
                  <select
                    value={newUser.is_dphead ? 'dphead' : 'user'}
                    onChange={(e) => setNewUser({
                      ...newUser, 
                      is_dphead: e.target.value === 'dphead',
                      is_user: e.target.value === 'user'
                    })}
                  >
                    <option value="user">Regular User</option>
                    <option value="dphead">Department Head</option>
                  </select>
                </div>
              </div>
              
              <div className="modal-actions">
                <button type="button" onClick={() => setShowAddUserModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="submit-btn">
                  Add User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Organization Modal */}
      {showAddOrgModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Add New Organization</h3>
              <button 
                className="close-btn"
                onClick={() => setShowAddOrgModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAddOrganization} className="modal-form">
              <div className="form-group">
                <label>Organization Name</label>
                <input
                  type="text"
                  value={newOrg.organization_name}
                  onChange={(e) => setNewOrg({...newOrg, organization_name: e.target.value})}
                  required
                />
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Admin Name</label>
                  <input
                    type="text"
                    value={newOrg.name}
                    onChange={(e) => setNewOrg({...newOrg, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Admin Email</label>
                  <input
                    type="email"
                    value={newOrg.email}
                    onChange={(e) => setNewOrg({...newOrg, email: e.target.value})}
                    required
                  />
                </div>
              </div>
              
              <div className="form-group">
                <label>Admin Password</label>
                <input
                  type="password"
                  value={newOrg.password}
                  onChange={(e) => setNewOrg({...newOrg, password: e.target.value})}
                  required
                />
              </div>
              
              <div className="modal-actions">
                <button type="button" onClick={() => setShowAddOrgModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="submit-btn">
                  Add Organization
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
