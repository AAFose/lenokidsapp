import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { ArrowLeft, Plus, Pencil, Trash2 } from 'lucide-react';
import axios from 'axios';
import { API_URL } from '../../config/api';
import '../../styles/ParentDashboard.css';

const BASE_URL = API_URL;

export default function HandwritingAdmin() {
  // State for tabs
  const [activeTab, setActiveTab] = useState('levels');
  
  // Levels state
  const [levels, setLevels] = useState([]);
  const [showLevelForm, setShowLevelForm] = useState(false);
  const [editingLevel, setEditingLevel] = useState(null);
  const [levelForm, setLevelForm] = useState({ levelName: '', levelOrder: 1, description: '' });
  
  // Sessions state
  const [sessions, setSessions] = useState([]);
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [sessionForm, setSessionForm] = useState({ 
    levelId: '', 
    expectedText: '', 
    sessionOrder: 1, 
    difficulty: 'medium' 
  });
  const [selectedLevelForSession, setSelectedLevelForSession] = useState('');
  
  // Scores state (for future use)
  // const [scores, setScores] = useState([]);
  // const [loadingScores, setLoadingScores] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchLevels();
  }, []);

  useEffect(() => {
    if (levels.length > 0) {
      fetchSessions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levels]);

  useEffect(() => {
    if (selectedLevelForSession && levels.length > 0) {
      const level = levels.find(l => l.level_id.toString() === selectedLevelForSession);
      if (level) {
        setSessionForm(prev => ({ ...prev, levelId: level.level_id }));
      }
    }
  }, [selectedLevelForSession, levels]);

  // Fetch Levels
  const fetchLevels = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/handwriting/levels`);
      setLevels(response.data || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching handwriting levels:', error);
      setError('Failed to load levels');
      setLoading(false);
    }
  };

  // Fetch Sessions
  const fetchSessions = async () => {
    try {
      const allSessions = [];
      for (const level of levels) {
        try {
          const response = await axios.get(`${BASE_URL}/handwriting/sessions/${level.level_id}`);
          const levelSessions = response.data || [];
          allSessions.push(...levelSessions.map(s => ({ ...s, levelName: level.level_name })));
        } catch (err) {
          console.warn(`Error fetching sessions for level ${level.level_id}:`, err);
        }
      }
      setSessions(allSessions);
    } catch (error) {
      console.error('Error fetching sessions:', error);
      setError('Failed to load sessions');
    }
  };

  // Create Level
  const handleCreateLevel = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.post(`${BASE_URL}/handwriting/admin/levels`, levelForm);
      setSuccess('Level created successfully!');
      setShowLevelForm(false);
      setLevelForm({ levelName: '', levelOrder: 1, description: '' });
      fetchLevels();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error creating level:', error);
      setError(error.response?.data?.error || 'Failed to create level');
      setLoading(false);
    }
  };

  // Update Level
  const handleUpdateLevel = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.put(`${BASE_URL}/handwriting/admin/levels/${editingLevel.level_id}`, levelForm);
      setSuccess('Level updated successfully!');
      setShowLevelForm(false);
      setEditingLevel(null);
      setLevelForm({ levelName: '', levelOrder: 1, description: '' });
      fetchLevels();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error updating level:', error);
      setError(error.response?.data?.error || 'Failed to update level');
      setLoading(false);
    }
  };

  // Delete Level
  const handleDeleteLevel = async (levelId) => {
    if (!window.confirm('Are you sure you want to delete this level? This will also delete all sessions in this level.')) {
      return;
    }
    try {
      setLoading(true);
      await axios.delete(`${BASE_URL}/handwriting/admin/levels/${levelId}`);
      setSuccess('Level deleted successfully!');
      fetchLevels();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error deleting level:', error);
      setError(error.response?.data?.error || 'Failed to delete level');
      setLoading(false);
    }
  };

  // Edit Level
  const handleEditLevel = (level) => {
    setEditingLevel(level);
    setLevelForm({
      levelName: level.level_name,
      levelOrder: level.level_order,
      description: level.description || ''
    });
    setShowLevelForm(true);
  };

  // Create Session
  const handleCreateSession = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.post(`${BASE_URL}/handwriting/admin/sessions`, sessionForm);
      setSuccess('Session created successfully!');
      setShowSessionForm(false);
      setSessionForm({ levelId: '', expectedText: '', sessionOrder: 1, difficulty: 'medium' });
      setSelectedLevelForSession('');
      fetchSessions();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error creating session:', error);
      setError(error.response?.data?.error || 'Failed to create session');
      setLoading(false);
    }
  };

  // Update Session
  const handleUpdateSession = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.put(`${BASE_URL}/handwriting/admin/sessions/${editingSession.session_id}`, sessionForm);
      setSuccess('Session updated successfully!');
      setShowSessionForm(false);
      setEditingSession(null);
      setSessionForm({ levelId: '', expectedText: '', sessionOrder: 1, difficulty: 'medium' });
      setSelectedLevelForSession('');
      fetchSessions();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error updating session:', error);
      setError(error.response?.data?.error || 'Failed to update session');
      setLoading(false);
    }
  };

  // Delete Session
  const handleDeleteSession = async (sessionId) => {
    if (!window.confirm('Are you sure you want to delete this session?')) {
      return;
    }
    try {
      setLoading(true);
      await axios.delete(`${BASE_URL}/handwriting/admin/sessions/${sessionId}`);
      setSuccess('Session deleted successfully!');
      fetchSessions();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error deleting session:', error);
      setError(error.response?.data?.error || 'Failed to delete session');
      setLoading(false);
    }
  };

  // Edit Session
  const handleEditSession = (session) => {
    setEditingSession(session);
    setSessionForm({
      levelId: session.level_id,
      expectedText: session.expected_text,
      sessionOrder: session.session_order,
      difficulty: session.difficulty || 'medium'
    });
    setSelectedLevelForSession(session.level_id.toString());
    setShowSessionForm(true);
  };

  // Fetch Scores (for scores tab) - Future implementation
  // const fetchScores = async () => {
  //   try {
  //     setLoadingScores(true);
  //     // Note: This would require a new endpoint to get all scores
  //     // For now, we'll show a placeholder
  //     setScores([]);
  //     setLoadingScores(false);
  //   } catch (error) {
  //     console.error('Error fetching scores:', error);
  //     setLoadingScores(false);
  //   }
  // };

  // useEffect(() => {
  //   if (activeTab === 'scores') {
  //     fetchScores();
  //   }
  // }, [activeTab]);

  return (
    <div className="parent-dashboard">
      <Navbar variant="app" />
      <div className="dashboard-container">
        <div className="dashboard-header">
          <div>
            <Link to="/admin" className="back-link">
              <ArrowLeft size={20} /> Back to Admin Dashboard
            </Link>
            <h1 className="dashboard-title">Handwriting Management</h1>
            <p className="dashboard-subtitle">Create and manage handwriting levels, sessions, and view scores</p>
          </div>
        </div>

        {error && (
          <div style={{ padding: '12px', background: '#fee2e2', color: '#dc2626', borderRadius: '8px', marginBottom: '16px' }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{ padding: '12px', background: '#d1fae5', color: '#059669', borderRadius: '8px', marginBottom: '16px' }}>
            {success}
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '2px solid #e5e7eb' }}>
          <button
            onClick={() => setActiveTab('levels')}
            style={{
              padding: '12px 24px',
              background: activeTab === 'levels' ? '#7c3aed' : 'transparent',
              color: activeTab === 'levels' ? 'white' : '#6b7280',
              border: 'none',
              borderBottom: activeTab === 'levels' ? '2px solid #7c3aed' : '2px solid transparent',
              cursor: 'pointer',
              fontWeight: '600',
              marginBottom: '-2px'
            }}
          >
            Levels
          </button>
          <button
            onClick={() => setActiveTab('sessions')}
            style={{
              padding: '12px 24px',
              background: activeTab === 'sessions' ? '#7c3aed' : 'transparent',
              color: activeTab === 'sessions' ? 'white' : '#6b7280',
              border: 'none',
              borderBottom: activeTab === 'sessions' ? '2px solid #7c3aed' : '2px solid transparent',
              cursor: 'pointer',
              fontWeight: '600',
              marginBottom: '-2px'
            }}
          >
            Sessions
          </button>
          <button
            onClick={() => setActiveTab('scores')}
            style={{
              padding: '12px 24px',
              background: activeTab === 'scores' ? '#7c3aed' : 'transparent',
              color: activeTab === 'scores' ? 'white' : '#6b7280',
              border: 'none',
              borderBottom: activeTab === 'scores' ? '2px solid #7c3aed' : '2px solid transparent',
              cursor: 'pointer',
              fontWeight: '600',
              marginBottom: '-2px'
            }}
          >
            Scores
          </button>
        </div>

        {/* Levels Tab */}
        {activeTab === 'levels' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 className="section-title">Handwriting Levels</h2>
              <button
                onClick={() => {
                  setShowLevelForm(true);
                  setEditingLevel(null);
                  setLevelForm({ levelName: '', levelOrder: 1, description: '' });
                }}
                className="btn-primary"
              >
                <Plus size={16} /> Add Level
              </button>
            </div>

            {showLevelForm && (
              <form onSubmit={editingLevel ? handleUpdateLevel : handleCreateLevel} style={{ marginBottom: '24px', padding: '20px', background: '#f9fafb', borderRadius: '12px' }}>
                <h3 style={{ marginBottom: '16px' }}>{editingLevel ? 'Edit Level' : 'Create New Level'}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <input
                    type="text"
                    placeholder="Level Name (e.g., Alphabets)"
                    value={levelForm.levelName}
                    onChange={(e) => setLevelForm({ ...levelForm, levelName: e.target.value })}
                    required
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <input
                    type="number"
                    placeholder="Level Order"
                    value={levelForm.levelOrder}
                    onChange={(e) => setLevelForm({ ...levelForm, levelOrder: parseInt(e.target.value) || 1 })}
                    required
                    min="1"
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <textarea
                    placeholder="Description (optional)"
                    value={levelForm.description}
                    onChange={(e) => setLevelForm({ ...levelForm, description: e.target.value })}
                    rows="3"
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" className="btn-primary" disabled={loading}>
                      {editingLevel ? 'Update' : 'Create'} Level
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowLevelForm(false);
                        setEditingLevel(null);
                        setLevelForm({ levelName: '', levelOrder: 1, description: '' });
                      }}
                      className="btn-outline"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="table-container">
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Order</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Name</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Description</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {levels.map((level) => (
                    <tr key={level.level_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px' }}>{level.level_order}</td>
                      <td style={{ padding: '12px', fontWeight: '600' }}>{level.level_name}</td>
                      <td style={{ padding: '12px', color: '#6b7280' }}>{level.description || '-'}</td>
                      <td style={{ padding: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => handleEditLevel(level)}
                            className="btn-outline"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteLevel(level.level_id)}
                            className="btn-outline"
                            style={{ padding: '6px 12px', fontSize: '12px', color: '#dc2626' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 className="section-title">Handwriting Sessions</h2>
              <button
                onClick={() => {
                  setShowSessionForm(true);
                  setEditingSession(null);
                  setSessionForm({ levelId: '', expectedText: '', sessionOrder: 1, difficulty: 'medium' });
                  setSelectedLevelForSession('');
                }}
                className="btn-primary"
              >
                <Plus size={16} /> Add Session
              </button>
            </div>

            {showSessionForm && (
              <form onSubmit={editingSession ? handleUpdateSession : handleCreateSession} style={{ marginBottom: '24px', padding: '20px', background: '#f9fafb', borderRadius: '12px' }}>
                <h3 style={{ marginBottom: '16px' }}>{editingSession ? 'Edit Session' : 'Create New Session'}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <select
                    value={selectedLevelForSession}
                    onChange={(e) => setSelectedLevelForSession(e.target.value)}
                    required
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  >
                    <option value="">Select Level</option>
                    {levels.map((level) => (
                      <option key={level.level_id} value={level.level_id}>
                        {level.level_name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Expected Text (e.g., A, cat, I am happy)"
                    value={sessionForm.expectedText}
                    onChange={(e) => setSessionForm({ ...sessionForm, expectedText: e.target.value })}
                    required
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <input
                    type="number"
                    placeholder="Session Order (1-5)"
                    value={sessionForm.sessionOrder}
                    onChange={(e) => setSessionForm({ ...sessionForm, sessionOrder: parseInt(e.target.value) || 1 })}
                    required
                    min="1"
                    max="5"
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <select
                    value={sessionForm.difficulty}
                    onChange={(e) => setSessionForm({ ...sessionForm, difficulty: e.target.value })}
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" className="btn-primary" disabled={loading}>
                      {editingSession ? 'Update' : 'Create'} Session
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSessionForm(false);
                        setEditingSession(null);
                        setSessionForm({ levelId: '', expectedText: '', sessionOrder: 1, difficulty: 'medium' });
                        setSelectedLevelForSession('');
                      }}
                      className="btn-outline"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="table-container">
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Level</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Order</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Expected Text</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Difficulty</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((session) => (
                    <tr key={session.session_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px', fontWeight: '600' }}>{session.levelName}</td>
                      <td style={{ padding: '12px' }}>{session.session_order}</td>
                      <td style={{ padding: '12px', fontFamily: 'serif', fontSize: '18px' }}>{session.expected_text}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          background: session.difficulty === 'easy' ? '#d1fae5' : session.difficulty === 'medium' ? '#fef3c7' : '#fee2e2',
                          color: session.difficulty === 'easy' ? '#059669' : session.difficulty === 'medium' ? '#d97706' : '#dc2626'
                        }}>
                          {session.difficulty}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => handleEditSession(session)}
                            className="btn-outline"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteSession(session.session_id)}
                            className="btn-outline"
                            style={{ padding: '6px 12px', fontSize: '12px', color: '#dc2626' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Scores Tab */}
        {activeTab === 'scores' && (
          <div className="card">
            <h2 className="section-title">Handwriting Scores</h2>
            <p style={{ color: '#6b7280', marginTop: '8px' }}>
              Score analytics and child progress will be displayed here. This feature is coming soon.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

