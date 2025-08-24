import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import backgroundImage from '../assets/background_1.png';
import './History.css';

const History = () => {
  const [history, setHistory] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const uuid = localStorage.getItem('userUuid');
    if (!uuid) {
      navigate('/');
      return;
    }
    fetchHistory(uuid);
  }, [navigate]);

  const fetchHistory = async (uuid) => {
    try {
      const response = await axios.get(`http://localhost:5000/qa_history/grouped/${uuid}`);
      setHistory(response.data.history || {});
    } catch (err) {
      setError('Failed to fetch history');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteByDate = async () => {
    if (!selectedDate) return;

    const uuid = localStorage.getItem('userUuid');
    if (!uuid) return;

    try {
      await axios.post('http://localhost:5000/qa_history/clear_by_date', {
        uuid: uuid,
        date: selectedDate
      });
      
      // Refresh history
      fetchHistory(uuid);
      setShowDeleteConfirm(false);
      setSelectedDate('');
    } catch (err) {
      setError('Failed to delete history');
    }
  };

  const handleBack = () => {
    navigate('/chatbot');
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeStr) => {
    const date = new Date(timeStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div className="history-container" style={{ backgroundImage: `url(${backgroundImage})` }}>
        <div className="loading">Loading history...</div>
      </div>
    );
  }

  const documents = Object.keys(history);
  const hasHistory = documents.length > 0;

  return (
    <div className="history-container" style={{ backgroundImage: `url(${backgroundImage})` }}>
      <div className="history-header">
        <div className="header-content">
          <button onClick={handleBack} className="back-button">
            ← Back to Dashboard
          </button>
          <h1>Chat History</h1>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {!hasHistory ? (
        <div className="empty-history">
          <div className="empty-history-icon">📚</div>
          <h3>No chat history yet</h3>
          <p>Start chatting with your documents to see your conversation history here</p>
        </div>
      ) : (
        <div className="history-content">
          <div className="history-controls">
            <div className="date-selector">
              <label htmlFor="date-select">Delete history by date:</label>
              <input
                type="date"
                id="date-select"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="date-input"
              />
              {selectedDate && (
                <button 
                  onClick={() => setShowDeleteConfirm(true)}
                  className="delete-date-button"
                >
                  Delete
                </button>
              )}
            </div>
          </div>

          {documents.map((filename) => (
            <div key={filename} className="document-history">
              <h2 className="document-title">{filename}</h2>
              {Object.entries(history[filename]).map(([date, conversations]) => (
                <div key={date} className="date-section">
                  <h3 className="date-header">{formatDate(date)}</h3>
                  <div className="conversations">
                    {conversations.map((conv, index) => (
                      <div key={index} className="conversation-item">
                        <div className="question-section">
                          <div className="question-label">Question:</div>
                          <div className="question-text">{conv.question}</div>
                          <div className="conversation-time">{formatTime(conv.timestamp)}</div>
                        </div>
                        <div className="answer-section">
                          <div className="answer-label">Answer:</div>
                          <div className="answer-text">{conv.answer}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Confirm Deletion</h3>
            <p>Are you sure you want to delete all chat history for {formatDate(selectedDate)}?</p>
            <p>This action cannot be undone.</p>
            <div className="modal-actions">
              <button 
                onClick={() => setShowDeleteConfirm(false)}
                className="cancel-button"
              >
                Cancel
              </button>
              <button 
                onClick={handleDeleteByDate}
                className="confirm-delete-button"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default History; 