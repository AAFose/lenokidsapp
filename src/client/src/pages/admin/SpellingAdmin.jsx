import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { ArrowLeft, Plus, Pencil, Trash2 } from 'lucide-react';
import axios from 'axios';
import { API_URL } from '../../config/api';
import '../../styles/ParentDashboard.css';

const BASE_URL = API_URL;

export default function SpellingAdmin() {
  const [activeTab, setActiveTab] = useState('words');
  const [words, setWords] = useState([]);
  const [showWordForm, setShowWordForm] = useState(false);
  const [editingWord, setEditingWord] = useState(null);
  const [wordForm, setWordForm] = useState({
    word: '',
    partOfSpeech: 'noun',
    definition: '',
    example: '',
    synonyms: '',
    syllables: '',
    difficulty_level: 'medium',
    category: 'general',
    grade_level: 2,
    is_active: true
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [statistics, setStatistics] = useState(null);

  useEffect(() => {
    fetchWords();
    fetchStatistics();
  }, []);

  const fetchWords = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/spelling-words?is_active=all`);
      setWords(response.data?.data || response.data || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching spelling words:', error);
      setError('Failed to load words');
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/spelling-words/statistics`);
      setStatistics(response.data?.data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
    }
  };

  const handleCreateWord = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.post(`${BASE_URL}/spelling-words`, wordForm);
      setSuccess('Word created successfully!');
      setShowWordForm(false);
      resetForm();
      fetchWords();
      fetchStatistics();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error creating word:', error);
      setError(error.response?.data?.error || 'Failed to create word');
      setLoading(false);
    }
  };

  const handleUpdateWord = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.put(`${BASE_URL}/spelling-words/${editingWord.id}`, wordForm);
      setSuccess('Word updated successfully!');
      setShowWordForm(false);
      setEditingWord(null);
      resetForm();
      fetchWords();
      fetchStatistics();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error updating word:', error);
      setError(error.response?.data?.error || 'Failed to update word');
      setLoading(false);
    }
  };

  const handleDeleteWord = async (wordId) => {
    if (!window.confirm('Are you sure you want to delete this word?')) {
      return;
    }
    try {
      setLoading(true);
      await axios.delete(`${BASE_URL}/spelling-words/${wordId}`);
      setSuccess('Word deleted successfully!');
      fetchWords();
      fetchStatistics();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error deleting word:', error);
      setError(error.response?.data?.error || 'Failed to delete word');
      setLoading(false);
    }
  };

  const handleEditWord = (word) => {
    setEditingWord(word);
    setWordForm({
      word: word.word || '',
      partOfSpeech: word.partOfSpeech || 'noun',
      definition: word.definition || '',
      example: word.example || '',
      synonyms: Array.isArray(word.synonyms) ? word.synonyms.join(', ') : word.synonyms || '',
      syllables: Array.isArray(word.syllables) ? word.syllables.join(', ') : word.syllables || '',
      difficulty_level: word.difficulty_level || 'medium',
      category: word.category || 'general',
      grade_level: word.grade_level || 2,
      is_active: word.is_active !== undefined ? word.is_active : true
    });
    setShowWordForm(true);
  };

  const resetForm = () => {
    setWordForm({
      word: '',
      partOfSpeech: 'noun',
      definition: '',
      example: '',
      synonyms: '',
      syllables: '',
      difficulty_level: 'medium',
      category: 'general',
      grade_level: 2,
      is_active: true
    });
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
            <h1 className="dashboard-title">Spelling & Dictionary Management</h1>
            <p className="dashboard-subtitle">Create and manage spelling words with definitions, examples, synonyms, and syllables</p>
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
            onClick={() => setActiveTab('words')}
            style={{
              padding: '12px 24px',
              background: activeTab === 'words' ? '#7c3aed' : 'transparent',
              color: activeTab === 'words' ? 'white' : '#6b7280',
              border: 'none',
              borderBottom: activeTab === 'words' ? '2px solid #7c3aed' : '2px solid transparent',
              cursor: 'pointer',
              fontWeight: '600',
              marginBottom: '-2px'
            }}
          >
            Words
          </button>
          <button
            onClick={() => setActiveTab('statistics')}
            style={{
              padding: '12px 24px',
              background: activeTab === 'statistics' ? '#7c3aed' : 'transparent',
              color: activeTab === 'statistics' ? 'white' : '#6b7280',
              border: 'none',
              borderBottom: activeTab === 'statistics' ? '2px solid #7c3aed' : '2px solid transparent',
              cursor: 'pointer',
              fontWeight: '600',
              marginBottom: '-2px'
            }}
          >
            Statistics
          </button>
        </div>

        {/* Words Tab */}
        {activeTab === 'words' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 className="section-title">Spelling Words</h2>
              <button
                onClick={() => {
                  setShowWordForm(true);
                  setEditingWord(null);
                  resetForm();
                }}
                className="btn-primary"
              >
                <Plus size={16} /> Add Word
              </button>
            </div>

            {showWordForm && (
              <form onSubmit={editingWord ? handleUpdateWord : handleCreateWord} style={{ marginBottom: '24px', padding: '20px', background: '#f9fafb', borderRadius: '12px' }}>
                <h3 style={{ marginBottom: '16px' }}>{editingWord ? 'Edit Word' : 'Create New Word'}</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Word *</label>
                    <input
                      type="text"
                      placeholder="e.g., beautiful"
                      value={wordForm.word}
                      onChange={(e) => setWordForm({ ...wordForm, word: e.target.value })}
                      required
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Part of Speech</label>
                    <select
                      value={wordForm.partOfSpeech}
                      onChange={(e) => setWordForm({ ...wordForm, partOfSpeech: e.target.value })}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                    >
                      <option value="noun">Noun</option>
                      <option value="verb">Verb</option>
                      <option value="adjective">Adjective</option>
                      <option value="adverb">Adverb</option>
                      <option value="pronoun">Pronoun</option>
                      <option value="preposition">Preposition</option>
                      <option value="conjunction">Conjunction</option>
                      <option value="interjection">Interjection</option>
                    </select>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Definition *</label>
                    <input
                      type="text"
                      placeholder="Pleasing the senses or mind aesthetically"
                      value={wordForm.definition}
                      onChange={(e) => setWordForm({ ...wordForm, definition: e.target.value })}
                      required
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Example *</label>
                    <input
                      type="text"
                      placeholder="The sunset was beautiful."
                      value={wordForm.example}
                      onChange={(e) => setWordForm({ ...wordForm, example: e.target.value })}
                      required
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Synonyms (comma-separated)</label>
                    <input
                      type="text"
                      placeholder="lovely, gorgeous, stunning, pretty"
                      value={wordForm.synonyms}
                      onChange={(e) => setWordForm({ ...wordForm, synonyms: e.target.value })}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Syllables (comma-separated)</label>
                    <input
                      type="text"
                      placeholder="beau, ti, ful"
                      value={wordForm.syllables}
                      onChange={(e) => setWordForm({ ...wordForm, syllables: e.target.value })}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Difficulty</label>
                    <select
                      value={wordForm.difficulty_level}
                      onChange={(e) => setWordForm({ ...wordForm, difficulty_level: e.target.value })}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Category</label>
                    <input
                      type="text"
                      placeholder="general"
                      value={wordForm.category}
                      onChange={(e) => setWordForm({ ...wordForm, category: e.target.value })}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Grade Level</label>
                    <input
                      type="number"
                      min="1"
                      max="12"
                      value={wordForm.grade_level}
                      onChange={(e) => setWordForm({ ...wordForm, grade_level: parseInt(e.target.value) || 2 })}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '24px' }}>
                      <input
                        type="checkbox"
                        checked={wordForm.is_active}
                        onChange={(e) => setWordForm({ ...wordForm, is_active: e.target.checked })}
                      />
                      Active
                    </label>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                  <button type="submit" className="btn-primary" disabled={loading}>
                    {editingWord ? 'Update' : 'Create'} Word
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowWordForm(false);
                      setEditingWord(null);
                      resetForm();
                    }}
                    className="btn-outline"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="table-container">
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Word</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Part of Speech</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Definition</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Difficulty</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Grade</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && !words.length ? (
                    <tr>
                      <td colSpan="7" style={{ padding: '24px', textAlign: 'center' }}>Loading...</td>
                    </tr>
                  ) : words.length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ padding: '24px', textAlign: 'center', color: '#6b7280' }}>No words found. Create your first word!</td>
                    </tr>
                  ) : (
                    words.map((word) => (
                      <tr key={word.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                        <td style={{ padding: '12px', fontWeight: '600' }}>{word.word}</td>
                        <td style={{ padding: '12px', textTransform: 'capitalize' }}>{word.partOfSpeech || '-'}</td>
                        <td style={{ padding: '12px', color: '#6b7280', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {word.definition || '-'}
                        </td>
                        <td style={{ padding: '12px' }}>
                          <span style={{
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            background: word.difficulty_level === 'easy' ? '#d1fae5' : word.difficulty_level === 'medium' ? '#fef3c7' : '#fee2e2',
                            color: word.difficulty_level === 'easy' ? '#059669' : word.difficulty_level === 'medium' ? '#d97706' : '#dc2626',
                            textTransform: 'capitalize'
                          }}>
                            {word.difficulty_level || 'medium'}
                          </span>
                        </td>
                        <td style={{ padding: '12px' }}>Grade {word.grade_level || 2}</td>
                        <td style={{ padding: '12px' }}>
                          <span style={{
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            background: word.is_active ? '#d1fae5' : '#fee2e2',
                            color: word.is_active ? '#059669' : '#dc2626'
                          }}>
                            {word.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              onClick={() => handleEditWord(word)}
                              className="btn-outline"
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteWord(word.id)}
                              className="btn-outline"
                              style={{ padding: '6px 12px', fontSize: '12px', color: '#dc2626' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Statistics Tab */}
        {activeTab === 'statistics' && (
          <div className="card">
            <h2 className="section-title">Statistics</h2>
            {statistics ? (
              <div style={{ marginTop: '16px' }}>
                <p style={{ fontSize: '18px', fontWeight: '600' }}>Total Words: {statistics.total || 0}</p>
              </div>
            ) : (
              <p style={{ color: '#6b7280', marginTop: '8px' }}>Loading statistics...</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

