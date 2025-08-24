import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import logo from '../assets/SAMSAN_Logo.png';
import backgroundImage from '../assets/background_2.png';
import './OrganizationChatbot.css';

const OrganizationChatbot = () => {
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userInitial, setUserInitial] = useState('');
  const [userDepartment, setUserDepartment] = useState('');
  const [userOrganization, setUserOrganization] = useState('');
  const [isDphead, setIsDphead] = useState(false);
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
    const email = localStorage.getItem('orgUserEmail');
    const name = localStorage.getItem('orgUserName');
    const department = localStorage.getItem('orgUserDepartment');
    const organization = localStorage.getItem('orgUserOrganization');
    const isDphead = localStorage.getItem('orgUserIsDphead') === '1';
    
    if (!email) {
      navigate('/organization-login');
      return;
    }
    
    setUserName(name);
    setUserEmail(email);
    setUserDepartment(department);
    setUserOrganization(organization);
    setIsDphead(isDphead);
    setUserInitial(name ? name.charAt(0).toUpperCase() : 'U');
  }, [navigate]);

  // Separate useEffect to fetch data after user data is set
  useEffect(() => {
    if (userEmail && userOrganization && userDepartment) {
      fetchOrganizationDocuments();
      fetchOrganizationChatHistory();
    }
  }, [userEmail, userOrganization, userDepartment]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchOrganizationDocuments = async () => {
    try {
      const response = await axios.post('http://localhost:5000/documentlist', {
        organization_name: userOrganization,
        department: userDepartment,
        type_application: 'chatbot'
      });
      setDocuments(response.data.filenames || []);
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    }
  };

  const fetchOrganizationChatHistory = async () => {
    try {
      const response = await axios.post('http://localhost:5000/get_qa_history_grouped_ask_organization_question', {
        email: userEmail,
        organization_name: userOrganization,
        department: userDepartment
      });
      setChatHistory(response.data.history || {});
    } catch (err) {
      console.error('Failed to fetch chat history:', err);
    }
  };

  const handleNewChat = () => {
    setShowNewChatModal(true);
  };

  const handleUploadFile = () => {
    if (!isDphead) {
      alert('Only department heads can upload files.');
      return;
    }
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
    
    setUploading(true);
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('type_application', 'chatbot');
    formData.append('email', userEmail);

    try {
      await axios.post('http://localhost:5000/organization/upload', formData);
      setShowUploadModal(false);
      setSelectedFile(null);
      fetchOrganizationDocuments();
      alert('File uploaded successfully!');
    } catch (err) {
      console.error('Upload failed:', err);
      alert('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleSelectDocumentFromModal = (filename) => {
    setSelectedDocument({ filename });
    setShowSelectFileModal(false);
    setMessages([]);
    setSelectedHistoryDate(null);
    setSelectedHistoryFile(null);
  };

  const handleHistoryDateClick = (filename, date, conversations, event) => {
    console.log('handleHistoryDateClick called with:', { filename, date, conversations });
    
    // Prevent default scroll behavior
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    const isCurrentlySelected = selectedHistoryFile === filename && selectedHistoryDate === date;
    console.log('isCurrentlySelected:', isCurrentlySelected);
    
    if (isCurrentlySelected) {
      console.log('Deselecting history');
      setSelectedHistoryFile(null);
      setSelectedHistoryDate(null);
      setMessages([]);
      setSelectedDocument(null);
    } else {
      console.log('Selecting history:', { filename, date });
      setSelectedHistoryFile(filename);
      setSelectedHistoryDate(date);
      
      const historyMessages = [];
      conversations.forEach(conv => {
        historyMessages.push({
          content: conv.question,
          type: 'user',
          timestamp: conv.timestamp
        });
        historyMessages.push({
          content: conv.answer,
          type: 'ai',
          timestamp: conv.timestamp
        });
      });
      
      setMessages(historyMessages);
      setSelectedDocument({ filename });
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !selectedDocument) return;

    const questionText = inputMessage.trim();
    const userMessage = {
      content: questionText,
      type: 'user',
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);

    try {
      const response = await axios.post('http://localhost:5000/askorganization', {
        email: userEmail,
        question: questionText,
        organization_name: userOrganization,
        type_application: 'chatbot',
        department: userDepartment,
        filename: selectedDocument.filename
      });

      const aiMessage = {
        content: response.data.response,
        type: 'ai',
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, aiMessage]);
      fetchOrganizationChatHistory();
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

  const handleDeleteHistory = async (date) => {
    if (window.confirm(`Are you sure you want to delete history for ${date}?`)) {
      try {
        await axios.post('http://localhost:5000/delete_get_qa_history_grouped_ask_organization_question', {
          email: userEmail,
          organization_name: userOrganization,
          department: userDepartment,
          date: date
        });
        fetchOrganizationChatHistory();
      } catch (err) {
        console.error('Failed to delete history:', err);
      }
    }
  };

  const toggleFileExpansion = (filename, event) => {
    // Prevent default scroll behavior
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    setExpandedFiles(prev => ({
      ...prev,
      [filename]: !prev[filename]
    }));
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
    localStorage.removeItem('orgUserEmail');
    localStorage.removeItem('orgUserName');
    localStorage.removeItem('orgUserDepartment');
    localStorage.removeItem('orgUserOrganization');
    localStorage.removeItem('orgUserIsDphead');
    localStorage.removeItem('orgUserId');
    navigate('/organization-login');
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString();
  };

  return (
    <div className="org-chatbot-dashboard" style={{ backgroundImage: `url(${backgroundImage})` }}>
      {/* Header */}
      <header className="org-dashboard-header" style={{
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
        <div className="org-user-avatar" onClick={() => setShowUserModal(true)}>
          {userInitial}
        </div>
      </header>

      {/* Horizontal gap after header */}
      <div className="org-header-gap"></div>

      <div className="org-dashboard-content">
        {/* Left Sidebar */}
        <aside className="org-chatbot-sidebar">
          <button onClick={handleNewChat} className="org-new-chat-btn">
            <span className="org-btn-icon">✨</span>
            New Chat
          </button>

          {/* Chat History Section */}
          <div className="org-history-section">
            <div className="org-history-list">
              {(() => {
                console.log('Chat History:', chatHistory);
                return Object.entries(chatHistory).map(([filename, dates]) => {
                  console.log(`Processing file: ${filename}`, dates);
                  return (
                    <div key={filename} className="org-history-file-card">
                      <div 
                        className="org-history-file-header"
                        onClick={(e) => toggleFileExpansion(filename, e)}
                      >
                        <div className="org-file-info">
                          <span className="org-file-icon">📄</span>
                          <span className="org-file-name">{filename}</span>
                        </div>
                        <div className="org-file-stats">
                        </div>
                      </div>
                      
                      {expandedFiles[filename] && (
                        <div className="org-history-dates">
                          {Object.entries(dates).map(([date, conversations]) => (
                            <div key={date} className="org-history-date-item">
                              <div 
                                className={`org-date-content ${selectedHistoryDate === date && selectedHistoryFile === filename ? 'active' : ''}`}
                                onClick={(e) => handleHistoryDateClick(filename, date, conversations, e)}
                              >
                                <span className="org-date-icon">📅</span>
                                <span className="org-date-text">{formatDate(date)}</span>
                                <span className="org-conversation-count">({conversations.length} Q&A)</span>
                              </div>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteHistory(date);
                                }}
                                className="org-delete-btn"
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

        {/* Gap */}
        <div className="org-content-gap"></div>

        {/* Main Chat Area */}
        <main className="org-chat-main">
          {!selectedDocument ? (
            <div className="org-welcome-screen">
              <div className="org-welcome-content">
                <div className="org-welcome-icon">🤖</div>
                <h2>Welcome to SamSanvad, {userName}!</h2>
                <p>Start a new chat to begin your conversation</p>
                <p style={{fontSize: '14px', opacity: 0.8}}>
                  Organization: {userOrganization} | Department: {userDepartment}
                  {isDphead && ' | Department Head'}
                </p>
              </div>
            </div>
          ) : (
            <div className="org-chat-interface">
              {/* Chat Header */}
              <div className="org-chat-header">
                <div className="org-chat-file-info">
                  <span className="org-file-icon">📄</span>
                  <span className="org-file-name">{selectedDocument.filename}</span>
                  {/* {selectedHistoryDate && (
                    // <span className="org-history-date-badge">
                    //   History: {formatDate(selectedHistoryDate)}
                    // </span>
                  )} */}
                  {/* Debug info */}
                  {console.log('selectedHistoryDate:', selectedHistoryDate)}
                  {console.log('selectedHistoryFile:', selectedHistoryFile)}
                </div>
              </div>

              {/* Chat Messages */}
              <div className="org-chat-messages">
                {messages.length === 0 ? (
                  <div className="org-chat-welcome">
                    <div className="org-chat-welcome-icon">💬</div>
                    <h3>Start your conversation</h3>
                    <p>Ask questions about "{selectedDocument.filename}"</p>
                  </div>
                ) : (
                  messages.map((message, index) => (
                    <div key={index} className={`org-message ${message.type}`}>
                      <div className="org-message-avatar">
                        {message.type === 'user' ? userInitial : '🤖'}
                      </div>
                      <div className="org-message-content">
                        <div className="org-message-text">{message.content}</div>
                        <div className="org-message-meta">
                          <span className="org-message-time">{formatTime(message.timestamp)}</span>
                          {message.type === 'ai' && (
                            <button 
                              onClick={() => handleVoiceOutput(message.content)}
                              className={`org-voice-btn ${isSpeaking ? 'speaking' : ''}`}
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
                  <div className="org-message ai">
                    <div className="org-message-avatar">🤖</div>
                    <div className="org-message-content">
                      <div className="org-robot-processing">
                        <div className="org-robot-animation">
                          <div className="org-robot-head">
                            <div className="org-robot-eyes">
                              <div className="org-eye left"></div>
                              <div className="org-eye right"></div>
                            </div>
                            <div className="org-robot-mouth"></div>
                          </div>
                          <div className="org-processing-dots">
                            <span></span>
                            <span></span>
                            <span></span>
                          </div>
                        </div>
                        <div className="org-processing-text">
                          <span className="org-processing-message">Processing your question...</span>
                          <span className="org-processing-status">🤖 AI is analyzing the document</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <div className="org-chat-input-area">
                <div className="org-input-container">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Ask a question..."
                    className="org-chat-input"
                    disabled={loading}
                  />
                  <div className="org-input-actions">
                    <button 
                      onClick={handleVoiceInput}
                      className={`org-voice-input-btn ${isListening ? 'listening' : ''}`}
                      disabled={loading}
                      title="Voice Input"
                    >
                      🎤
                    </button>
                    <button 
                      onClick={handleSendMessage}
                      className="org-send-btn"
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
        <div className="org-modal-overlay" onClick={() => setShowNewChatModal(false)}>
          <div className="org-modal" onClick={(e) => e.stopPropagation()}>
            <div className="org-modal-header">
              <h3>Start New Chat</h3>
              <button onClick={() => setShowNewChatModal(false)} className="org-modal-close">✕</button>
            </div>
            <div className="org-modal-body">
              <div className="org-modal-options">
                {isDphead && (
                  <div className="org-modal-option" onClick={handleUploadFile}>
                    <div className="org-option-icon">📤</div>
                    <div className="org-option-content">
                      <h4>Upload File</h4>
                      <p>Upload a new document to chat about</p>
                    </div>
                  </div>
                )}
                <div className="org-modal-option" onClick={handleSelectFile}>
                  <div className="org-option-icon">📚</div>
                  <div className="org-option-content">
                    <h4>Select File</h4>
                    <p>Choose from your organization's documents</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="org-modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="org-modal" onClick={(e) => e.stopPropagation()}>
            <div className="org-modal-header">
              <h3>Upload File</h3>
              <button onClick={() => setShowUploadModal(false)} className="org-modal-close">✕</button>
            </div>
            <div className="org-modal-body">
              <div className="org-upload-area">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept=".pdf,.txt,.docx,.c,.cpp,.h,.json,.csv,.py,.md,.html"
                  style={{ display: 'none' }}
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="org-upload-btn"
                >
                  Choose File
                </button>
                {selectedFile && (
                  <div className="org-selected-file">
                    <p>Selected: {selectedFile.name}</p>
                    <button onClick={handleFileUpload} disabled={uploading} className="org-upload-submit-btn">
                      {uploading ? 'Uploading...' : 'Upload'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Select File Modal */}
      {showSelectFileModal && (
        <div className="org-modal-overlay" onClick={() => setShowSelectFileModal(false)}>
          <div className="org-modal" onClick={(e) => e.stopPropagation()}>
            <div className="org-modal-header">
              <h3>Select Document</h3>
              <button onClick={() => setShowSelectFileModal(false)} className="org-modal-close">✕</button>
            </div>
            <div className="org-modal-body">
              <div className="org-document-list">
                {documents.length === 0 ? (
                  <p>No documents available.</p>
                ) : (
                  documents.map((filename, index) => (
                    <div 
                      key={index} 
                      className="org-document-item"
                      onClick={() => handleSelectDocumentFromModal(filename)}
                    >
                      <span className="org-document-icon">📄</span>
                      <span className="org-document-name">{filename}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Modal */}
      {showUserModal && (
        <div className="org-modal-overlay" onClick={() => setShowUserModal(false)}>
          <div className="org-modal org-user-modal" onClick={(e) => e.stopPropagation()}>
            <div className="org-modal-header">
              <h3>User Profile</h3>
              <button onClick={() => setShowUserModal(false)} className="org-modal-close">✕</button>
            </div>
            <div className="org-modal-body">
              <div className="org-user-details">
                <div className="org-user-avatar-large">{userInitial}</div>
                <div className="org-user-info">
                  <h4>{userName}</h4>
                  <p>{userEmail}</p>
                  <p style={{fontSize: '12px', color: '#888', marginTop: '5px'}}>
                    {userOrganization} • {userDepartment}
                  </p>
                  <p style={{fontSize: '12px', color: '#667eea', fontWeight: '600'}}>
                    {isDphead ? 'Department Head' : 'User'}
                  </p>
                </div>
              </div>
              <div className="org-modal-actions">
                <button onClick={handleLogout} className="org-logout-modal-btn">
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

export default OrganizationChatbot; 