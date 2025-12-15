import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, Trophy, Star, Heart } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import '../styles/Storytelling.css';
import axios from 'axios';

import { API_URL } from '../config/api';
const BASE_URL = API_URL;

export default function Storytelling() {
  const {
    addActivity,
    updateSkillLevel,
    addStars,
    child,
    progress,
    updateChildProgress,
  } = useAppContext();

  // -------------------- STATE --------------------
  const [levelId, setLevelId] = useState('1'); // Start as string to match database format
  const [level, setLevel] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [sessionIndex, setSessionIndex] = useState(0);
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [score, setScore] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [showQuestions, setShowQuestions] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [sessionScores, setSessionScores] = useState([]);
  const [isLevelComplete, setIsLevelComplete] = useState(false);
  const [levelScore, setLevelScore] = useState(0);
  const [allLevelsComplete, setAllLevelsComplete] = useState(false);
  
  // Rating and feedback state (shown after questions)
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // VIDEO STATE
  const [videoWatched, setVideoWatched] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef(null);
  const youtubePlayerRef = useRef(null);
  const youtubeContainerRef = useRef(null);

  const lessonType = 'Storytelling';

  // -------------------- LOAD LEVEL --------------------
  useEffect(() => {
    let isMounted = true;
    
    const load = async () => {
      await loadLevel(levelId);
      if (!isMounted) {
        destroyYouTubePlayer();
      }
    };
    
    load();
    
    return () => {
      isMounted = false;
      destroyYouTubePlayer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelId]);

  // -------------------- LOAD SESSION --------------------
  useEffect(() => {
    if (!sessions || sessions.length === 0) return;
    resetSessionState();
    destroyYouTubePlayer();
    const newSession = sessions[sessionIndex];
    setSession(newSession);
  }, [sessionIndex, sessions]);

  // -------------------- HELPERS --------------------
  const resetSessionState = () => {
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setShowFeedback(false);
    setScore(0);
    setShowQuestions(false);
    setIsComplete(false);
    setQuestions([]);
    setAnswers([]);
    setVideoWatched(false);
    setVideoDuration(0);
    setVideoError(false);
    setErrorMessage('');
    setShowRating(false);
    setRating(0);
    setFeedback('');
    setIsSubmitting(false);
  };

  const loadLevel = async (id) => {
    try {
      setErrorMessage('');
      setLevel(null);
      setSessions([]);
      setSession(null);
      resetSessionState();
      setIsLevelComplete(false); // Reset completion state
      setAllLevelsComplete(false);
      setLevelScore(0);
      
      // Try to get all levels first to see what's available
      let levelRes;
      try {
        levelRes = await axios.get(`${BASE_URL}/levels/${id}`);
      } catch (err) {
        // If level not found, try to get all levels to find the first one
        if (err.response?.status === 404) {
          console.log(`Level ${id} not found, trying to get all levels...`);
          const allLevelsRes = await axios.get(`${BASE_URL}/levels`);
          if (allLevelsRes.data && allLevelsRes.data.length > 0) {
            // Use the first available level
            const firstLevel = allLevelsRes.data[0];
            console.log(`Found first level: ${firstLevel.levelid}, using it instead`);
            levelRes = await axios.get(`${BASE_URL}/levels/${firstLevel.levelid}`);
            setLevelId(firstLevel.levelid); // Update state to match
          } else {
            throw err; // Re-throw if no levels found
          }
        } else {
          throw err; // Re-throw other errors
        }
      }
      
      // Check if level data exists and has valid structure
      if (!levelRes.data || (typeof levelRes.data === 'object' && Object.keys(levelRes.data).length === 0)) {
        setErrorMessage(`Level ${id} not found. Please check if the level exists.`);
        return;
      }
      
      setLevel(levelRes.data);
      
      // Get levelid from response (could be different format)
      const actualLevelId = levelRes.data.levelid || id;

      const sessionRes = await axios.get(`${BASE_URL}/sessions/${actualLevelId}`);
      if (!sessionRes.data || sessionRes.data.length === 0) {
        setErrorMessage('This level has no sessions available. Please try another level.');
        return;
      }

      setSessions(sessionRes.data);
      setSessionIndex(0);
      setSessionScores([]);
      setIsLevelComplete(false);
      setAllLevelsComplete(false);
      setLevelScore(0);
      setErrorMessage('');
    } catch (err) {
      console.error('loadLevel error:', err);
      
      // Only show completion screen if we're certain the user has completed all levels
      // Don't show it for initial load errors or database connection issues
      if (err.response?.status === 404) {
        // Try to get all levels to see if any exist
        try {
          const allLevelsRes = await axios.get(`${BASE_URL}/levels`);
          if (allLevelsRes.data && allLevelsRes.data.length > 0) {
            // Levels exist, but this specific one doesn't - use first one
            const firstLevel = allLevelsRes.data[0];
            setLevelId(firstLevel.levelid);
            // Recursively try to load the first level
            return loadLevel(firstLevel.levelid);
          } else {
            setErrorMessage('No levels found in database. Please add levels first.');
          }
        } catch (innerErr) {
          setErrorMessage(`Level ${id} not found and cannot fetch all levels. Please check database connection.`);
        }
      } else if (err.response?.status >= 500) {
        setErrorMessage('Server error. Please try again later.');
      } else if (err.code === 'ECONNREFUSED' || err.message?.includes('Network Error')) {
        setErrorMessage('Cannot connect to server. Please check if the server is running.');
      } else {
        setErrorMessage('Failed to load level. Please try again later.');
      }
      
      // Reset completion state on error
      setIsLevelComplete(false);
      setAllLevelsComplete(false);
      setLevelScore(0);
    }
  };

  // load questions (used by Start Questions click)
  const loadQuestions = async (sessionId) => {
    try {
      setErrorMessage('');
      const qRes = await axios.get(`${BASE_URL}/questions/session/${sessionId}`);
      let data = Array.isArray(qRes.data) ? qRes.data : (qRes.data?.data ?? qRes.data ?? []);

      if (!data || data.length === 0) {
        setErrorMessage('No questions found for this session');
        setQuestions([]);
        setAnswers([]);
        return [];
      }

      data = data.map((q) => {
        let optionsArray = [];
        if (Array.isArray(q.options)) {
          optionsArray = q.options;
        } else if (typeof q.options === 'string') {
          try {
            const parsed = JSON.parse(q.options);
            optionsArray = Array.isArray(parsed) ? parsed : q.options.split(',').map(s => s.trim());
          } catch {
            optionsArray = q.options.split(',').map(s => s.trim());
          }
        }
        
        return {
          ...q,
          options: optionsArray,
        };
      });

      setQuestions(data);
      setAnswers(new Array(data.length).fill(false));
      setCurrentQuestion(0);
      setSelectedAnswer(null);
      setScore(0);
      setShowFeedback(false);
      setIsComplete(false);

      return data;
    } catch (err) {
      console.error('loadQuestions error:', err);
      setErrorMessage('Failed to load questions. Please try again later.');
      setQuestions([]);
      setAnswers([]);
      return [];
    }
  };

  // -------------------- START QUESTIONS (button) --------------------
  const handleStartQuestions = async () => {
    if (!session) {
      setErrorMessage('No session available. Please wait...');
      return;
    }
    
    setErrorMessage('');
    setShowQuestions(false);
    setQuestions([]);
    
    const sessionId = session?.sessionid ?? session?.id;
    if (!sessionId) {
      setErrorMessage('Invalid session. Please try again.');
      setShowQuestions(false);
      return;
    }
    
    try {
      const data = await loadQuestions(sessionId);
      if (data && data.length > 0) {
        setShowQuestions(true);
        setErrorMessage('');
        setTimeout(() => {
          const questionsPanel = document.querySelector('.right-panel');
          if (questionsPanel) {
            questionsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      } else {
        setShowQuestions(false);
      }
    } catch (err) {
      console.error('Error starting questions:', err);
      setShowQuestions(false);
      setErrorMessage('Failed to load questions. Please try again.');
    }
  };

  // -------------------- SUBMIT ANSWER --------------------
  const handleSubmit = () => {
    if (!questions || !questions[currentQuestion] || selectedAnswer === null) return;
    
    setShowFeedback(true);
    const correctIndex = questions[currentQuestion].correctindex;
    const isCorrect = selectedAnswer === correctIndex;

    if (isCorrect) addStars(10);

    setAnswers((prev) => {
      const newAnswers = [...prev];
      newAnswers[currentQuestion] = isCorrect;
      const correctCount = newAnswers.filter((a) => a).length;
      const percentage = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
      setScore(percentage);
      return newAnswers;
    });
  };

  // -------------------- NEXT QUESTION / SESSION --------------------
  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion((prev) => prev + 1);
      setSelectedAnswer(null);
      setShowFeedback(false);
    } else {
      handleSessionComplete();
    }
  };

  const handleSessionComplete = async () => {
    // After questions are done, show rating/feedback instead of completion
    setShowQuestions(false);
    setShowRating(true);
  };

  // Submit rating and feedback
  const handleSubmitRating = async () => {
    if (rating === 0) {
      setErrorMessage('Please rate the story first!');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const finalScore = score; // Use question score
      
      // Submit feedback to backend
      await axios.post(`${BASE_URL}/story-feedback`, {
        rating: rating,
        comment: feedback.trim() || 'No comment provided',
        childid: child?.id || null,
        levelid: level?.levelid || level?.id || levelId,
        sessionid: session?.sessionid || session?.id || null,
      });

      // Add stars based on rating
      addStars(rating * 5);
      
      // Add activity
      addActivity({ 
        type: lessonType, 
        topic: session?.name, 
        score: finalScore, 
        timeSpent: 1 
      });
      
      // Update skill level based on question score
      updateSkillLevel(lessonType, finalScore > 80 ? 2 : 1);

      // Update progress
      const payloadLevelId = level?.levelid ?? level?.id ?? levelId;
      const payloadSessionId = session?.sessionid ?? session?.id;

      if (child?.id && payloadSessionId) {
        try {
          await updateChildProgress(Number(payloadLevelId), Number(payloadSessionId), Number(finalScore), true);
        } catch (err) {
          console.error('Error in updateChildProgress:', err);
        }
      }

      // Update session scores
      const newSessionScores = [...sessionScores, finalScore];
      setSessionScores(newSessionScores);
      setIsComplete(true);
      setShowRating(false);
      
      // Check if this was the last session
      if (sessionIndex >= sessions.length - 1) {
        const totalScore = newSessionScores.reduce((acc, s) => acc + s, 0);
        const avgScore = sessions.length ? Math.round(totalScore / sessions.length) : 0;
        setLevelScore(avgScore);
        setIsLevelComplete(true);
        setIsComplete(false);
      }
    } catch (err) {
      console.error('Error submitting rating:', err);
      setErrorMessage('Failed to submit your feedback. Please try again.');
      setIsSubmitting(false);
    }
  };

  // -------------------- VIDEO HANDLERS --------------------
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setVideoDuration(Math.floor(videoRef.current.duration));
      setVideoError(false);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && videoDuration) {
      const currentTime = Math.floor(videoRef.current.currentTime);
      const totalDuration = Math.floor(videoDuration);
      if (currentTime >= Math.floor(totalDuration * 0.95) || currentTime >= totalDuration - 1) {
        setVideoWatched(true);
      }
    }
  };

  const handleVideoEnded = () => {
    setVideoWatched(true);
  };

  const handleVideoError = (e) => {
    const currentVideoUrl = session?.video_link;
    console.warn('Video failed to load:', currentVideoUrl, e);
    setVideoError(true);
  };

  // -------------------- YOUTUBE IFRAME API --------------------
  const ensureYouTubeAPI = () =>
    new Promise((resolve, reject) => {
      if (window.YT && window.YT.Player) {
        return resolve(window.YT);
      }
      
      const existing = document.getElementById('youtube-iframe-api');
      if (existing) {
        let attempts = 0;
        const maxAttempts = 50;
        const check = setInterval(() => {
          attempts++;
          if (window.YT && window.YT.Player) {
            clearInterval(check);
            resolve(window.YT);
          } else if (attempts >= maxAttempts) {
            clearInterval(check);
            reject(new Error('YouTube API failed to load'));
          }
        }, 100);
        return;
      }
      
      const tag = document.createElement('script');
      tag.id = 'youtube-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => reject(new Error('Failed to load YouTube API script'));
      document.body.appendChild(tag);
      
      const timeout = setTimeout(() => {
        reject(new Error('YouTube API load timeout'));
      }, 10000);
      
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeout);
        resolve(window.YT);
      };
    });

  const createYouTubePlayer = async (videoId) => {
    try {
      const YT = await ensureYouTubeAPI();
      destroyYouTubePlayer();
      if (!youtubeContainerRef.current) return;
      
      await new Promise(resolve => setTimeout(resolve, 100));
      
      if (!youtubeContainerRef.current) return;
      
      youtubePlayerRef.current = new YT.Player(youtubeContainerRef.current, {
        videoId,
        events: {
          onStateChange: (event) => {
            if (event.data === 0) {
              setVideoWatched(true);
            }
          },
          onError: (event) => {
            console.error('YouTube player error:', event.data);
            setVideoError(true);
          },
        },
        playerVars: {
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
        },
      });
    } catch (err) {
      console.error('YouTube player creation failed', err);
      setVideoError(true);
    }
  };

  const destroyYouTubePlayer = () => {
    try {
      if (youtubePlayerRef.current && youtubePlayerRef.current.destroy) {
        youtubePlayerRef.current.destroy();
        youtubePlayerRef.current = null;
      }
    } catch (err) {
      // ignore
    }
  };

  useEffect(() => {
    const videoUrl = session?.video_link ?? '';
    if (!videoUrl) {
      destroyYouTubePlayer();
      return;
    }
    
    const isYouTube = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be');
    if (isYouTube) {
      let videoId = '';
      if (videoUrl.includes('youtube.com/watch?v=')) {
        videoId = videoUrl.split('watch?v=')[1].split('&')[0];
      } else if (videoUrl.includes('youtu.be/')) {
        videoId = videoUrl.split('youtu.be/')[1].split('?')[0];
      } else if (videoUrl.includes('youtube.com/embed/')) {
        videoId = videoUrl.split('embed/')[1].split('?')[0];
      }
      
      if (videoId) {
        setVideoWatched(false);
        setVideoError(false);
        createYouTubePlayer(videoId);
      }
    } else {
      destroyYouTubePlayer();
      setVideoWatched(false);
      setVideoError(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.video_link]);

  // -------------------- SESSION AUTO-ADVANCE --------------------
  useEffect(() => {
    if (isComplete && !isLevelComplete && sessionIndex < sessions.length - 1) {
      const timer = setTimeout(() => {
        setSessionIndex((prev) => prev + 1);
        setIsComplete(false);
        setShowQuestions(false);
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [isComplete, isLevelComplete, sessionIndex, sessions.length]);

  // -------------------- ERROR UI --------------------
  if (errorMessage && (!level || !session)) {
    return (
      <div className="storytelling-wrapper error-wrapper">
        <p className="error-message">{errorMessage}</p>
        <Link to="/child-dashboard" className="btn-primary">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  // -------------------- LEVEL COMPLETION UI --------------------
  if (isLevelComplete) {
    // allLevelsComplete indicates there are no more levels left in the system
    const allLevelsCompleted = allLevelsComplete;
    const pokiGamesUrl = 'https://poki.com';
    
    return (
      <div className="storytelling-wrapper result-wrapper">
        <div className="result-card" style={{
          background: allLevelsCompleted ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'white',
          color: allLevelsCompleted ? 'white' : '#1f2937',
          padding: '48px 32px',
          borderRadius: '24px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          textAlign: 'center',
          maxWidth: '600px',
          width: '100%'
        }}>
          {allLevelsCompleted ? (
            <>
              <div style={{ fontSize: '80px', marginBottom: '24px', animation: 'bounce 1s ease-in-out infinite' }}>
                🏆
              </div>
              <h2 style={{ fontSize: '36px', marginBottom: '16px', fontWeight: '700' }}>
                Amazing Achievement! 🎉
              </h2>
              <p style={{ fontSize: '20px', marginBottom: '32px', opacity: 0.95 }}>
                You've completed all levels! You're a true champion! 🌟
              </p>
              <div style={{ 
                background: 'rgba(255,255,255,0.2)', 
                padding: '24px', 
                borderRadius: '16px',
                marginBottom: '32px',
                backdropFilter: 'blur(10px)'
              }}>
                <p style={{ fontSize: '18px', marginBottom: '8px' }}>🎮 Play a reward game!</p>
                <p style={{ fontSize: '14px', opacity: 0.9 }}>You've earned it!</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', alignItems: 'center' }}>
                <button
                  onClick={() => {
                    window.open(pokiGamesUrl, '_blank');
                  }}
                  className="btn-primary"
                  style={{ 
                    minWidth: '250px',
                    padding: '16px 32px',
                    fontSize: '18px',
                    fontWeight: '600',
                    background: 'white',
                    color: '#667eea',
                    border: 'none'
                  }}
                >
                  🎮 Play Reward Game
                </button>
                <button
                  onClick={() => {
                    window.location.href = '/child-dashboard';
                  }}
                  className="btn-secondary"
                  style={{ 
                    minWidth: '250px',
                    padding: '14px 32px',
                    fontSize: '16px',
                    background: 'rgba(255,255,255,0.2)',
                    color: 'white',
                    border: '2px solid white'
                  }}
                >
                  🏠 Back to Dashboard
                </button>
              </div>
            </>
          ) : (
            <>
              <Trophy size={64} style={{ marginBottom: '24px', color: '#FFD700' }} />
              <h2 style={{ fontSize: '32px', marginBottom: '16px', fontWeight: '700' }}>
                Great Job! 🎉
              </h2>
              <p style={{ fontSize: '20px', marginBottom: '8px' }}>
                You completed the level!
              </p>
              <p style={{ fontSize: '16px', marginBottom: '32px', opacity: 0.9 }}>
                Excellent work! Keep up the great learning! 🌟
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', alignItems: 'center' }}>
                <button
                  onClick={() => {
                    window.open(pokiGamesUrl, '_blank');
                  }}
                  className="btn-primary"
                  style={{ minWidth: '200px', padding: '14px 24px', fontSize: '16px', fontWeight: '600' }}
                >
                  🎮 Play Reward Game
                </button>
                <button
                  onClick={async () => {
                    try {
                      const currentLevelId = level?.levelid ?? level?.id ?? levelId;
                      const nextLevelRes = await axios.get(`${BASE_URL}/levels/next/${currentLevelId}`);
                      const next = nextLevelRes.data;

                      // If there is no next level, mark all levels as complete and keep the child on this screen
                      if (!next) {
                        setAllLevelsComplete(true);
                        return;
                      }

                      const nextLevelId = next.levelid ?? next.id ?? currentLevelId;
                      setLevelId(nextLevelId);
                      setSessionScores([]);
                      setIsLevelComplete(false);
                      setAllLevelsComplete(false);
                      setIsComplete(false);
                      setLevelScore(0);
                      setShowQuestions(false);
                      resetSessionState();
                    } catch (err) {
                      console.error('Error loading next level:', err);
                      // If we can't find or load a next level, treat it as all levels complete
                      setAllLevelsComplete(true);
                    }
                  }}
                  className="btn-secondary"
                  style={{ minWidth: '200px', padding: '12px 24px', fontSize: '15px' }}
                >
                  Next Level
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // -------------------- RATING/FEEDBACK UI (after questions) --------------------
  if (showRating && !isComplete) {
    return (
      <div className="storytelling-wrapper">
        <div className="current-level-session">
          <h4>Level: {level?.level_order ?? level?.levelid ?? levelId}</h4>
          <h5>Story: {session?.name ?? ''}</h5>
        </div>

        <header className="lesson-header">
          <Link to="/child-dashboard" style={{ display: 'flex', alignItems: 'center' }}>
            <ArrowLeft />
          </Link>
          <div>
            <small>{lessonType}</small>
            <h4>{session?.name || 'Loading...'}</h4>
          </div>
          <span>Rate the Story</span>
        </header>

        <div className="lesson-grid">
          <div className="right-panel" style={{ width: '100%', maxWidth: '100%', margin: '0 auto' }}>
            <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
              <div className="quiz-header">
                <h2>Great Job! 🎉</h2>
                <p style={{ fontSize: '16px', color: '#6b7280', marginTop: '8px' }}>
                  You answered {score}% correctly! Now tell us what you loved about this story.
                </p>
              </div>

              {/* Star Rating */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                gap: '12px', 
                margin: '32px 0',
                flexWrap: 'wrap'
              }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setRating(star)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '8px',
                      fontSize: '48px',
                      transition: 'transform 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'scale(1.2)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    <Star
                      size={48}
                      fill={star <= rating ? '#FFD700' : 'none'}
                      color={star <= rating ? '#FFD700' : '#d1d5db'}
                      strokeWidth={star <= rating ? 0 : 2}
                    />
                  </button>
                ))}
              </div>

              {rating > 0 && (
                <p style={{ textAlign: 'center', fontSize: '18px', fontWeight: '600', color: '#7c3aed', marginBottom: '24px' }}>
                  {rating === 1 && '⭐ Not so much'}
                  {rating === 2 && '⭐⭐ A little bit'}
                  {rating === 3 && '⭐⭐⭐ It was okay'}
                  {rating === 4 && '⭐⭐⭐⭐ I liked it!'}
                  {rating === 5 && '⭐⭐⭐⭐⭐ I loved it!'}
                </p>
              )}

              {/* Feedback Text Area */}
              <div style={{ marginTop: '32px' }}>
                <label style={{ 
                  display: 'block', 
                  fontSize: '16px', 
                  fontWeight: '600', 
                  marginBottom: '12px',
                  color: '#374151'
                }}>
                  What did you love about this story? 💭
                </label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Tell us what you liked! For example: 'I loved the characters!' or 'The story was funny!'"
                  style={{
                    width: '100%',
                    minHeight: '120px',
                    padding: '16px',
                    borderRadius: '12px',
                    border: '2px solid #e5e7eb',
                    fontSize: '15px',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    boxSizing: 'border-box',
                  }}
                  maxLength={500}
                />
                <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '8px', textAlign: 'right' }}>
                  {feedback.length}/500 characters
                </p>
              </div>

              {errorMessage && (
                <div style={{
                  marginTop: '16px',
                  padding: '12px',
                  backgroundColor: '#fee',
                  color: '#c33',
                  borderRadius: '8px',
                  textAlign: 'center'
                }}>
                  {errorMessage}
                </div>
              )}

              <button
                className="btn-primary"
                onClick={handleSubmitRating}
                disabled={rating === 0 || isSubmitting}
                style={{
                  marginTop: '24px',
                  width: '100%',
                  opacity: rating === 0 || isSubmitting ? 0.5 : 1,
                  cursor: rating === 0 || isSubmitting ? 'not-allowed' : 'pointer',
                  padding: '16px',
                  fontSize: '16px',
                  fontWeight: '600'
                }}
              >
                {isSubmitting ? 'Submitting...' : 'Submit My Feedback'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------- SESSION COMPLETE UI --------------------
  if (isComplete && !isLevelComplete) {
    return (
      <div className="storytelling-wrapper result-wrapper">
        <div className="result-card">
          <Heart size={48} style={{ color: '#ec4899', marginBottom: '16px' }} />
          <h2>Thank You! 🎉</h2>
          <p>Your feedback has been saved!</p>
          <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '8px' }}>Moving to next story...</p>
        </div>
      </div>
    );
  }

  // -------------------- MAIN UI --------------------
  const videoUrl = session?.video_link;
  const isYouTube = videoUrl && (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be'));

  return (
    <div className="storytelling-wrapper">
      <div className="current-level-session">
        <h4>Level: {level?.name ?? `Level ${levelId}`}</h4>
        <h5>Session: {session?.name ?? ''}</h5>
      </div>

      <header className="lesson-header">
        <Link to="/child-dashboard" style={{ display: 'flex', alignItems: 'center' }}>
          <ArrowLeft />
        </Link>
        <div>
          <small>{lessonType}</small>
          <h4>{session?.name || 'Loading...'}</h4>
        </div>
        <span>
          {showQuestions && questions.length > 0 ? `Question ${currentQuestion + 1} of ${questions.length}` : ''}
        </span>
      </header>

      <div className="lesson-grid">
        {!showQuestions && (
          <div className="left-panel">
            <div className="card video-card">
            {videoUrl ? (
              isYouTube ? (
                <>
                  <div
                    ref={youtubeContainerRef}
                    style={{ 
                      position: 'relative', 
                      paddingBottom: '56.25%', 
                      height: 0, 
                      overflow: 'hidden',
                      borderRadius: '14px',
                      backgroundColor: '#000'
                    }}
                  >
                  </div>
                  <div style={{ marginTop: 12, textAlign: 'center', width: '100%' }}>
                    <small style={{ textAlign: 'center', display: 'block' }}>Watch the YouTube video. The session will unlock after the video finishes.</small>
                    {!videoWatched && (
                      <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center' }}>
                        <button
                          className="btn-secondary"
                          onClick={() => {
                            setVideoWatched(true);
                          }}
                        >
                          Mark as Watched (if video played)
                        </button>
                      </div>
                    )}
                    {videoWatched && (
                      <div style={{ marginTop: 8, textAlign: 'center' }}>
                        <strong>Video watched — you can start questions.</strong>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {videoError ? (
                    <div className="video-placeholder" style={{ padding: '20px', textAlign: 'center', width: '100%' }}>
                      <p style={{ color: '#c33', marginBottom: '8px', textAlign: 'center' }}>⚠️ Video could not be loaded</p>
                      <p style={{ fontSize: '12px', color: '#666', textAlign: 'center' }}>
                        The video file may not be available. You can still proceed to questions.
                      </p>
                    </div>
                  ) : (
                    <video
                      ref={videoRef}
                      width="100%"
                      style={{ borderRadius: '14px', maxHeight: '400px' }}
                      controls
                      onLoadedMetadata={handleLoadedMetadata}
                      onTimeUpdate={handleTimeUpdate}
                      onEnded={handleVideoEnded}
                      onError={handleVideoError}
                    >
                      <source src={videoUrl} type="video/mp4" />
                      <source src={videoUrl} type="video/webm" />
                      Your browser does not support the video tag.
                    </video>
                  )}
                </>
              )
            ) : (
              <div className="video-placeholder">
                <p>Video will be available here</p>
              </div>
            )}

            {!showQuestions && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', width: '100%', marginTop: '16px' }}>
                {!videoWatched && !videoError && (
                  <p style={{ fontSize: '14px', color: '#6b7280', textAlign: 'center', margin: 0 }}>
                    Please watch the video to completion to start questions
                  </p>
                )}
                <button
                  className={`btn-primary mt-4 ${(videoWatched || videoError) ? 'active' : 'inactive'}`}
                  disabled={!videoWatched && !videoError}
                  onClick={handleStartQuestions}
                  style={{
                    opacity: (videoWatched || videoError) ? 1 : 0.5,
                    cursor: (videoWatched || videoError) ? 'pointer' : 'not-allowed',
                    minWidth: '200px'
                  }}
                >
                  {videoWatched ? 'Start Questions' : videoError ? 'Start Questions (Video Error)' : 'Watch Video First'}
                </button>
              </div>
            )}

            {showQuestions && questions.length === 0 && errorMessage && (
              <div
                className="error-message"
                style={{ 
                  marginTop: '16px', 
                  padding: '12px', 
                  backgroundColor: '#fee', 
                  color: '#c33', 
                  borderRadius: '8px',
                  textAlign: 'center'
                }}
              >
                {errorMessage}
              </div>
            )}
          </div>

          <div className="card">
            <h2>Instructions</h2>
            <p>Watch the video carefully and answer all questions.</p>
          </div>
        </div>
        )}

        {showQuestions && questions.length > 0 && (
          <div className="right-panel" style={{ width: '100%', maxWidth: '100%', margin: '0 auto' }}>
            <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
              <div className="quiz-header">
                <h2>Question {currentQuestion + 1} of {questions.length}</h2>
                <span className="score-badge">Score: {score}%</span>
              </div>

              <p>{questions[currentQuestion].questiontext}</p>

              {questions[currentQuestion].options.map((opt, idx) => (
                <button
                  key={idx}
                  className={`option-btn ${selectedAnswer === idx ? 'selected' : ''}`}
                  onClick={() => !showFeedback && setSelectedAnswer(idx)}
                  disabled={showFeedback}
                >
                  {opt}
                </button>
              ))}

              {showFeedback && (
                <div className={`feedback ${answers[currentQuestion] ? 'correct' : 'wrong'}`}>
                  {answers[currentQuestion] ? <CheckCircle /> : <XCircle />}
                  <p>{questions[currentQuestion].explanation}</p>
                </div>
              )}

              {!showFeedback ? (
                <button
                  className="btn-primary"
                  onClick={handleSubmit}
                  disabled={selectedAnswer === null}
                >
                  Submit
                </button>
              ) : (
                <button className="btn-primary" onClick={handleNext}>
                  {currentQuestion < questions.length - 1 ? 'Next' : 'Complete Session'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
