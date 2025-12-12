import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { ArrowLeft, Plus, Pencil, Trash2, FileVideo, X } from 'lucide-react';
import axios from 'axios';
import { API_URL } from '../../config/api';
import '../../styles/ParentDashboard.css';

const BASE_URL = API_URL;

export default function UnderstandingAdmin() {
  // State for tabs
  const [activeTab, setActiveTab] = useState('levels');
  
  // Levels state
  const [levels, setLevels] = useState([]);
  const [showLevelForm, setShowLevelForm] = useState(false);
  const [editingLevel, setEditingLevel] = useState(null);
  const [levelForm, setLevelForm] = useState({ levelName: '', levelOrder: 1, topic: '', description: '' });
  
  // Videos state
  const [videos, setVideos] = useState([]);
  const [showVideoForm, setShowVideoForm] = useState(false);
  const [editingVideo, setEditingVideo] = useState(null);
  const [videoForm, setVideoForm] = useState({ 
    levelId: '', 
    title: '', 
    videoUrl: '', 
    videoOrder: 1, 
    description: '' 
  });
  const [selectedLevelForVideo, setSelectedLevelForVideo] = useState('');
  
  // Questions state
  const [questions, setQuestions] = useState([]);
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [questionForm, setQuestionForm] = useState({ 
    videoId: '', 
    questionText: '', 
    options: ['', '', '', ''], 
    correctAnswer: '', 
    explanation: '', 
    questionOrder: 1 
  });
  const [selectedVideoForQuestion, setSelectedVideoForQuestion] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Azure video selection state
  const [azureVideos, setAzureVideos] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [showVideoSelector, setShowVideoSelector] = useState(false);

  useEffect(() => {
    fetchLevels();
  }, []);

  useEffect(() => {
    if (levels.length > 0) {
      fetchVideos();
    }
  }, [levels]);

  useEffect(() => {
    if (selectedLevelForVideo && levels.length > 0) {
      const level = levels.find(l => l.level_id.toString() === selectedLevelForVideo);
      if (level) {
        setVideoForm(prev => ({ ...prev, levelId: level.level_id }));
      }
    }
  }, [selectedLevelForVideo, levels]);

  useEffect(() => {
    if (videos.length > 0) {
      fetchQuestions();
    }
  }, [videos]);

  useEffect(() => {
    if (selectedVideoForQuestion && videos.length > 0) {
      const video = videos.find(v => v.video_id.toString() === selectedVideoForQuestion);
      if (video) {
        setQuestionForm(prev => ({ ...prev, videoId: video.video_id }));
      }
    }
  }, [selectedVideoForQuestion, videos]);

  // Fetch Levels
  const fetchLevels = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/understanding/levels`);
      setLevels(response.data || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching understanding levels:', error);
      setError('Failed to load levels');
      setLoading(false);
    }
  };

  // Fetch Videos
  const fetchVideos = async () => {
    try {
      const allVideos = [];
      for (const level of levels) {
        try {
          const response = await axios.get(`${BASE_URL}/understanding/levels/${level.level_id}/videos`);
          const levelVideos = response.data || [];
          allVideos.push(...levelVideos.map(v => ({ ...v, levelName: level.level_name })));
        } catch (err) {
          console.warn(`Error fetching videos for level ${level.level_id}:`, err);
        }
      }
      setVideos(allVideos);
    } catch (error) {
      console.error('Error fetching videos:', error);
      setError('Failed to load videos');
    }
  };

  // Fetch Videos from Azure Blob Storage
  const fetchAzureVideos = async () => {
    setLoadingVideos(true);
    setError('');
    setSuccess('');
    try {
      const response = await axios.get(`${BASE_URL}/media/videos`);
      const data = response.data?.data || response.data || [];
      setAzureVideos(Array.isArray(data) ? data : []);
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

  // Select Video from Azure
  const handleSelectVideo = (video) => {
    setVideoForm({ ...videoForm, videoUrl: video.url || video.blob_name || video.name });
    setShowVideoSelector(false);
    setSuccess(`Video selected: ${video.name}`);
    setTimeout(() => setSuccess(''), 3000);
  };

  // Fetch Questions
  const fetchQuestions = async () => {
    try {
      const allQuestions = [];
      for (const video of videos) {
        try {
          const response = await axios.get(`${BASE_URL}/understanding/videos/${video.video_id}/questions`);
          const videoQuestions = response.data || [];
          allQuestions.push(...videoQuestions.map(q => ({ 
            ...q, 
            videoTitle: video.title,
            levelName: video.levelName 
          })));
        } catch (err) {
          console.warn(`Error fetching questions for video ${video.video_id}:`, err);
        }
      }
      setQuestions(allQuestions);
    } catch (error) {
      console.error('Error fetching questions:', error);
      setError('Failed to load questions');
    }
  };

  // Create Level
  const handleCreateLevel = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.post(`${BASE_URL}/understanding/admin/levels`, levelForm);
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
      await axios.put(`${BASE_URL}/understanding/admin/levels/${editingLevel.level_id}`, levelForm);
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
    if (!window.confirm('Are you sure you want to delete this level? This will also delete all videos and questions in this level.')) {
      return;
    }
    try {
      setLoading(true);
      await axios.delete(`${BASE_URL}/understanding/admin/levels/${levelId}`);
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

  // Create Video
  const handleCreateVideo = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.post(`${BASE_URL}/understanding/admin/videos`, videoForm);
      setSuccess('Video created successfully!');
      setShowVideoForm(false);
      setVideoForm({ levelId: '', title: '', videoUrl: '', videoOrder: 1, description: '' });
      setSelectedLevelForVideo('');
      fetchVideos();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error creating video:', error);
      setError(error.response?.data?.error || 'Failed to create video');
      setLoading(false);
    }
  };

  // Update Video
  const handleUpdateVideo = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await axios.put(`${BASE_URL}/understanding/admin/videos/${editingVideo.video_id}`, videoForm);
      setSuccess('Video updated successfully!');
      setShowVideoForm(false);
      setEditingVideo(null);
      setVideoForm({ levelId: '', title: '', videoUrl: '', videoOrder: 1, description: '' });
      setSelectedLevelForVideo('');
      fetchVideos();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error updating video:', error);
      setError(error.response?.data?.error || 'Failed to update video');
      setLoading(false);
    }
  };

  // Delete Video
  const handleDeleteVideo = async (videoId) => {
    if (!window.confirm('Are you sure you want to delete this video? This will also delete all questions for this video.')) {
      return;
    }
    try {
      setLoading(true);
      await axios.delete(`${BASE_URL}/understanding/admin/videos/${videoId}`);
      setSuccess('Video deleted successfully!');
      fetchVideos();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error deleting video:', error);
      setError(error.response?.data?.error || 'Failed to delete video');
      setLoading(false);
    }
  };

  // Edit Video
  const handleEditVideo = (video) => {
    setEditingVideo(video);
    setVideoForm({
      levelId: video.level_id,
      title: video.title,
      videoUrl: video.video_url || video.videoUrl,
      videoOrder: video.video_order || video.videoOrder,
      description: video.description || ''
    });
    setSelectedLevelForVideo(video.level_id.toString());
    setShowVideoForm(true);
  };

  // Create Question
  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      
      // Filter out empty options
      const filteredOptions = questionForm.options.filter(opt => opt.trim() !== '');
      
      if (filteredOptions.length < 2) {
        setError('Please provide at least 2 options');
        setLoading(false);
        return;
      }

      if (!filteredOptions.includes(questionForm.correctAnswer)) {
        setError('Correct answer must be one of the options');
        setLoading(false);
        return;
      }

      const payload = {
        ...questionForm,
        options: filteredOptions
      };
      
      await axios.post(`${BASE_URL}/understanding/admin/questions`, payload);
      setSuccess('Question created successfully!');
      setShowQuestionForm(false);
      setQuestionForm({ videoId: '', questionText: '', options: ['', '', '', ''], correctAnswer: '', explanation: '', questionOrder: 1 });
      setSelectedVideoForQuestion('');
      fetchQuestions();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error creating question:', error);
      setError(error.response?.data?.error || 'Failed to create question');
      setLoading(false);
    }
  };

  // Update Question
  const handleUpdateQuestion = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      
      // Filter out empty options
      const filteredOptions = questionForm.options.filter(opt => opt.trim() !== '');
      
      if (filteredOptions.length < 2) {
        setError('Please provide at least 2 options');
        setLoading(false);
        return;
      }

      if (!filteredOptions.includes(questionForm.correctAnswer)) {
        setError('Correct answer must be one of the options');
        setLoading(false);
        return;
      }

      const payload = {
        ...questionForm,
        options: filteredOptions
      };
      
      await axios.put(`${BASE_URL}/understanding/admin/questions/${editingQuestion.question_id}`, payload);
      setSuccess('Question updated successfully!');
      setShowQuestionForm(false);
      setEditingQuestion(null);
      setQuestionForm({ videoId: '', questionText: '', options: ['', '', '', ''], correctAnswer: '', explanation: '', questionOrder: 1 });
      setSelectedVideoForQuestion('');
      fetchQuestions();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error updating question:', error);
      setError(error.response?.data?.error || 'Failed to update question');
      setLoading(false);
    }
  };

  // Delete Question
  const handleDeleteQuestion = async (questionId) => {
    if (!window.confirm('Are you sure you want to delete this question?')) {
      return;
    }
    try {
      setLoading(true);
      await axios.delete(`${BASE_URL}/understanding/admin/questions/${questionId}`);
      setSuccess('Question deleted successfully!');
      fetchQuestions();
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error deleting question:', error);
      setError(error.response?.data?.error || 'Failed to delete question');
      setLoading(false);
    }
  };

  // Edit Question
  const handleEditQuestion = (question) => {
    setEditingQuestion(question);
    const options = Array.isArray(question.options) ? [...question.options] : [question.options];
    // Pad to 4 options if less
    while (options.length < 4) {
      options.push('');
    }
    setQuestionForm({
      videoId: question.video_id,
      questionText: question.question_text || question.questionText,
      options: options.slice(0, 4),
      correctAnswer: question.correct_answer || question.correctAnswer,
      explanation: question.explanation || '',
      questionOrder: question.question_order || question.questionOrder
    });
    setSelectedVideoForQuestion(question.video_id.toString());
    setShowQuestionForm(true);
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...questionForm.options];
    newOptions[index] = value;
    setQuestionForm({ ...questionForm, options: newOptions });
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
            <h1 className="dashboard-title">Understanding (Maths) Management</h1>
            <p className="dashboard-subtitle">Create and manage maths levels (Addition, Subtraction, Multiplication), teaching videos, and comprehension questions</p>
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
            onClick={() => setActiveTab('videos')}
            style={{
              padding: '12px 24px',
              background: activeTab === 'videos' ? '#7c3aed' : 'transparent',
              color: activeTab === 'videos' ? 'white' : '#6b7280',
              border: 'none',
              borderBottom: activeTab === 'videos' ? '2px solid #7c3aed' : '2px solid transparent',
              cursor: 'pointer',
              fontWeight: '600',
              marginBottom: '-2px'
            }}
          >
            Videos
          </button>
          <button
            onClick={() => setActiveTab('questions')}
            style={{
              padding: '12px 24px',
              background: activeTab === 'questions' ? '#7c3aed' : 'transparent',
              color: activeTab === 'questions' ? 'white' : '#6b7280',
              border: 'none',
              borderBottom: activeTab === 'questions' ? '2px solid #7c3aed' : '2px solid transparent',
              cursor: 'pointer',
              fontWeight: '600',
              marginBottom: '-2px'
            }}
          >
            Questions
          </button>
        </div>

        {/* Levels Tab */}
        {activeTab === 'levels' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 className="section-title">Maths Levels</h2>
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
                    placeholder="Topic (e.g., Addition, Subtraction, Multiplication)"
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

        {/* Videos Tab */}
        {activeTab === 'videos' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 className="section-title">Teaching Videos</h2>
              <button
                onClick={() => {
                  setShowVideoForm(true);
                  setEditingVideo(null);
                  setVideoForm({ levelId: '', title: '', videoUrl: '', videoOrder: 1, description: '' });
                  setSelectedLevelForVideo('');
                }}
                className="btn-primary"
              >
                <Plus size={16} /> Add Video
              </button>
            </div>

            {showVideoForm && (
              <form onSubmit={editingVideo ? handleUpdateVideo : handleCreateVideo} style={{ marginBottom: '24px', padding: '20px', background: '#f9fafb', borderRadius: '12px' }}>
                <h3 style={{ marginBottom: '16px' }}>{editingVideo ? 'Edit Video' : 'Create New Video'}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <select
                    value={selectedLevelForVideo}
                    onChange={(e) => setSelectedLevelForVideo(e.target.value)}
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
                    placeholder="Video Title"
                    value={videoForm.title}
                    onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                    required
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                      Video URL *
                      <button
                        type="button"
                        onClick={fetchAzureVideos}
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
                      type="url"
                      placeholder="Video URL, YouTube URL, or Azure blob name"
                      value={videoForm.videoUrl}
                      onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
                      required
                      style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                    />
                    <small style={{ color: '#6b7280', display: 'block', marginTop: '4px' }}>
                      Enter YouTube URL, Azure blob name, or full video URL
                    </small>
                  </div>
                  <input
                    type="number"
                    placeholder="Video Order"
                    value={videoForm.videoOrder}
                    onChange={(e) => setVideoForm({ ...videoForm, videoOrder: parseInt(e.target.value) || 1 })}
                    required
                    min="1"
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <textarea
                    placeholder="Description (optional)"
                    value={videoForm.description}
                    onChange={(e) => setVideoForm({ ...videoForm, description: e.target.value })}
                    rows="3"
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" className="btn-primary" disabled={loading}>
                      {editingVideo ? 'Update' : 'Create'} Video
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowVideoForm(false);
                        setEditingVideo(null);
                        setVideoForm({ levelId: '', title: '', videoUrl: '', videoOrder: 1, description: '' });
                        setSelectedLevelForVideo('');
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
                    <th style={{ padding: '12px', textAlign: 'left' }}>Video URL</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {videos.map((video) => (
                    <tr key={video.video_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px', fontWeight: '600' }}>{video.levelName}</td>
                      <td style={{ padding: '12px' }}>{video.video_order || video.videoOrder}</td>
                      <td style={{ padding: '12px', fontWeight: '600' }}>{video.title}</td>
                      <td style={{ padding: '12px' }}>
                        <a href={video.video_url || video.videoUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#7c3aed', textDecoration: 'underline' }}>
                          View Video
                        </a>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => handleEditVideo(video)}
                            className="btn-outline"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteVideo(video.video_id)}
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

            {/* Azure Video Selector Modal */}
            {showVideoSelector && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                padding: '20px'
              }}>
                <div style={{
                  background: 'white',
                  borderRadius: '16px',
                  width: '100%',
                  maxWidth: '800px',
                  maxHeight: '90vh',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{
                    padding: '20px',
                    borderBottom: '2px solid #e5e7eb',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <h3 style={{
                      margin: 0,
                      fontSize: '20px',
                      fontWeight: '700',
                      color: '#111827',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <FileVideo size={20} />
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
                  <div style={{ padding: '20px', overflow: 'auto', flex: 1 }}>
                    <div style={{ display: 'grid', gap: '12px' }}>
                      {azureVideos.map((video) => (
                        <div
                          key={video.name || video.blob_name || video.id}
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
                              {video.name || video.blob_name || video.filename || 'Unnamed video'}
                            </div>
                            <div style={{ fontSize: '13px', color: '#6b7280' }}>
                              {video.size ? `${(video.size / 1024 / 1024).toFixed(2)} MB` : ''}
                              {video.size && video.contentType ? ' • ' : ''}
                              {video.contentType || ''}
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
                      {azureVideos.length === 0 && (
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
              </div>
            )}
          </div>
        )}

        {/* Questions Tab */}
        {activeTab === 'questions' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 className="section-title">Comprehension Questions</h2>
              <button
                onClick={() => {
                  setShowQuestionForm(true);
                  setEditingQuestion(null);
                  setQuestionForm({ videoId: '', questionText: '', options: ['', '', '', ''], correctAnswer: '', explanation: '', questionOrder: 1 });
                  setSelectedVideoForQuestion('');
                }}
                className="btn-primary"
              >
                <Plus size={16} /> Add Question
              </button>
            </div>

            {showQuestionForm && (
              <form onSubmit={editingQuestion ? handleUpdateQuestion : handleCreateQuestion} style={{ marginBottom: '24px', padding: '20px', background: '#f9fafb', borderRadius: '12px' }}>
                <h3 style={{ marginBottom: '16px' }}>{editingQuestion ? 'Edit Question' : 'Create New Question'}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <select
                    value={selectedVideoForQuestion}
                    onChange={(e) => setSelectedVideoForQuestion(e.target.value)}
                    required
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  >
                    <option value="">Select Video</option>
                    {videos.map((video) => (
                      <option key={video.video_id} value={video.video_id}>
                        {video.levelName} - {video.title}
                      </option>
                    ))}
                  </select>
                  <textarea
                    placeholder="Question Text"
                    value={questionForm.questionText}
                    onChange={(e) => setQuestionForm({ ...questionForm, questionText: e.target.value })}
                    required
                    rows="3"
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  {questionForm.options.map((option, index) => (
                    <input
                      key={index}
                      type="text"
                      placeholder={`Option ${index + 1}`}
                      value={option}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                    />
                  ))}
                  <select
                    value={questionForm.correctAnswer}
                    onChange={(e) => setQuestionForm({ ...questionForm, correctAnswer: e.target.value })}
                    required
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  >
                    <option value="">Select Correct Answer</option>
                    {questionForm.options.filter(opt => opt.trim() !== '').map((option, index) => (
                      <option key={index} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <textarea
                    placeholder="Explanation (shown after answer)"
                    value={questionForm.explanation}
                    onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                    rows="3"
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <input
                    type="number"
                    placeholder="Question Order"
                    value={questionForm.questionOrder}
                    onChange={(e) => setQuestionForm({ ...questionForm, questionOrder: parseInt(e.target.value) || 1 })}
                    required
                    min="1"
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" className="btn-primary" disabled={loading}>
                      {editingQuestion ? 'Update' : 'Create'} Question
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowQuestionForm(false);
                        setEditingQuestion(null);
                        setQuestionForm({ videoId: '', questionText: '', options: ['', '', '', ''], correctAnswer: '', explanation: '', questionOrder: 1 });
                        setSelectedVideoForQuestion('');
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
                    <th style={{ padding: '12px', textAlign: 'left' }}>Level/Video</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Order</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Question</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Options</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Correct Answer</th>
                    <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((question) => (
                    <tr key={question.question_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px' }}>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>{question.levelName}</div>
                        <div style={{ fontWeight: '600' }}>{question.videoTitle}</div>
                      </td>
                      <td style={{ padding: '12px' }}>{question.question_order || question.questionOrder}</td>
                      <td style={{ padding: '12px' }}>{question.question_text || question.questionText}</td>
                      <td style={{ padding: '12px', fontSize: '14px' }}>
                        {Array.isArray(question.options) ? question.options.join(', ') : question.options}
                      </td>
                      <td style={{ padding: '12px', color: '#059669', fontWeight: '600' }}>
                        {question.correct_answer || question.correctAnswer}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => handleEditQuestion(question)}
                            className="btn-outline"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteQuestion(question.question_id)}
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

