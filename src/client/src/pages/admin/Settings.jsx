import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { ArrowLeft, Plus, X, Play, BookOpen, FileVideo, CheckCircle } from 'lucide-react';
import axios from 'axios';
import { API_URL } from '../../config/api';
import '../../styles/ParentDashboard.css';

const BASE_URL = API_URL;

export default function Settings() {
  // State for tabs
  const [activeTab, setActiveTab] = useState('levels');
  
  // Levels state
  const [levels, setLevels] = useState([]);
  const [showLevelForm, setShowLevelForm] = useState(false);
  const [levelForm, setLevelForm] = useState({ name: '', description: '', difficulty: 'easy', level_order: 0 });
  
  // Sessions state
  const [sessions, setSessions] = useState([]);
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [sessionForm, setSessionForm] = useState({ name: '', description: '', levelid: '', video_link: '', session_order: 0 });
  const [selectedLevelForSession, setSelectedLevelForSession] = useState('');
  
  // Questions state
  const [questions, setQuestions] = useState([]);
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [questionForm, setQuestionForm] = useState({
    questiontext: '',
    options: ['', '', '', ''],
    correctindex: 0,
    explanation: '',
    sessionid: ''
  });
  const [selectedSessionForQuestion, setSelectedSessionForQuestion] = useState('');
  
  // Videos state
  const [videos, setVideos] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [showVideoSelector, setShowVideoSelector] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchLevels();
    fetchSessions();
  }, []);

  useEffect(() => {
    if (levels.length > 0) {
      fetchSessions();
    }
  }, [levels.length]);

  useEffect(() => {
    if (selectedSessionForQuestion) {
      fetchQuestions();
    }
  }, [selectedSessionForQuestion]);

  // Fetch Levels
  const fetchLevels = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/levels`);
      setLevels(response.data || []);
    } catch (error) {
      console.error('Error fetching levels:', error);
      setError('Failed to load levels');
    }
  };

  // Fetch Sessions
  const fetchSessions = async () => {
    try {
      // Fetch sessions for all levels and combine
      const allSessions = [];
      for (const level of levels) {
        try {
          const response = await axios.get(`${BASE_URL}/sessions/${level.levelid}`);
          const sessions = response.data || [];
          allSessions.push(...sessions);
        } catch (err) {
          console.warn(`Error fetching sessions for level ${level.levelid}:`, err);
        }
      }
      setSessions(allSessions);
    } catch (error) {
      console.error('Error fetching sessions:', error);
      setError('Failed to load sessions');
    }
  };

  // Fetch Questions
  const fetchQuestions = async () => {
    try {
      if (selectedSessionForQuestion) {
        const response = await axios.get(`${BASE_URL}/questions/session/${selectedSessionForQuestion}`);
        const data = response.data?.data || response.data || [];
        setQuestions(Array.isArray(data) ? data : []);
      } else {
        setQuestions([]);
      }
    } catch (error) {
      console.error('Error fetching questions:', error);
      setError('Failed to load questions');
    }
  };

  // Fetch Videos from Azure Blob Storage
  const fetchVideos = async () => {
    setLoadingVideos(true);
    setError('');
    setSuccess('');
    try {
      const response = await axios.get(`${BASE_URL}/media/videos`);
      const data = response.data?.data || response.data || [];
      setVideos(Array.isArray(data) ? data : []);
      if (data.length === 0) {
        setError(response.data?.message || 'No videos found in Azure Blob Storage. Make sure Azure is configured and videos are uploaded.');
      } else {
        setShowVideoSelector(true);
      }
    } catch (error) {
      console.error('Error fetching videos:', error);
      setError(error.response?.data?.message || 'Failed to load videos from Azure Blob Storage. Make sure Azure is configured.');
    } finally {
      setLoadingVideos(false);
    }
  };

  // Create Level
  const handleCreateLevel = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const response = await axios.post(`${BASE_URL}/levels`, levelForm);
      if (response.data.success) {
        setSuccess('Level created successfully!');
        setLevelForm({ name: '', description: '', difficulty: 'easy', level_order: 0 });
        setShowLevelForm(false);
        fetchLevels();
      }
    } catch (error) {
      console.error('Error creating level:', error);
      setError(error.response?.data?.error || 'Failed to create level');
    } finally {
      setLoading(false);
    }
  };

  // Create Session
  const handleCreateSession = async (e) => {
    e.preventDefault();
    if (!selectedLevelForSession) {
      setError('Please select a level first');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      // Prepare data with correct types for backend
      // Extract numeric part from levelid if it's in "level_123" format
      let levelidToSend = selectedLevelForSession;
      if (typeof selectedLevelForSession === 'string' && selectedLevelForSession.startsWith('level_')) {
        // Extract the numeric part: "level_1234567890" -> "1234567890"
        const numericPart = selectedLevelForSession.replace('level_', '');
        levelidToSend = numericPart;
      }
      
      // Ensure session_order is an integer (nullable, can be null)
      const sessionOrderValue = sessionForm.session_order !== undefined && sessionForm.session_order !== null
        ? parseInt(sessionForm.session_order) || null
        : null;
      
      // Prepare clean data object
      const sessionData = {
        levelid: levelidToSend, // String that backend will convert to integer
        name: sessionForm.name.trim(), // String, max 50 chars
        video_link: sessionForm.video_link.trim(), // String, required
        session_order: sessionOrderValue, // Integer or null
        // difficulty and videoid are optional/nullable - don't send if not provided
        ...(sessionForm.difficulty && { difficulty: sessionForm.difficulty }),
        ...(sessionForm.videoid && { videoid: parseInt(sessionForm.videoid) || null })
      };
      
      console.log('Sending session data:', sessionData);
      
      const response = await axios.post(`${BASE_URL}/sessions`, sessionData);
      if (response.data.success) {
        setSuccess('Session created successfully!');
        setSessionForm({ name: '', description: '', levelid: '', video_link: '', session_order: 0 });
        setShowSessionForm(false);
        fetchSessions();
      }
    } catch (error) {
      console.error('Error creating session:', error);
      setError(error.response?.data?.error || 'Failed to create session');
    } finally {
      setLoading(false);
    }
  };

  // Create Question
  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    if (!selectedSessionForQuestion) {
      setError('Please select a session first');
      return;
    }
    
    if (questionForm.options.filter(opt => opt.trim()).length < 2) {
      setError('Please provide at least 2 options');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const filteredOptions = questionForm.options.filter(opt => opt.trim());
      
      // Extract numeric part from sessionId if it's in "session_123" format
      let sessionIdToSend = selectedSessionForQuestion;
      if (typeof selectedSessionForQuestion === 'string' && selectedSessionForQuestion.startsWith('session_')) {
        // Extract the numeric part: "session_1234567890" -> "1234567890"
        const numericPart = selectedSessionForQuestion.replace('session_', '');
        sessionIdToSend = numericPart;
      }
      
      // Ensure correctIndex is an integer
      const correctIndexValue = parseInt(questionForm.correctindex) || 0;
      
      const questionData = {
        questionText: questionForm.questiontext.trim(),
        options: filteredOptions,
        correctIndex: correctIndexValue,
        sessionId: sessionIdToSend, // Backend will convert to integer
        ...(questionForm.explanation && { explanations: questionForm.explanation.trim() })
      };
      
      console.log('Sending question data:', questionData);
      
      const response = await axios.post(`${BASE_URL}/questions`, questionData);
      
      if (response.data.success) {
        setSuccess('Question created successfully!');
        setQuestionForm({
          questiontext: '',
          options: ['', '', '', ''],
          correctindex: 0,
          explanation: '',
          sessionid: ''
        });
        setShowQuestionForm(false);
        fetchQuestions();
      }
    } catch (error) {
      console.error('Error creating question:', error);
      setError(error.response?.data?.error || 'Failed to create question');
    } finally {
      setLoading(false);
    }
  };

  // Select Video from Azure
  const handleSelectVideo = (video) => {
    setSessionForm({ ...sessionForm, video_link: video.url || video.blob_name });
    setShowVideoSelector(false);
    setSuccess(`Video selected: ${video.name}`);
  };

  return (
    <div className="parent-dashboard">
      <Navbar variant="app" />
      <div className="dashboard-container">
        <div className="dashboard-header">
          <div>
            <Link to="/admin" className="back-link">
              <ArrowLeft size={20} /> Back to Admin Dashboard
            </Link>
            <h1 className="dashboard-title">Admin Settings - Content Management</h1>
            <p className="dashboard-subtitle">Create and manage levels, sessions, questions, and videos</p>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '2px solid #e5e7eb' }}>
          <button
            onClick={() => setActiveTab('levels')}
            style={{
              padding: '12px 24px',
              border: 'none',
              background: activeTab === 'levels' ? '#7c3aed' : 'transparent',
              color: activeTab === 'levels' ? 'white' : '#6b7280',
              cursor: 'pointer',
              borderBottom: activeTab === 'levels' ? '2px solid #7c3aed' : '2px solid transparent',
              marginBottom: '-2px'
            }}
          >
            <BookOpen size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            Levels
          </button>
          <button
            onClick={() => setActiveTab('sessions')}
            style={{
              padding: '12px 24px',
              border: 'none',
              background: activeTab === 'sessions' ? '#7c3aed' : 'transparent',
              color: activeTab === 'sessions' ? 'white' : '#6b7280',
              cursor: 'pointer',
              borderBottom: activeTab === 'sessions' ? '2px solid #7c3aed' : '2px solid transparent',
              marginBottom: '-2px'
            }}
          >
            <Play size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            Sessions
          </button>
          <button
            onClick={() => setActiveTab('questions')}
            style={{
              padding: '12px 24px',
              border: 'none',
              background: activeTab === 'questions' ? '#7c3aed' : 'transparent',
              color: activeTab === 'questions' ? 'white' : '#6b7280',
              cursor: 'pointer',
              borderBottom: activeTab === 'questions' ? '2px solid #7c3aed' : '2px solid transparent',
              marginBottom: '-2px'
            }}
          >
            <FileVideo size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            Questions
          </button>
        </div>

        {/* Messages */}
        {error && (
          <div style={{ 
            padding: '16px', 
            background: '#fee2e2', 
            color: '#991b1b', 
            borderRadius: '12px', 
            marginBottom: '20px',
            border: '1px solid #fecaca',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 2px 8px rgba(239, 68, 68, 0.1)'
          }}>
            <X size={20} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div style={{ 
            padding: '16px', 
            background: '#d1fae5', 
            color: '#065f46', 
            borderRadius: '12px', 
            marginBottom: '20px',
            border: '1px solid #86efac',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 2px 8px rgba(34, 197, 94, 0.1)'
          }}>
            <CheckCircle size={20} style={{ flexShrink: 0 }} />
            <span>{success}</span>
          </div>
        )}

        {/* Levels Tab */}
        {activeTab === 'levels' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 className="section-title">Levels ({levels.length})</h2>
              <button className="btn-primary" onClick={() => setShowLevelForm(!showLevelForm)}>
                <Plus size={16} style={{ marginRight: '8px' }} />
                {showLevelForm ? 'Cancel' : 'Create Level'}
              </button>
            </div>

            {showLevelForm && (
              <form onSubmit={handleCreateLevel} style={{ 
                marginBottom: '24px', 
                padding: '24px', 
                background: 'linear-gradient(to bottom right, #f5f3ff, #fdf2f8)', 
                borderRadius: '16px',
                border: '1px solid #ede9fe',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
              }}>
                <div style={{ display: 'grid', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Level Name *</label>
                    <input
                      type="text"
                      required
                      value={levelForm.name}
                      onChange={(e) => setLevelForm({ ...levelForm, name: e.target.value })}
                      style={{ 
                        width: '100%', 
                        padding: '12px 16px', 
                        border: '2px solid #e5e7eb', 
                        borderRadius: '12px',
                        fontSize: '15px',
                        transition: 'all 0.2s',
                        outline: 'none'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                      onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                      placeholder="e.g., Level 1: Introduction"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Description</label>
                    <textarea
                      value={levelForm.description}
                      onChange={(e) => setLevelForm({ ...levelForm, description: e.target.value })}
                      style={{ 
                        width: '100%', 
                        padding: '12px 16px', 
                        border: '2px solid #e5e7eb', 
                        borderRadius: '12px', 
                        minHeight: '100px',
                        fontSize: '15px',
                        fontFamily: 'inherit',
                        resize: 'vertical',
                        transition: 'all 0.2s',
                        outline: 'none'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                      onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                      placeholder="Level description..."
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Difficulty</label>
                      <select
                        value={levelForm.difficulty}
                        onChange={(e) => setLevelForm({ ...levelForm, difficulty: e.target.value })}
                        style={{ 
                          width: '100%', 
                          padding: '12px 16px', 
                          border: '2px solid #e5e7eb', 
                          borderRadius: '12px',
                          fontSize: '15px',
                          background: 'white',
                          transition: 'all 0.2s',
                          outline: 'none',
                          cursor: 'pointer'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                        onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Order</label>
                      <input
                        type="number"
                        value={levelForm.level_order}
                        onChange={(e) => setLevelForm({ ...levelForm, level_order: parseInt(e.target.value) || 0 })}
                        style={{ 
                          width: '100%', 
                          padding: '12px 16px', 
                          border: '2px solid #e5e7eb', 
                          borderRadius: '12px',
                          fontSize: '15px',
                          transition: 'all 0.2s',
                          outline: 'none'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                        onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                      />
                    </div>
                  </div>
                  <button 
                    type="submit" 
                    className="btn-primary" 
                    disabled={loading}
                    style={{
                      padding: '14px 24px',
                      fontSize: '15px',
                      fontWeight: '600',
                      marginTop: '8px'
                    }}
                  >
                    {loading ? 'Creating...' : 'Create Level'}
                  </button>
                </div>
              </form>
            )}

            <div className="table-container">
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Name</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Description</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Difficulty</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Order</th>
                  </tr>
                </thead>
                <tbody>
                  {levels.map((level) => (
                    <tr key={level.levelid} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px' }}>{level.name}</td>
                      <td style={{ padding: '12px' }}>{level.description || '-'}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', background: '#f3f4f6' }}>
                          {level.difficulty}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>{level.level_order}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Sessions Tab */}
        {activeTab === 'sessions' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 className="section-title">Sessions ({sessions.length})</h2>
              <button className="btn-primary" onClick={() => setShowSessionForm(!showSessionForm)}>
                <Plus size={16} style={{ marginRight: '8px' }} />
                {showSessionForm ? 'Cancel' : 'Create Session'}
              </button>
            </div>

            {showSessionForm && (
              <form onSubmit={handleCreateSession} style={{ 
                marginBottom: '24px', 
                padding: '24px', 
                background: 'linear-gradient(to bottom right, #f5f3ff, #fdf2f8)', 
                borderRadius: '16px',
                border: '1px solid #ede9fe',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
              }}>
                <div style={{ display: 'grid', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Select Level *</label>
                    <select
                      required
                      value={selectedLevelForSession}
                      onChange={(e) => {
                        setSelectedLevelForSession(e.target.value);
                        setSessionForm({ ...sessionForm, levelid: e.target.value });
                      }}
                      style={{ 
                        width: '100%', 
                        padding: '12px 16px', 
                        border: '2px solid #e5e7eb', 
                        borderRadius: '12px',
                        fontSize: '15px',
                        background: 'white',
                        transition: 'all 0.2s',
                        outline: 'none',
                        cursor: 'pointer'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                      onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                    >
                      <option value="">Select a level...</option>
                      {levels.map((level) => (
                        <option key={level.levelid} value={level.levelid}>
                          {level.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Session Name *</label>
                    <input
                      type="text"
                      required
                      value={sessionForm.name}
                      onChange={(e) => setSessionForm({ ...sessionForm, name: e.target.value })}
                      style={{ 
                        width: '100%', 
                        padding: '12px 16px', 
                        border: '2px solid #e5e7eb', 
                        borderRadius: '12px',
                        fontSize: '15px',
                        transition: 'all 0.2s',
                        outline: 'none'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                      onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                      placeholder="e.g., Session 1: Introduction to Numbers"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Description</label>
                    <textarea
                      value={sessionForm.description}
                      onChange={(e) => setSessionForm({ ...sessionForm, description: e.target.value })}
                      style={{ 
                        width: '100%', 
                        padding: '12px 16px', 
                        border: '2px solid #e5e7eb', 
                        borderRadius: '12px', 
                        minHeight: '100px',
                        fontSize: '15px',
                        fontFamily: 'inherit',
                        resize: 'vertical',
                        transition: 'all 0.2s',
                        outline: 'none'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                      onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                      placeholder="Session description..."
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                      Video Link *
                      <button
                        type="button"
                        onClick={fetchVideos}
                        disabled={loadingVideos}
                        className="btn-secondary"
                        style={{ 
                          marginLeft: '12px', 
                          padding: '8px 16px', 
                          fontSize: '13px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <FileVideo size={14} />
                        {loadingVideos ? 'Loading...' : 'Browse Azure Videos'}
                      </button>
                    </label>
                    <input
                      type="text"
                      required
                      value={sessionForm.video_link}
                      onChange={(e) => setSessionForm({ ...sessionForm, video_link: e.target.value })}
                      style={{ 
                        width: '100%', 
                        padding: '12px 16px', 
                        border: '2px solid #e5e7eb', 
                        borderRadius: '12px',
                        fontSize: '15px',
                        transition: 'all 0.2s',
                        outline: 'none'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                      onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                      placeholder="Video URL or blob name from Azure"
                    />
                    <small style={{ color: '#6b7280', display: 'block', marginTop: '4px' }}>
                      Enter YouTube URL, Azure blob name, or full video URL
                    </small>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Session Order</label>
                    <input
                      type="number"
                      value={sessionForm.session_order}
                      onChange={(e) => setSessionForm({ ...sessionForm, session_order: parseInt(e.target.value) || 0 })}
                      style={{ 
                        width: '100%', 
                        padding: '12px 16px', 
                        border: '2px solid #e5e7eb', 
                        borderRadius: '12px',
                        fontSize: '15px',
                        transition: 'all 0.2s',
                        outline: 'none'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                      onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                    />
                  </div>
                  <button 
                    type="submit" 
                    className="btn-primary" 
                    disabled={loading}
                    style={{
                      padding: '14px 24px',
                      fontSize: '15px',
                      fontWeight: '600',
                      marginTop: '8px'
                    }}
                  >
                    {loading ? 'Creating...' : 'Create Session'}
                  </button>
                </div>
              </form>
            )}

            {/* Video Selector Modal */}
            {showVideoSelector && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000
              }}>
                <div style={{
                  background: 'white',
                  padding: '32px',
                  borderRadius: '20px',
                  maxWidth: '900px',
                  maxHeight: '85vh',
                  overflow: 'auto',
                  width: '90%',
                  boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                  border: '1px solid #ede9fe'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    marginBottom: '24px',
                    paddingBottom: '16px',
                    borderBottom: '2px solid #f3f4f6'
                  }}>
                    <h3 style={{ 
                      fontSize: '24px', 
                      fontWeight: '700',
                      background: 'linear-gradient(to right, #7c3aed, #ec4899)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      margin: 0
                    }}>
                      Select Video from Azure Blob Storage
                    </h3>
                    <button 
                      onClick={() => setShowVideoSelector(false)} 
                      style={{ 
                        background: '#f3f4f6', 
                        border: 'none', 
                        cursor: 'pointer', 
                        padding: '8px',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => e.target.style.background = '#e5e7eb'}
                      onMouseLeave={(e) => e.target.style.background = '#f3f4f6'}
                    >
                      <X size={20} />
                    </button>
                  </div>
                  <div style={{ display: 'grid', gap: '12px', maxHeight: '60vh', overflow: 'auto' }}>
                    {videos.map((video) => (
                      <div
                        key={video.name}
                        onClick={() => handleSelectVideo(video)}
                        style={{
                          padding: '16px',
                          border: '2px solid #e5e7eb',
                          borderRadius: '12px',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          transition: 'all 0.2s',
                          background: 'white'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = '#7c3aed';
                          e.currentTarget.style.background = '#f5f3ff';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.boxShadow = '0 4px 12px rgba(124, 58, 237, 0.15)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = '#e5e7eb';
                          e.currentTarget.style.background = 'white';
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: '600', fontSize: '15px', color: '#111827', marginBottom: '4px' }}>
                            {video.name}
                          </div>
                          <div style={{ fontSize: '13px', color: '#6b7280' }}>
                            {video.size ? `${(video.size / 1024 / 1024).toFixed(2)} MB` : 'Size unknown'}
                            {video.contentType && ` • ${video.contentType}`}
                          </div>
                        </div>
                        <button 
                          className="btn-primary" 
                          style={{ 
                            padding: '10px 20px', 
                            fontSize: '14px',
                            fontWeight: '600',
                            marginLeft: '16px',
                            flexShrink: 0
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectVideo(video);
                          }}
                        >
                          Select
                        </button>
                      </div>
                    ))}
                    {videos.length === 0 && (
                      <div style={{ 
                        textAlign: 'center', 
                        padding: '60px 40px', 
                        color: '#6b7280',
                        background: '#f9fafb',
                        borderRadius: '12px',
                        border: '2px dashed #e5e7eb'
                      }}>
                        <FileVideo size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
                        <p style={{ fontSize: '16px', fontWeight: '500', marginBottom: '8px' }}>
                          No videos found
                        </p>
                        <p style={{ fontSize: '14px' }}>
                          Make sure Azure Blob Storage is configured and videos are uploaded to the container.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="table-container">
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Name</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Level</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Video Link</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Order</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((session) => (
                    <tr key={session.sessionid} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px' }}>{session.name}</td>
                      <td style={{ padding: '12px' }}>{session.levelid}</td>
                      <td style={{ padding: '12px', fontSize: '12px', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {session.video_link || '-'}
                      </td>
                      <td style={{ padding: '12px' }}>{session.session_order}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Questions Tab */}
        {activeTab === 'questions' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 className="section-title">Questions ({questions.length})</h2>
              <button className="btn-primary" onClick={() => setShowQuestionForm(!showQuestionForm)}>
                <Plus size={16} style={{ marginRight: '8px' }} />
                {showQuestionForm ? 'Cancel' : 'Create Question'}
              </button>
            </div>

            {showQuestionForm && (
              <form onSubmit={handleCreateQuestion} style={{ 
                marginBottom: '24px', 
                padding: '24px', 
                background: 'linear-gradient(to bottom right, #f5f3ff, #fdf2f8)', 
                borderRadius: '16px',
                border: '1px solid #ede9fe',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
              }}>
                <div style={{ display: 'grid', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Select Session *</label>
                    <select
                      required
                      value={selectedSessionForQuestion}
                      onChange={(e) => {
                        setSelectedSessionForQuestion(e.target.value);
                        setQuestionForm({ ...questionForm, sessionid: e.target.value });
                      }}
                      style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '6px' }}
                    >
                      <option value="">Select a session...</option>
                      {sessions.map((session) => (
                        <option key={session.sessionid} value={session.sessionid}>
                          {session.name} (Level: {session.levelid})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Question Text *</label>
                    <textarea
                      required
                      value={questionForm.questiontext}
                      onChange={(e) => setQuestionForm({ ...questionForm, questiontext: e.target.value })}
                      style={{ 
                        width: '100%', 
                        padding: '12px 16px', 
                        border: '2px solid #e5e7eb', 
                        borderRadius: '12px', 
                        minHeight: '100px',
                        fontSize: '15px',
                        fontFamily: 'inherit',
                        resize: 'vertical',
                        transition: 'all 0.2s',
                        outline: 'none'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                      onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                      placeholder="Enter your question here..."
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Options *</label>
                    {questionForm.options.map((option, idx) => (
                      <div key={idx} style={{ marginBottom: '8px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input
                          type="radio"
                          name="correctOption"
                          checked={questionForm.correctindex === idx}
                          onChange={() => setQuestionForm({ ...questionForm, correctindex: idx })}
                          style={{ marginRight: '8px' }}
                        />
                        <input
                          type="text"
                          value={option}
                          onChange={(e) => {
                            const newOptions = [...questionForm.options];
                            newOptions[idx] = e.target.value;
                            setQuestionForm({ ...questionForm, options: newOptions });
                          }}
                          style={{ 
                            flex: 1, 
                            padding: '12px 16px', 
                            border: '2px solid #e5e7eb', 
                            borderRadius: '12px',
                            fontSize: '15px',
                            transition: 'all 0.2s',
                            outline: 'none'
                          }}
                          onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                          onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                          placeholder={`Option ${idx + 1}`}
                        />
                      </div>
                    ))}
                    <small style={{ color: '#6b7280', display: 'block', marginTop: '4px' }}>
                      Select the radio button next to the correct answer
                    </small>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Explanation</label>
                    <textarea
                      value={questionForm.explanation}
                      onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                      style={{ 
                        width: '100%', 
                        padding: '12px 16px', 
                        border: '2px solid #e5e7eb', 
                        borderRadius: '12px', 
                        minHeight: '80px',
                        fontSize: '15px',
                        fontFamily: 'inherit',
                        resize: 'vertical',
                        transition: 'all 0.2s',
                        outline: 'none'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                      onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                      placeholder="Explanation for the answer..."
                    />
                  </div>
                  <button 
                    type="submit" 
                    className="btn-primary" 
                    disabled={loading}
                    style={{
                      padding: '14px 24px',
                      fontSize: '15px',
                      fontWeight: '600',
                      marginTop: '8px'
                    }}
                  >
                    {loading ? 'Creating...' : 'Create Question'}
                  </button>
                </div>
              </form>
            )}

            <div className="table-container">
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Question</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Options</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Correct Answer</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((question) => {
                    const options = Array.isArray(question.options) ? question.options : (typeof question.options === 'string' ? JSON.parse(question.options) : []);
                    return (
                      <tr key={question.questionid} style={{ borderBottom: '1px solid #f3f4f6' }}>
                        <td style={{ padding: '12px' }}>{question.questiontext}</td>
                        <td style={{ padding: '12px', fontSize: '12px' }}>
                          {options.map((opt, idx) => (
                            <div key={idx} style={{ marginBottom: '4px' }}>
                              {idx === question.correctindex ? <strong>{opt} ✓</strong> : opt}
                            </div>
                          ))}
                        </td>
                        <td style={{ padding: '12px' }}>Option {question.correctindex + 1}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
