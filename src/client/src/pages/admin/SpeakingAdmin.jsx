import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { ArrowLeft, Plus, Pencil, Trash2 } from 'lucide-react';
import axios from 'axios';
import { API_URL } from '../../config/api';
import '../../styles/ParentDashboard.css';

const BASE_URL = API_URL;

export default function SpeakingAdmin() {
  // State for tabs
  const [activeTab, setActiveTab] = useState('levels');
  
  // Levels state
  const [levels, setLevels] = useState([]);
  const [showLevelForm, setShowLevelForm] = useState(false);
  const [editingLevel, setEditingLevel] = useState(null);
  const [levelForm, setLevelForm] = useState({ levelName: '', levelOrder: 1, topic: '', description: '' });
  
  // Exercises state
  const [exercises, setExercises] = useState([]);
  const [showExerciseForm, setShowExerciseForm] = useState(false);
  const [editingExercise, setEditingExercise] = useState(null);
  const [exerciseForm, setExerciseForm] = useState({ 
    levelId: '', 
    title: '', 
    textToSpeak: '', 
    audioUrl: '', 
    exerciseOrder: 1, 
    difficulty: 'medium',
    category: 'general',
    hint: ''
  });
  const [selectedLevelForExercise, setSelectedLevelForExercise] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchLevels();
  }, []);

  useEffect(() => {
    if (levels.length > 0) {
      fetchExercises();
    }
  }, [levels]);

  useEffect(() => {
    if (selectedLevelForExercise && levels.length > 0) {
      const level = levels.find(l => l.level_id.toString() === selectedLevelForExercise);
      if (level) {
        setExerciseForm(prev => ({ ...prev, levelId: level.level_id }));
      }
    }
  }, [selectedLevelForExercise, levels]);

  // Fetch Levels
  const fetchLevels = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/speaking/levels`);
      setLevels(response.data || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching speaking levels:', error);
      setError('Failed to load levels');
      setLoading(false);
    }
  };

  // Fetch Exercises
  const fetchExercises = async () => {
    try {
      const allExercises = [];
      for (const level of levels) {
        try {
          const response = await axios.get(`${BASE_URL}/speaking/levels/${level.level_id}/exercises`);
          const levelExercises = response.data || [];
          allExercises.push(...levelExercises.map(e => ({ ...e, levelName: level.level_name })));
        } catch (err) {
          console.warn(`Error fetching exercises for level ${level.level_id}:`, err);
        }
      }
      setExercises(allExercises);
    } catch (error) {
      console.error('Error fetching exercises:', error);
      setError('Failed to load exercises');
    }
  };

  // Create Level
  const handleCreateLevel = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.post(`${BASE_URL}/speaking/admin/levels`, levelForm);
      setSuccess('Level created successfully!');
      setShowLevelForm(false);
      setLevelForm({ levelName: '', levelOrder: 1, topic: '', description: '' });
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
      await axios.put(`${BASE_URL}/speaking/admin/levels/${editingLevel.level_id}`, levelForm);
      setSuccess('Level updated successfully!');
      setShowLevelForm(false);
      setEditingLevel(null);
      setLevelForm({ levelName: '', levelOrder: 1, topic: '', description: '' });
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
    if (!window.confirm('Are you sure you want to delete this level? This will also delete all exercises in this level.')) {
      return;
    }
    try {
      setLoading(true);
      await axios.delete(`${BASE_URL}/speaking/admin/levels/${levelId}`);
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
      levelName: level.level_name || level.levelName,
      levelOrder: level.level_order || level.levelOrder,
      topic: level.topic || '',
      description: level.description || ''
    });
    setShowLevelForm(true);
  };

  // Create Exercise
  const handleCreateExercise = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.post(`${BASE_URL}/speaking/admin/exercises`, exerciseForm);
      setSuccess('Exercise created successfully!');
      setShowExerciseForm(false);
      setExerciseForm({ levelId: '', title: '', textToSpeak: '', audioUrl: '', exerciseOrder: 1, difficulty: 'medium', category: 'general', hint: '' });
      setSelectedLevelForExercise('');
      fetchExercises();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error creating exercise:', error);
      setError(error.response?.data?.error || 'Failed to create exercise');
      setLoading(false);
    }
  };

  // Update Exercise
  const handleUpdateExercise = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.put(`${BASE_URL}/speaking/admin/exercises/${editingExercise.exercise_id}`, exerciseForm);
      setSuccess('Exercise updated successfully!');
      setShowExerciseForm(false);
      setEditingExercise(null);
      setExerciseForm({ levelId: '', title: '', textToSpeak: '', audioUrl: '', exerciseOrder: 1, difficulty: 'medium', category: 'general', hint: '' });
      setSelectedLevelForExercise('');
      fetchExercises();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error updating exercise:', error);
      setError(error.response?.data?.error || 'Failed to update exercise');
      setLoading(false);
    }
  };

  // Delete Exercise
  const handleDeleteExercise = async (exerciseId) => {
    if (!window.confirm('Are you sure you want to delete this exercise?')) {
      return;
    }
    try {
      setLoading(true);
      await axios.delete(`${BASE_URL}/speaking/admin/exercises/${exerciseId}`);
      setSuccess('Exercise deleted successfully!');
      fetchExercises();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error deleting exercise:', error);
      setError(error.response?.data?.error || 'Failed to delete exercise');
      setLoading(false);
    }
  };

  // Edit Exercise
  const handleEditExercise = (exercise) => {
    setEditingExercise(exercise);
    setExerciseForm({
      levelId: exercise.level_id,
      title: exercise.title || '',
      textToSpeak: exercise.text_to_speak || exercise.textToSpeak,
      audioUrl: exercise.audio_url || exercise.audioUrl || '',
      exerciseOrder: exercise.exercise_order || exercise.exerciseOrder,
      difficulty: exercise.difficulty || 'medium',
      category: exercise.category || 'general',
      hint: exercise.hint || ''
    });
    setSelectedLevelForExercise(exercise.level_id.toString());
    setShowExerciseForm(true);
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
            <h1 className="dashboard-title">Speaking Management</h1>
            <p className="dashboard-subtitle">Create and manage speaking levels (Words, Phrases, Sentences, Conversations) and exercises</p>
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
            onClick={() => setActiveTab('exercises')}
            style={{
              padding: '12px 24px',
              background: activeTab === 'exercises' ? '#7c3aed' : 'transparent',
              color: activeTab === 'exercises' ? 'white' : '#6b7280',
              border: 'none',
              borderBottom: activeTab === 'exercises' ? '2px solid #7c3aed' : '2px solid transparent',
              cursor: 'pointer',
              fontWeight: '600',
              marginBottom: '-2px'
            }}
          >
            Exercises
          </button>
        </div>

        {/* Levels Tab */}
        {activeTab === 'levels' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 className="section-title">Speaking Levels</h2>
              <button
                onClick={() => {
                  setShowLevelForm(true);
                  setEditingLevel(null);
                  setLevelForm({ levelName: '', levelOrder: 1, topic: '', description: '' });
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
                    placeholder="Level Name (e.g., Level 1)"
                    value={levelForm.levelName}
                    onChange={(e) => setLevelForm({ ...levelForm, levelName: e.target.value })}
                    required
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <input
                    type="text"
                    placeholder="Topic (e.g., Words, Phrases, Sentences, Conversations)"
                    value={levelForm.topic}
                    onChange={(e) => setLevelForm({ ...levelForm, topic: e.target.value })}
                    required
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <input
                    type="number"
                    placeholder="Level Order (1, 2, 3...)"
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
                        setLevelForm({ levelName: '', levelOrder: 1, topic: '', description: '' });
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
                    <th style={{ padding: '12px', textAlign: 'left' }}>Topic</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Description</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {levels.map((level) => (
                    <tr key={level.level_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px' }}>{level.level_order || level.levelOrder}</td>
                      <td style={{ padding: '12px', fontWeight: '600' }}>{level.level_name || level.levelName}</td>
                      <td style={{ padding: '12px', color: '#7c3aed', fontWeight: '600' }}>{level.topic || '-'}</td>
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

        {/* Exercises Tab */}
        {activeTab === 'exercises' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 className="section-title">Speaking Exercises</h2>
              <button
                onClick={() => {
                  setShowExerciseForm(true);
                  setEditingExercise(null);
                  setExerciseForm({ levelId: '', title: '', textToSpeak: '', audioUrl: '', exerciseOrder: 1, difficulty: 'medium', category: 'general', hint: '' });
                  setSelectedLevelForExercise('');
                }}
                className="btn-primary"
              >
                <Plus size={16} /> Add Exercise
              </button>
            </div>

            {showExerciseForm && (
              <form onSubmit={editingExercise ? handleUpdateExercise : handleCreateExercise} style={{ marginBottom: '24px', padding: '20px', background: '#f9fafb', borderRadius: '12px' }}>
                <h3 style={{ marginBottom: '16px' }}>{editingExercise ? 'Edit Exercise' : 'Create New Exercise'}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <select
                    value={selectedLevelForExercise}
                    onChange={(e) => setSelectedLevelForExercise(e.target.value)}
                    required
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  >
                    <option value="">Select Level</option>
                    {levels.map((level) => (
                      <option key={level.level_id} value={level.level_id}>
                        {level.level_name || level.levelName} - {level.topic}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Title (optional - auto-generated from text if empty)"
                    value={exerciseForm.title}
                    onChange={(e) => setExerciseForm({ ...exerciseForm, title: e.target.value })}
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <textarea
                    placeholder="Text to Speak (required)"
                    value={exerciseForm.textToSpeak}
                    onChange={(e) => setExerciseForm({ ...exerciseForm, textToSpeak: e.target.value })}
                    required
                    rows="3"
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <input
                    type="url"
                    placeholder="Audio URL (optional - uses text-to-speech if empty)"
                    value={exerciseForm.audioUrl}
                    onChange={(e) => setExerciseForm({ ...exerciseForm, audioUrl: e.target.value })}
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <input
                    type="number"
                    placeholder="Exercise Order"
                    value={exerciseForm.exerciseOrder}
                    onChange={(e) => setExerciseForm({ ...exerciseForm, exerciseOrder: parseInt(e.target.value) || 1 })}
                    required
                    min="1"
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <select
                    value={exerciseForm.difficulty}
                    onChange={(e) => setExerciseForm({ ...exerciseForm, difficulty: e.target.value })}
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Category (e.g., animals, colors, greetings)"
                    value={exerciseForm.category}
                    onChange={(e) => setExerciseForm({ ...exerciseForm, category: e.target.value })}
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <textarea
                    placeholder="Pronunciation Hint (optional)"
                    value={exerciseForm.hint}
                    onChange={(e) => setExerciseForm({ ...exerciseForm, hint: e.target.value })}
                    rows="2"
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" className="btn-primary" disabled={loading}>
                      {editingExercise ? 'Update' : 'Create'} Exercise
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExerciseForm(false);
                        setEditingExercise(null);
                        setExerciseForm({ levelId: '', title: '', textToSpeak: '', audioUrl: '', exerciseOrder: 1, difficulty: 'medium', category: 'general', hint: '' });
                        setSelectedLevelForExercise('');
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
                    <th style={{ padding: '12px', textAlign: 'left' }}>Title</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Text to Speak</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Difficulty</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {exercises.map((exercise) => (
                    <tr key={exercise.exercise_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px', fontWeight: '600' }}>{exercise.levelName}</td>
                      <td style={{ padding: '12px' }}>{exercise.exercise_order || exercise.exerciseOrder}</td>
                      <td style={{ padding: '12px', fontWeight: '600' }}>{exercise.title}</td>
                      <td style={{ padding: '12px' }}>{exercise.text_to_speak || exercise.textToSpeak}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          background: exercise.difficulty === 'easy' ? '#d1fae5' : exercise.difficulty === 'medium' ? '#fef3c7' : '#fee2e2',
                          color: exercise.difficulty === 'easy' ? '#059669' : exercise.difficulty === 'medium' ? '#d97706' : '#dc2626'
                        }}>
                          {exercise.difficulty}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => handleEditExercise(exercise)}
                            className="btn-outline"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteExercise(exercise.exercise_id)}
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
      </div>
    </div>
  );
}

