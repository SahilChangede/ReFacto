import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import backgroundImage from '../assets/background_1.png';
import './Upload.css';

const Upload = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const allowedExtensions = ['pdf', 'txt', 'docx', 'c', 'cpp', 'h', 'json', 'csv', 'py', 'md', 'html'];

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const extension = file.name.split('.').pop().toLowerCase();
      if (allowedExtensions.includes(extension)) {
        setSelectedFile(file);
        setError('');
      } else {
        setError(`File type not supported. Allowed types: ${allowedExtensions.join(', ')}`);
        setSelectedFile(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a file to upload');
      return;
    }

    const uuid = localStorage.getItem('userUuid');
    const email = localStorage.getItem('userEmail') || 'user@example.com'; // You might want to store email during login

    if (!uuid) {
      navigate('/');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('email', email);
    formData.append('uuid', uuid);

    try {
      const response = await axios.post('http://localhost:5000/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setSuccess('File uploaded and indexed successfully!');
      setTimeout(() => {
        navigate('/chatbot');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleBack = () => {
    navigate('/chatbot');
  };

  return (
    <div className="upload-container" style={{ backgroundImage: `url(${backgroundImage})` }}>
      <div className="upload-card">
        <div className="upload-header">
          <h2>Upload Document</h2>
          <p>Upload a document to start chatting with AI</p>
        </div>

        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <div className="upload-area">
          <div className="file-input-container">
            <input
              type="file"
              id="file-input"
              onChange={handleFileSelect}
              accept={allowedExtensions.map(ext => `.${ext}`).join(',')}
              className="file-input"
            />
            <label htmlFor="file-input" className="file-input-label">
              <div className="upload-icon">📄</div>
              <span>{selectedFile ? selectedFile.name : 'Choose a file or drag it here'}</span>
            </label>
          </div>

          {selectedFile && (
            <div className="file-info">
              <p><strong>Selected file:</strong> {selectedFile.name}</p>
              <p><strong>Size:</strong> {(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
          )}
        </div>

        <div className="supported-formats">
          <h4>Supported Formats:</h4>
          <div className="format-tags">
            {allowedExtensions.map(ext => (
              <span key={ext} className="format-tag">{ext.toUpperCase()}</span>
            ))}
          </div>
        </div>

        <div className="upload-actions">
          <button onClick={handleBack} className="back-button">
            Back to Dashboard
          </button>
          <button 
            onClick={handleUpload} 
            className="upload-button"
            disabled={!selectedFile || uploading}
          >
            {uploading ? 'Uploading...' : 'Upload Document'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Upload; 