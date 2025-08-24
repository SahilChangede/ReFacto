import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import './DocumentList.css';

const DocumentList = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [documentInfo, setDocumentInfo] = useState({
    filename: '',
    email: ''
  });

  useEffect(() => {
    // Get parameters from URL
    const filename = searchParams.get('filename') || '';
    const email = searchParams.get('emailid') || '';
    
    setDocumentInfo({
      filename: decodeURIComponent(filename),
      email: decodeURIComponent(email)
    });
  }, [searchParams]);

  const handleBackToChatbot = () => {
    // Check if user is organization user or regular user
    const userType = localStorage.getItem('userType');
    if (userType === 'organization') {
      navigate('/system-engineering');
    } else {
      navigate('/chatbot');
    }
  };

  return (
    <div className="document-list-container">
      <div className="document-list-header">
        <h1>Document Information</h1>
        <button onClick={handleBackToChatbot} className="back-btn">
          ← Back to Chatbot
        </button>
      </div>
      
      <div className="document-info-card">
        <div className="info-section">
          <h2>Document Details</h2>
          <div className="info-item">
            <strong>Filename:</strong> {documentInfo.filename}
          </div>
          <div className="info-item">
            <strong>User Email:</strong> {documentInfo.email}
          </div>
        </div>
        
        <div className="document-actions">
          <button className="action-btn primary">
            Start Chat with Document
          </button>
          <button className="action-btn secondary">
            View Document History
          </button>
        </div>
      </div>
    </div>
  );
};

export default DocumentList; 