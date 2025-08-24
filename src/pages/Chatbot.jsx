import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import logo from '../assets/SAMSAN_Logo.png';
import backgroundImage from '../assets/background_2.png';
import './Chatbot.css';

const Chatbot = () => {
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userInitial, setUserInitial] = useState('');
  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showSelectFileModal, setShowSelectFileModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [chatHistory, setChatHistory] = useState({});
  const [selectedHistoryDate, setSelectedHistoryDate] = useState(null);
  const [selectedHistoryFile, setSelectedHistoryFile] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showDocumentPopup, setShowDocumentPopup] = useState(false);
  const [expandedFiles, setExpandedFiles] = useState({});
  
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const uuid = localStorage.getItem('userUuid');
    const name = localStorage.getItem('userName');
    const email = localStorage.getItem('userEmail');
    
    if (!uuid) {
      navigate('/');
      return;
    }
    
    setUserName(name);
    setUserEmail(email || 'user@example.com');
    setUserInitial(name ? name.charAt(0).toUpperCase() : 'U');
    fetchDocuments(uuid);
    fetchChatHistory(uuid);
  }, [navigate]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchDocuments = async (uuid) => {
    try {
      const response = await axios.get(`http://localhost:5000/documents/${uuid}`);
      setDocuments(response.data.documents || []);
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    }
  };

  const fetchChatHistory = async (uuid) => {
    try {
      const response = await axios.get(`http://localhost:5000/qa_history/grouped/${uuid}`);
      setChatHistory(response.data.history || {});
    } catch (err) {
      console.error('Failed to fetch chat history:', err);
    }
  };

  const handleNewChat = () => {
    setShowNewChatModal(true);
  };

  const handleUploadFile = () => {
    setShowUploadModal(true);
    setShowNewChatModal(false);
  };

  const handleSelectFile = () => {
    setShowSelectFileModal(true);
    setShowNewChatModal(false);
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile) return;

    const uuid = localStorage.getItem('userUuid');
    const email = localStorage.getItem('userEmail') || 'user@example.com';
    
    setUploading(true);
    
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('email', email);
    formData.append('uuid', uuid);

    try {
      await axios.post('http://localhost:5000/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      // Navigate to document list with filename and email parameters
      const encodedFilename = encodeURIComponent(selectedFile.name);
      const encodedEmail = encodeURIComponent(email);
      navigate(`/documentlist?filename=${encodedFilename}&emailid=${encodedEmail}`);
      
      setShowUploadModal(false);
      setSelectedFile(null);
      
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
    }
  };

  const handleSelectDocumentFromModal = (document) => {
    const email = localStorage.getItem('userEmail') || 'user@example.com';
    const encodedFilename = encodeURIComponent(document.filename);
    const encodedEmail = encodeURIComponent(email);
    navigate(`/documentlist?filename=${encodedFilename}&emailid=${encodedEmail}`);
  };

  const handleSelectDocument = (document) => {
    setSelectedDocument(document);
    setMessages([]);
  };

  const handleDeleteDocument = async (filename) => {
    const uuid = localStorage.getItem('userUuid');
    
    try {
      await axios.post('http://localhost:5000/deletefile', {
        uuid,
        filename
      });
      
      fetchDocuments(uuid);
      if (selectedDocument?.filename === filename) {
        setSelectedDocument(null);
        setMessages([]);
      }
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  };

  const handleDeleteHistory = async (date) => {
    const uuid = localStorage.getItem('userUuid');
    
    try {
      await axios.post('http://localhost:5000/qa_history/clear_by_date', {
        uuid,
        date
      });
      
      fetchChatHistory(uuid);
      setSelectedHistoryDate(null);
      setSelectedHistoryFile(null);
    } catch (err) {
      console.error('Failed to delete history:', err);
    }
  };

  const handleHistoryDateClick = (filename, date, conversations, event) => {
    // Prevent default scroll behavior
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    // Check if this exact history is already selected
    const isCurrentlySelected = selectedHistoryFile === filename && selectedHistoryDate === date;
    
    if (isCurrentlySelected) {
      // If already selected, hide the history (toggle off)
      console.log('Hiding history - toggling off');
      setSelectedHistoryFile(null);
      setSelectedHistoryDate(null);
      setMessages([]);
      setSelectedDocument(null);
    } else {
      // If not selected, show the history (toggle on)
      console.log('Showing history - toggling on');
      setSelectedHistoryFile(filename);
      setSelectedHistoryDate(date);
      
      // Convert conversations to messages format
      const historyMessages = [];
      
      conversations.forEach(conv => {
        // Add user question
        historyMessages.push({
          content: conv.question,
          type: 'user',
          timestamp: conv.timestamp
        });
        
        // Add AI answer
        historyMessages.push({
          content: conv.answer,
          type: 'ai',
          timestamp: conv.timestamp
        });
      });
      
      setMessages(historyMessages);
      
      // Set the document for context
      setSelectedDocument({ filename });
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !selectedDocument) return;

    const questionText = inputMessage.trim(); // Store the question before clearing input

    const userMessage = {
      content: questionText,
      type: 'user',
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage(''); // Clear input after storing the question
    setLoading(true);

    const uuid = localStorage.getItem('userUuid');

    try {
      const response = await axios.post('http://localhost:5000/ask', {
        uuid,
        filename: selectedDocument.filename,
        question: questionText // Use the stored question
      });

      const aiMessage = {
        content: response.data.response,
        type: 'ai',
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, aiMessage]);
      fetchChatHistory(uuid);
    } catch (err) {
      console.error('Error sending message:', err);
      const errorMessage = {
        content: 'Sorry, I encountered an error. Please try again.',
        type: 'ai',
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new (window.webkitSpeechRecognition || window.SpeechRecognition)();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInputMessage(transcript);
      setIsListening(false);
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleVoiceOutput = (text) => {
    if ('speechSynthesis' in window) {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleLogout = () => {
    // Clear all authentication data
    localStorage.removeItem('userUuid');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('userType');
    navigate('/login');
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString();
  };

  const toggleFileExpansion = (filename, event) => {
    // Prevent default scroll behavior
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    console.log('Toggling file:', filename);
    console.log('Current expanded files:', expandedFiles);
    setExpandedFiles(prev => {
      const newState = {
        ...prev,
        [filename]: !prev[filename]
      };
      console.log('New expanded state:', newState);
      return newState;
    });
  };

  return (
    <div className="chatbot-dashboard" style={{ backgroundImage: `url(${backgroundImage})` }}>
      {/* Header - 8% height */}
      <header className="chatbot-dashboard-header" style={{
        backgroundColor: 'transparent',
        color: 'white',
        padding: '10px 30px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{display: 'flex', alignItems: 'center'}}>
          <img src={logo} alt="SamSanvad" style={{
            height: '180px',
            width: '280px',
            objectFit: 'contain'
          }} />
        </div>
        <div className="chatbot-user-avatar" onClick={() => setShowUserModal(true)}>
          {userInitial}
        </div>
      </header>

      {/* Horizontal gap after header */}
      <div className="header-gap"></div>

      <div className="chatbot-dashboard-content">
        {/* Left Sidebar - 25% width */}
        <aside className="chatbot-sidebar">
          <button onClick={handleNewChat} className="new-chat-btn">
            <span className="btn-icon">✨</span>
            New Chat
          </button>

          {/* Chat History Section */}
          <div className="history-section">
            <div className="history-list">
              {(() => {
                console.log('Chat History:', chatHistory);
                return Object.entries(chatHistory).map(([filename, dates]) => {
                  console.log(`Processing file: ${filename}`, dates);
                  return (
                    <div key={filename} className="history-file-card">
                      <div 
                        className="history-file-header"
                        onClick={(e) => toggleFileExpansion(filename, e)}
                      >
                        <div className="file-info">
                          <span className="file-icon">📄</span>
                          <span className="file-name">{filename}</span>
                        </div>
                        <div className="file-stats">
                        </div>
                      </div>
                      
                      {expandedFiles[filename] && (
                        <div className="history-dates">
                          {Object.entries(dates).map(([date, conversations]) => (
                            <div key={date} className="history-date-item">
                              <div 
                                className={`date-content ${selectedHistoryDate === date && selectedHistoryFile === filename ? 'active' : ''}`}
                                onClick={(e) => handleHistoryDateClick(filename, date, conversations, e)}
                              >
                                <span className="date-icon">📅</span>
                                <span className="date-text">{formatDate(date)}</span>
                                <span className="conversation-count">({conversations.length} Q&A)</span>
                              </div>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteHistory(date);
                                }}
                                className="delete-btn"
                                title="Delete History"
                              >
                                🗑️
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </aside>

        {/* Gap - 4% width */}
        <div className="content-gap"></div>

        {/* Main Chat Area - 71% width */}
        <main className="chat-main">
          {!selectedDocument ? (
            <div className="welcome-screen">
              <div className="welcome-content">
                <div className="welcome-icon">🤖</div>
                <h2>Welcome to SamSanvad, {userName}!</h2>
                <p>Start a new chat to begin your conversation</p>
              </div>
            </div>
          ) : (
            <div className="chat-interface">
              {/* Chat Header with File Name */}
              <div className="chat-header">
                <div className="chat-file-info">
                  <span className="file-icon">📄</span>
                  <span className="file-name">{selectedDocument.filename}</span>
                  {selectedHistoryDate && (
                    <span className="history-date-badge">
                      History: {formatDate(selectedHistoryDate)}
                    </span>
                  )}
                </div>
              </div>

              {/* Chat Messages */}
              <div className="chat-messages">
                {messages.length === 0 ? (
                  <div className="chat-welcome">
                    <div className="chat-welcome-icon">💬</div>
                    <h3>Start your conversation</h3>
                    <p>Ask questions about "{selectedDocument.filename}"</p>
                  </div>
                ) : (
                  messages.map((message, index) => (
                    <div key={index} className={`message ${message.type}`}>
                      <div className="message-avatar">
                        {message.type === 'user' ? userInitial : '🤖'}
                      </div>
                      <div className="message-content">
                        <div className="message-text">{message.content}</div>
                        <div className="message-meta">
                          <span className="message-time">{formatTime(message.timestamp)}</span>
                          {message.type === 'ai' && (
                            <button 
                              onClick={() => handleVoiceOutput(message.content)}
                              className={`voice-btn ${isSpeaking ? 'speaking' : ''}`}
                              title="Speak Response"
                            >
                              🔊
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                
                {loading && (
                  <div className="message ai">
                    <div className="message-avatar">🤖</div>
                    <div className="message-content">
                      <div className="robot-processing">
                        <div className="robot-animation">
                          <div className="robot-head">
                            <div className="robot-eyes">
                              <div className="eye left"></div>
                              <div className="eye right"></div>
                            </div>
                            <div className="robot-mouth"></div>
                          </div>
                          <div className="processing-dots">
                            <span></span>
                            <span></span>
                            <span></span>
                          </div>
                        </div>
                        <div className="processing-text">
                          <span className="processing-message">Processing your question...</span>
                          <span className="processing-status">🤖 AI is analyzing the document</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <div className="chat-input-area">
                <div className="input-container">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Ask a question..."
                    className="chat-input"
                    disabled={loading}
                  />
                  <div className="input-actions">
                    <button 
                      onClick={handleVoiceInput}
                      className={`voice-input-btn ${isListening ? 'listening' : ''}`}
                      disabled={loading}
                      title="Voice Input"
                    >
                      🎤
                    </button>
                    <button 
                      onClick={handleSendMessage}
                      className="send-btn"
                      disabled={!inputMessage.trim() || loading}
                      title="Send Message"
                    >
                      ➤
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* New Chat Modal */}
      {showNewChatModal && (
        <div className="chatbot-modal-overlay" onClick={() => setShowNewChatModal(false)}>
          <div className="chatbot-modal" onClick={(e) => e.stopPropagation()}>
            <div className="chatbot-modal-header">
              <h3>Start New Chat</h3>
              <button onClick={() => setShowNewChatModal(false)} className="chatbot-modal-close">✕</button>
            </div>
            <div className="chatbot-modal-body">
              <div className="chatbot-modal-options">
                <div className="chatbot-modal-option" onClick={handleUploadFile}>
                  <div className="option-icon">📤</div>
                  <div className="option-content">
                    <h4>Upload File</h4>
                    <p>Upload a new document to chat about</p>
                  </div>
                </div>
                <div className="chatbot-modal-option" onClick={handleSelectFile}>
                  <div className="option-icon">📚</div>
                  <div className="option-content">
                    <h4>Select File</h4>
                    <p>Choose from your uploaded documents</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="chatbot-modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="chatbot-modal" onClick={(e) => e.stopPropagation()}>
            <div className="chatbot-modal-header">
              <h3>Upload File</h3>
              <button onClick={() => setShowUploadModal(false)} className="chatbot-modal-close">✕</button>
            </div>
            <div className="chatbot-modal-body">
              <div className="upload-area">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept=".pdf,.txt,.docx,.c,.cpp,.h,.json,.csv,.py,.md,.html"
                  style={{ display: 'none' }}
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="file-select-btn"
                >
                  Choose File
                </button>
                {selectedFile && (
                  <div className="selected-file">
                    <span>Selected: {selectedFile.name}</span>
                  </div>
                )}
              </div>
              <div className="modal-actions">
                <button 
                  onClick={handleFileUpload}
                  className="primary-btn"
                  disabled={!selectedFile || uploading}
                >
                  {uploading ? 'Uploading...' : 'Upload & Start Chat'}
                </button>
                <button 
                  onClick={() => setShowUploadModal(false)}
                  className="secondary-btn"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Select File Modal */}
      {showSelectFileModal && (
        <div className="chatbot-modal-overlay" onClick={() => setShowSelectFileModal(false)}>
          <div className="chatbot-modal select-file-modal" onClick={(e) => e.stopPropagation()}>
            <div className="chatbot-modal-header">
              <h3>Select Document</h3>
              <button onClick={() => setShowSelectFileModal(false)} className="chatbot-modal-close">✕</button>
            </div>
            <div className="chatbot-modal-body">
              {documents.length === 0 ? (
                <div className="no-documents">
                  <div className="no-docs-icon">📄</div>
                  <h4>No Documents Available</h4>
                  <p>Upload a document first to start chatting</p>
                  <button 
                    onClick={() => {
                      setShowSelectFileModal(false);
                      setShowUploadModal(true);
                    }}
                    className="primary-btn"
                  >
                    Upload Document
                  </button>
                </div>
              ) : (
                <div className="chatbot-documents-grid">
                  {documents.map((doc, index) => (
                    <div 
                      key={index} 
                      className="chatbot-document-card"
                      onClick={() => handleSelectDocumentFromModal(doc)}
                    >
                      <div className="doc-card-icon">📄</div>
                      <div className="doc-card-info">
                        <h4>{doc.filename}</h4>
                        <p>Uploaded: {formatDate(doc.upload_time)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Document Upload Success Popup */}
      {showDocumentPopup && (
        <div className="chatbot-popup-overlay">
          <div className="chatbot-success-popup">
            <div className="popup-icon">✅</div>
            <h3>Document Uploaded Successfully!</h3>
            <p>Your document has been uploaded and indexed. You can now start chatting about it.</p>
          </div>
        </div>
      )}

      {/* User Details Modal */}
      {showUserModal && (
        <div className="chatbot-modal-overlay" onClick={() => setShowUserModal(false)}>
          <div className="chatbot-modal user-modal" onClick={(e) => e.stopPropagation()}>
            <div className="chatbot-modal-header">
              <h3>User Profile</h3>
              <button onClick={() => setShowUserModal(false)} className="chatbot-modal-close">✕</button>
            </div>
            <div className="chatbot-modal-body">
              <div className="user-details">
                <div className="chatbot-user-avatar-large">{userInitial}</div>
                <div className="user-info">
                  <h4>{userName}</h4>
                  <p>{userEmail}</p>
                </div>
              </div>
              <div className="modal-actions">
                <button onClick={handleLogout} className="logout-modal-btn">
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbot; 