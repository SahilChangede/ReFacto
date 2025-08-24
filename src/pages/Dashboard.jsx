import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import backgroundImage from '../assets/background_1.png';
import './Dashboard.css';

const Dashboard = () => {
  const [userName, setUserName] = useState('');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const uuid = localStorage.getItem('userUuid');
    const name = localStorage.getItem('userName');
    
    if (!uuid) {
      navigate('/');
      return;
    }
    
    setUserName(name);
    fetchDocuments(uuid);
  }, [navigate]);

  const fetchDocuments = async (uuid) => {
    try {
      const response = await axios.get(`http://localhost:5000/documents/${uuid}`);
      setDocuments(response.data.documents || []);
    } catch (err) {
      setError('Failed to fetch documents');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('userUuid');
    localStorage.removeItem('userName');
    navigate('/');
  };

  const handleUpload = () => {
    navigate('/upload');
  };

  const handleHistory = () => {
    navigate('/history');
  };

  const handleDeleteDocument = async (filename) => {
    const uuid = localStorage.getItem('userUuid');
    if (!uuid) return;

    try {
      await axios.post('http://localhost:5000/deletefile', {
        uuid: uuid,
        filename: filename
      });
      
      // Refresh documents list
      fetchDocuments(uuid);
    } catch (err) {
      setError('Failed to delete document');
    }
  };

  if (loading) {
    return (
      <div className="dashboard-container" style={{ backgroundImage: `url(${backgroundImage})` }}>
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="dashboard-container" style={{ backgroundImage: `url(${backgroundImage})` }}>
      <header className="dashboard-header">
        <div className="header-content">
          <h1>Welcome, {userName}!</h1>
          <button onClick={handleLogout} className="logout-button">
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-actions">
          <button onClick={handleUpload} className="action-button primary">
            Upload Document
          </button>
          <button onClick={handleHistory} className="action-button secondary">
            View History
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="documents-section">
          <h2>Your Documents</h2>
          {documents.length === 0 ? (
            <div className="empty-state">
              <p>No documents uploaded yet.</p>
              <p>Upload your first document to get started!</p>
            </div>
          ) : (
            <div className="documents-grid">
              {documents.map((doc, index) => (
                <div key={index} className="document-card">
                  <div className="document-info">
                    <h3>{doc.filename}</h3>
                    <p>Uploaded: {new Date(doc.upload_time).toLocaleDateString()}</p>
                  </div>
                  <div className="document-actions">
                    <button 
                      onClick={() => navigate(`/chat/${doc.filename}`)}
                      className="chat-button"
                    >
                      Chat
                    </button>
                    <button 
                      onClick={() => handleDeleteDocument(doc.filename)}
                      className="delete-button"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard; 