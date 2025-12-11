import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, CheckCircle, AlertCircle, Camera, Eraser, Send, Trophy, XCircle } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { analyzeHandwriting } from '../utils/handwritingScorer';
import axios from 'axios';
import { API_URL } from '../config/api';
import '../styles/Handwriting.css';

const BASE_URL = API_URL;

export default function HandwritingSession() {
  const navigate = useNavigate();
  const { levelId, sessionId } = useParams();
  const { addActivity, updateSkillLevel, addStars, child } = useAppContext();

  // Session data from database
  const [level, setLevel] = useState(null);
  const [session, setSession] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [sessionScores, setSessionScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // State management
  const [activeTab, setActiveTab] = useState('upload');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadedImagePreview, setUploadedImagePreview] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [handwritingFeedback, setHandwritingFeedback] = useState(null);
  
  // Drawing board state
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [penColor, setPenColor] = useState('#000000');
  const [penSize, setPenSize] = useState(3);
  const [hasDrawing, setHasDrawing] = useState(false);

  // Progression state
  const [isLevelComplete, setIsLevelComplete] = useState(false);
  const [levelScore, setLevelScore] = useState(0);
  const [sessionIndex, setSessionIndex] = useState(0);

  // Load session data
  useEffect(() => {
    loadSessionData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelId, sessionId]);

  const loadSessionData = async () => {
    try {
      setLoading(true);
      setError('');

      // Load level
      const levelsRes = await axios.get(`${BASE_URL}/handwriting/levels`);
      const currentLevel = levelsRes.data.find(l => l.level_id === parseInt(levelId));
      if (!currentLevel) {
        setError('Level not found');
        setLoading(false);
        return;
      }
      setLevel(currentLevel);

      // Load sessions for this level
      const sessionsRes = await axios.get(`${BASE_URL}/handwriting/sessions/${levelId}`);
      setSessions(sessionsRes.data);

      // Find current session
      const currentSession = sessionsRes.data.find(s => s.session_id === parseInt(sessionId));
      if (!currentSession) {
        setError('Session not found');
        setLoading(false);
        return;
      }
      setSession(currentSession);

      // Find session index
      const idx = sessionsRes.data.findIndex(s => s.session_id === parseInt(sessionId));
      setSessionIndex(idx >= 0 ? idx : 0);

      // Load progress to get existing scores
      if (child?.id) {
        const progressRes = await axios.get(`${BASE_URL}/handwriting/progress/${child.id}`);
        const levelProgress = progressRes.data.find(p => p.levelId === parseInt(levelId));
        if (levelProgress) {
          const scores = levelProgress.sessionScores.map(s => s.score).filter(s => s !== null);
          setSessionScores(scores);
        }
      }

      setLoading(false);
    } catch (err) {
      console.error('Error loading session data:', err);
      setError('Failed to load session. Please try again.');
      setLoading(false);
    }
  };

  // Initialize and resize canvas
  useEffect(() => {
    const setupCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const container = canvas.parentElement;
      if (container) {
        const maxWidth = Math.min(600, container.clientWidth - 40);
        const aspectRatio = 600 / 400;
        const newWidth = maxWidth;
        const newHeight = maxWidth / aspectRatio;
        
        canvas.width = newWidth;
        canvas.height = newHeight;

        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = penColor;
        ctx.lineWidth = penSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    };

    setupCanvas();
    
    const handleResize = () => {
      setupCanvas();
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [penColor, penSize]);

  // Update canvas drawing settings when color/size changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
  }, [penColor, penSize]);

  // Get coordinates from event (mouse or touch)
  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    let clientX, clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  // Start drawing
  const startDrawing = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const coords = getCoordinates(e);
    
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
    setIsDrawing(true);
    setHasDrawing(true);
  };

  // Draw
  const draw = (e) => {
    e.preventDefault();
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const coords = getCoordinates(e);
    
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
  };

  // Stop drawing
  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
    }
  };

  // Clear canvas
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasDrawing(false);
  };

  // Handle file upload
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      return;
    }

    setUploadedFile(file);
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Trigger file input
  const triggerFileInput = () => {
    const fileInput = document.getElementById('handwriting-file-input');
    if (fileInput) {
      fileInput.click();
    }
  };

  // Analyze handwriting using the scorer utility
  const handleAnalyze = async (imageSource) => {
    if (!session || !session.expected_text) {
      alert('Session data not loaded');
      return;
    }

    setIsProcessing(true);
    setShowFeedback(false);
    setHandwritingFeedback(null);

    try {
      // Use the handwriting scorer utility
      const result = await analyzeHandwriting(imageSource, session.expected_text);

      // Save score to database
      if (child?.id) {
        try {
          await axios.post(`${BASE_URL}/handwriting/scores`, {
            childId: child.id,
            levelId: parseInt(levelId),
            sessionId: parseInt(sessionId),
            score: result.score,
            accuracyRating: result.accuracyRating,
            feedbackData: {
              strengths: result.strengths,
              improvements: result.improvements
            }
          });
        } catch (err) {
          console.error('Error saving score:', err);
        }
      }

      // Update context
      if (typeof addStars === 'function') {
        const stars = result.unlockGame ? 20 : result.canProgress ? 15 : 10;
        addStars(stars);
      }
      if (typeof addActivity === 'function') {
        addActivity({
          type: 'Handwriting',
          topic: `${level?.level_name || 'Handwriting'} - ${session.expected_text}`,
          score: result.score,
          timeSpent: 20,
        });
      }
      if (typeof updateSkillLevel === 'function') {
        updateSkillLevel('Writing', result.score > 80 ? 5 : result.score > 60 ? 3 : 1);
      }

      // Format feedback for display
      const feedbackData = {
        correct: result.score >= 70,
        score: result.score,
        stars: result.unlockGame ? 20 : result.canProgress ? 15 : 10,
        skillIncrease: result.score > 80 ? 5 : result.score > 60 ? 3 : 1,
        title: result.score >= 85 ? "Excellent! 🎉" : result.score >= 50 ? "Good Job! 👍" : "Keep Trying! 💪",
        message: result.score >= 70 
          ? `Great job! You wrote "${session.expected_text}" well!`
          : `You're learning! Try to write "${session.expected_text}" more clearly.`,
        strengths: result.strengths,
        improvements: result.improvements,
        unlockGame: result.unlockGame,
        canProgress: result.canProgress
      };

      setHandwritingFeedback(feedbackData);
      setShowFeedback(true);

      // Handle progression
      await handleSessionComplete(result.score, result.canProgress, result.unlockGame);
    } catch (error) {
      console.error('Error analyzing handwriting:', error);
      alert('Error analyzing handwriting. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle session completion and progression
  const handleSessionComplete = async (score, canProgress, unlockGame) => {
    // Add score to session scores array
    const newSessionScores = [...sessionScores, score];
    setSessionScores(newSessionScores);

    // Always allow progression to next session (even if < 50%)
    if (sessionIndex < sessions.length - 1) {
      // Move to next session
      const nextSession = sessions[sessionIndex + 1];
      navigate(`/handwriting/${levelId}/${nextSession.session_id}`, { replace: true });
    } else {
      // Last session - check level completion
      const allPassed = newSessionScores.every(s => s >= 50);
      
      if (allPassed) {
        // Level passed - show success and allow next level
        const totalScore = newSessionScores.reduce((acc, s) => acc + s, 0);
        const avgScore = Math.round(totalScore / newSessionScores.length);
        setLevelScore(avgScore);
        setIsLevelComplete(true);
      } else {
        // Level failed - restart from session 1
        const totalScore = newSessionScores.reduce((acc, s) => acc + s, 0);
        const avgScore = Math.round(totalScore / newSessionScores.length);
        setLevelScore(avgScore);
        setIsLevelComplete(true);
      }
    }
  };

  // Handle upload submission
  const handleUploadSubmit = () => {
    if (!uploadedFile) return;
    handleAnalyze(uploadedImagePreview);
  };

  // Handle drawing submission
  const handleDrawingSubmit = () => {
    if (!hasDrawing) {
      alert('Please draw something before submitting!');
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    handleAnalyze(canvas);
  };

  // Reset upload
  const resetUpload = () => {
    setUploadedFile(null);
    setUploadedImagePreview(null);
    setShowFeedback(false);
    setIsProcessing(false);
    setHandwritingFeedback(null);
    const fileInput = document.getElementById('handwriting-file-input');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  // Color options
  const colors = [
    { name: 'Black', value: '#000000' },
    { name: 'Blue', value: '#2563eb' },
    { name: 'Red', value: '#dc2626' },
    { name: 'Green', value: '#16a34a' },
    { name: 'Purple', value: '#9333ea' },
  ];

  // Pen sizes
  const penSizes = [
    { label: 'Small', value: 2 },
    { label: 'Medium', value: 4 },
    { label: 'Large', value: 6 },
  ];

  // Loading state
  if (loading) {
    return (
      <div className="hw-page">
        <div className="hw-container" style={{ textAlign: 'center', padding: '40px' }}>
          <p>Loading session...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="hw-page">
        <div className="hw-container" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ color: '#ef4444' }}>{error}</p>
          <Link to="/handwriting-dashboard" className="primary-btn" style={{ marginTop: '16px' }}>
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Level completion screen
  if (isLevelComplete) {
    const allPassed = sessionScores.every(s => s >= 50);
    const unlockGame = levelScore >= 85;

    return (
      <div className="hw-page">
        <div className="hw-container">
          <section className="card" style={{ textAlign: 'center', padding: '48px 32px' }}>
            {allPassed ? (
              <>
                <Trophy size={64} style={{ marginBottom: '24px', color: '#FFD700' }} />
                <h2 style={{ fontSize: '32px', marginBottom: '16px', fontWeight: '700' }}>
                  Level Complete! 🎉
                </h2>
                <p style={{ fontSize: '20px', marginBottom: '8px' }}>
                  You scored <strong style={{ fontSize: '24px' }}>{levelScore}%</strong>!
                </p>
                <p style={{ fontSize: '16px', marginBottom: '32px', opacity: 0.9 }}>
                  Excellent work! You've mastered this level! 🌟
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', alignItems: 'center' }}>
                  {unlockGame && (
                    <button
                      onClick={() => window.open('https://poki.com', '_blank')}
                      className="primary-btn"
                      style={{ minWidth: '200px', padding: '14px 24px', fontSize: '16px', fontWeight: '600' }}
                    >
                      🎮 Play Reward Game
                    </button>
                  )}
                  <button
                    onClick={async () => {
                      try {
                        // Load all levels to find next
                        const levelsRes = await axios.get(`${BASE_URL}/handwriting/levels`);
                        const nextLevel = levelsRes.data.find(l => l.level_order === (level?.level_order || 0) + 1);
                        if (nextLevel) {
                          navigate(`/handwriting/${nextLevel.level_id}/1`);
                        } else {
                          navigate('/handwriting-dashboard');
                        }
                      } catch (err) {
                        console.error('Error loading next level:', err);
                        navigate('/handwriting-dashboard');
                      }
                    }}
                    className="secondary-btn"
                    style={{ minWidth: '200px', padding: '12px 24px', fontSize: '15px' }}
                  >
                    Next Level
                  </button>
                  <Link
                    to="/handwriting-dashboard"
                    className="secondary-btn"
                    style={{ minWidth: '200px', padding: '12px 24px', fontSize: '15px', textDecoration: 'none', display: 'inline-block' }}
                  >
                    Back to Dashboard
                  </Link>
                </div>
              </>
            ) : (
              <>
                <XCircle size={64} style={{ marginBottom: '24px', color: '#f59e0b' }} />
                <h2 style={{ fontSize: '32px', marginBottom: '16px', fontWeight: '700' }}>
                  Keep Trying! 😅
                </h2>
                <p style={{ fontSize: '18px', marginBottom: '8px' }}>
                  You scored <strong style={{ fontSize: '22px' }}>{levelScore}%</strong>
                </p>
                <p style={{ fontSize: '16px', marginBottom: '32px', opacity: 0.9 }}>
                  You need 50% on all sessions to progress. Don't give up! Try again. 💪
                </p>
                <button
                  onClick={() => {
                    // Restart from session 1
                    navigate(`/handwriting/${levelId}/1`);
                  }}
                  className="primary-btn"
                  style={{ minWidth: '200px', padding: '14px 24px', fontSize: '16px', fontWeight: '600' }}
                >
                  Retry Level
                </button>
              </>
            )}
          </section>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="hw-page">
        <div className="hw-container" style={{ textAlign: 'center', padding: '40px' }}>
          <p>Session not found</p>
          <Link to="/handwriting-dashboard" className="primary-btn" style={{ marginTop: '16px' }}>
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="hw-page">
      {/* Header */}
      <div className="hw-header">
        <div className="hw-header-inner">
          <Link to="/handwriting-dashboard" className="hw-back-link" aria-label="Back to dashboard">
            <ArrowLeft className="hw-back-icon" />
          </Link>

          <div className="hw-header-info">
            <div className="hw-header-sub">Handwriting Practice</div>
            <div className="hw-header-title">
              {level?.level_name || 'Handwriting'} - Session {session.session_order}
            </div>
          </div>

          <div className="hw-exercise-meta">
            Session {session.session_order} of {sessions.length}
          </div>
        </div>
      </div>

      <main className="hw-main">
        <div className="hw-container">
          {/* Instructions */}
          <section className="card hw-instructions">
            <h2 className="card-title">Your Task</h2>

            <div className="task-list">
              <div className="task-sample card-sample">
                <div className="sample-label">Write this:</div>
                <div className="sample-text">{session.expected_text}</div>
              </div>

              <div className="task-steps">
                <ol>
                  <li>Write "{session.expected_text}" on paper, or use the drawing board below</li>
                  <li>Use your best handwriting</li>
                  <li>Take a clear photo and upload it, or draw directly on the board</li>
                  <li>Submit your work for AI feedback</li>
                </ol>
              </div>
            </div>
          </section>

          {/* Upload & Drawing Area with Tabs */}
          <section className="card hw-upload">
            <h3 className="card-subtitle">Submit Your Work</h3>

            {/* Tab Navigation */}
            <div className="hw-tabs">
              <button
                className={`hw-tab-button ${activeTab === 'upload' ? 'hw-tab-active' : ''}`}
                onClick={() => setActiveTab('upload')}
                type="button"
              >
                <Upload className="hw-tab-icon" />
                Upload Photo
              </button>
              <button
                className={`hw-tab-button ${activeTab === 'draw' ? 'hw-tab-active' : ''}`}
                onClick={() => setActiveTab('draw')}
                type="button"
              >
                <Eraser className="hw-tab-icon" />
                Draw Here
              </button>
            </div>

            {/* Upload Tab Content */}
            {activeTab === 'upload' && (
              <div className="hw-tab-content">
                <input
                  id="handwriting-file-input"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />

                {!uploadedFile ? (
                  <div className="upload-placeholder" role="button" tabIndex="0" onClick={triggerFileInput}>
                    <Camera className="upload-camera" />
                    <div className="upload-cta">
                      <button className="primary-btn" onClick={triggerFileInput} type="button">
                        <Upload className="upload-icon" />
                        Choose File or Take Photo
                      </button>
                    </div>
                    <p className="upload-note">Supported formats: JPG, PNG • Max size: 5MB</p>
                  </div>
                ) : (
                  <>
                    <div className="upload-preview">
                      <div className="preview-inner">
                        <img src={uploadedImagePreview} alt="Your handwriting" className="preview-image" />
                      </div>
                    </div>

                    <div className="upload-actions">
                      <button className="secondary-btn" onClick={resetUpload} type="button">
                        Replace Photo
                      </button>
                      <button className="primary-btn" onClick={handleUploadSubmit} type="button" disabled={isProcessing}>
                        <Send className="upload-icon" />
                        Submit for Analysis
                      </button>

                      {isProcessing && (
                        <div className="processing">
                          <span className="spinner" aria-hidden="true"></span>
                          <span className="processing-text">AI is analyzing your handwriting...</span>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Drawing Tab Content */}
            {activeTab === 'draw' && (
              <div className="hw-tab-content">
                <div className="hw-drawing-board">
                  {/* Drawing Tools */}
                  <div className="hw-drawing-tools">
                    <div className="hw-tool-group">
                      <div className="hw-tool-label">Color:</div>
                      <div className="hw-color-picker">
                        {colors.map((color) => (
                          <button
                            key={color.value}
                            className={`hw-color-btn ${penColor === color.value ? 'hw-color-active' : ''}`}
                            style={{ backgroundColor: color.value }}
                            onClick={() => setPenColor(color.value)}
                            type="button"
                            aria-label={color.name}
                            title={color.name}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="hw-tool-group">
                      <div className="hw-tool-label">Pen Size:</div>
                      <div className="hw-pen-size">
                        {penSizes.map((size) => (
                          <button
                            key={size.value}
                            className={`hw-size-btn ${penSize === size.value ? 'hw-size-active' : ''}`}
                            onClick={() => setPenSize(size.value)}
                            type="button"
                          >
                            {size.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Canvas */}
                  <div className="hw-canvas-container">
                    <canvas
                      ref={canvasRef}
                      className="hw-canvas"
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                    />
                  </div>

                  {/* Canvas Actions */}
                  <div className="hw-canvas-actions">
                    <button className="secondary-btn" onClick={clearCanvas} type="button">
                      <Eraser className="upload-icon" />
                      Clear
                    </button>
                    <button
                      className="primary-btn"
                      onClick={handleDrawingSubmit}
                      type="button"
                      disabled={!hasDrawing || isProcessing}
                    >
                      <Send className="upload-icon" />
                      Submit Drawing
                    </button>

                    {isProcessing && (
                      <div className="processing">
                        <span className="spinner" aria-hidden="true"></span>
                        <span className="processing-text">AI is analyzing your handwriting...</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Feedback Area */}
          {showFeedback && handwritingFeedback && (
            <section className="card hw-feedback animate-fade">
              <h3 className="card-title">Your Feedback</h3>

              <div className="result-overall">
                {handwritingFeedback.correct ? (
                  <CheckCircle className="result-icon" style={{ color: '#059669' }} />
                ) : (
                  <AlertCircle className="result-icon" style={{ color: '#d97706' }} />
                )}
                <div className="result-body">
                  <div className="result-title">{handwritingFeedback.title}</div>
                  <div className="result-desc">
                    {handwritingFeedback.message}
                  </div>

                  <div className="result-stats">
                    <div className="stat">
                      <div className="stat-label">Score</div>
                      <div className="stat-value">{handwritingFeedback.score}/100</div>
                    </div>
                    <div className="stat">
                      <div className="stat-label">Stars Earned</div>
                      <div className="stat-value plus">+{handwritingFeedback.stars}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="detailed-feedback">
                <div className="feedback-block">
                  <div className="feedback-title">What you did well:</div>
                  <ul className="feedback-list">
                    {handwritingFeedback.strengths.map((item, idx) => (
                      <li key={idx} className="feedback-item">
                        <CheckCircle className="feedback-check" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="feedback-block bordered">
                  <div className="feedback-title">Areas to improve:</div>
                  <ul className="feedback-list">
                    {handwritingFeedback.improvements.map((item, idx) => (
                      <li key={idx} className="feedback-item">
                        <AlertCircle className="feedback-alert" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {handwritingFeedback.unlockGame && (
                <div style={{ marginTop: '20px', padding: '16px', background: '#f0fdf4', borderRadius: '12px', textAlign: 'center' }}>
                  <p style={{ marginBottom: '12px', fontWeight: '600' }}>🎮 Game Unlocked!</p>
                  <button
                    onClick={() => window.open('https://poki.com', '_blank')}
                    className="primary-btn"
                    style={{ minWidth: '200px' }}
                  >
                    Play Reward Game
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Tips */}
          {!showFeedback && (
            <section className="card hw-tips">
              <div className="tips-label">💡 Tips for Better Handwriting</div>
              <ul className="tips-list">
                <li>Hold your pencil comfortably</li>
                <li>Keep consistent letter sizes</li>
                <li>Practice daily for best results</li>
                <li>Make sure the photo is clear and well-lit</li>
              </ul>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

