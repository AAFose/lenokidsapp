import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, Trophy } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import '../styles/Storytelling.css';
import axios from 'axios';

import { API_URL } from '../config/api';
const BASE_URL = API_URL;

export default function ClassesGames() {
  const {
    addActivity,
    updateSkillLevel,
    addStars,
    child,
    progress,
    updateChildProgress,
  } = useAppContext();

  // -------------------- STATE --------------------
  const [levelId, setLevelId] = useState(1);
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
  const [sessionUnlockGame, setSessionUnlockGame] = useState(false); // Track if current session unlocks game
  const [sessionCanProgress, setSessionCanProgress] = useState(false); // Track if current session allows progression

  // VIDEO STATE
  const [videoWatched, setVideoWatched] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef(null);
  const youtubePlayerRef = useRef(null);
  const youtubeContainerRef = useRef(null);

  const lessonType = 'Classes & Games';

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
    
    // cleanup possible player when switching levels/sessions
    return () => {
      isMounted = false;
      destroyYouTubePlayer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelId]);

  // -------------------- LOAD SESSION --------------------
  useEffect(() => {
    if (!sessions || sessions.length === 0) return;
    
    // Ensure sessionIndex is within bounds
    const validIndex = Math.max(0, Math.min(sessionIndex, sessions.length - 1));
    if (validIndex !== sessionIndex) {
      console.warn(`⚠️ Session index ${sessionIndex} out of bounds, using ${validIndex}`);
      setSessionIndex(validIndex);
      return;
    }
    
    resetSessionState();
    destroyYouTubePlayer();
    const newSession = sessions[sessionIndex];
    console.log('📊 Loading session at index:', sessionIndex, 'Session:', { 
      sessionid: newSession?.sessionid || newSession?.id, 
      session_order: newSession?.session_order,
      name: newSession?.name 
    });
    setSession(newSession);
    // Note: we do not auto-load questions. User must click Start Questions.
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
    setErrorMessage(''); // Clear any previous error messages
    setSessionUnlockGame(false);
    setSessionCanProgress(false);
  };

  const loadLevel = async (id) => {
    try {
      setErrorMessage('');
      setLevel(null);
      setSessions([]);
      setSession(null);
      resetSessionState(); // Reset all session state when loading new level
      
      const levelRes = await axios.get(`${BASE_URL}/levels/${id}`);
      if (!levelRes.data) {
        // Level doesn't exist - user has completed all levels
        // Set a special state to show completion screen
        setIsLevelComplete(true);
        setLevelScore(100); // Perfect score for completion
        setErrorMessage(''); // Clear error message
        return;
      }
      setLevel(levelRes.data);

      const sessionRes = await axios.get(`${BASE_URL}/sessions/${id}`);
      if (!sessionRes.data || sessionRes.data.length === 0) {
        // Level exists but has no sessions - this is a data issue, not completion
        setErrorMessage('This level has no sessions available. Please try another level.');
        return;
      }

      // Sort sessions by session_order to ensure correct order
      const sortedSessions = [...sessionRes.data].sort((a, b) => {
        const orderA = a.session_order !== undefined && a.session_order !== null ? Number(a.session_order) : 999;
        const orderB = b.session_order !== undefined && b.session_order !== null ? Number(b.session_order) : 999;
        return orderA - orderB;
      });
      
      console.log('📊 Sessions loaded:', sortedSessions.length, sortedSessions.map(s => ({ 
        sessionid: s.sessionid || s.id, 
        session_order: s.session_order, 
        name: s.name 
      })));
      
      setSessions(sortedSessions);
      setSessionIndex(0); // Always start at first session (index 0)
      setSessionScores([]);
      setIsLevelComplete(false);
      setLevelScore(0);
      setErrorMessage(''); // Clear any previous errors
    } catch (err) {
      console.error('loadLevel error:', err);
      if (err.response?.status === 404) {
        // All levels completed - show completion screen
        setIsLevelComplete(true);
        setLevelScore(100);
        setErrorMessage('');
      } else if (err.response?.status >= 500) {
        setErrorMessage('Server error. Please try again later.');
      } else {
        setErrorMessage('Failed to load level. Please try again later.');
      }
    }
  };

  // load questions (used by Start Questions click)
  const loadQuestions = async (sessionId) => {
    try {
      setErrorMessage('');
      console.log('📊 Loading questions for sessionId:', sessionId, 'URL:', `${BASE_URL}/questions/session/${sessionId}`);
      const qRes = await axios.get(`${BASE_URL}/questions/session/${sessionId}`);
      console.log('📊 Questions API response:', qRes.data);
      
      // Handle both response formats: { data: [...] } or direct array
      let data = Array.isArray(qRes.data) ? qRes.data : (qRes.data?.data ?? qRes.data ?? []);

      console.log('📊 Processed questions data:', data.length, 'questions');
      
      if (!data || data.length === 0) {
        console.warn('⚠️ No questions found for session:', sessionId);
        setErrorMessage('No questions found for this session');
        setQuestions([]);
        setAnswers([]);
        return [];
      }

      data = data.map((q) => {
        // Handle options - could be array, JSON string, or comma-separated string
        let optionsArray = [];
        if (Array.isArray(q.options)) {
          optionsArray = q.options;
        } else if (typeof q.options === 'string') {
          try {
            // Try parsing as JSON first
            const parsed = JSON.parse(q.options);
            optionsArray = Array.isArray(parsed) ? parsed : q.options.split(',').map(s => s.trim());
          } catch {
            // If not JSON, treat as comma-separated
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
    setShowQuestions(false); // hide while loading
    setQuestions([]); // Clear previous questions
    
    // Try multiple field names for sessionId
    const sessionId = session?.sessionid ?? session?.sessionId ?? session?.id;
    console.log('📊 Starting questions for session:', { 
      session, 
      sessionId, 
      sessionid: session?.sessionid, 
      sessionId_field: session?.sessionId,
      id: session?.id 
    });
    
    if (!sessionId) {
      console.error('❌ No sessionId found in session object:', session);
      setErrorMessage('Invalid session. Please try again.');
      setShowQuestions(false);
      return;
    }
    
    try {
      const data = await loadQuestions(sessionId);
      console.log('📊 Questions loaded:', data?.length || 0, 'questions');
      if (data && data.length > 0) {
        setShowQuestions(true);
        setErrorMessage(''); // Clear any errors
        // Scroll to questions if on mobile
        setTimeout(() => {
          const questionsPanel = document.querySelector('.right-panel');
          if (questionsPanel) {
            questionsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      } else {
        setShowQuestions(false);
        console.warn('⚠️ No questions found for session:', sessionId);
        // Error message is already set by loadQuestions
      }
    } catch (err) {
      console.error('❌ Error starting questions:', err);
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
    const finalScore = score; // Use current score which is already calculated
    
    // Calculate unlockGame (85% rule) for current session
    const unlockGame = finalScore >= 85;
    
    // Store flag for current session (game unlock only)
    setSessionUnlockGame(unlockGame);
    
    addActivity({ type: lessonType, topic: session?.name, score: finalScore, timeSpent: 1 });
    updateSkillLevel(lessonType, finalScore > 80 ? 2 : 1);

    const payloadLevelId = level?.levelid ?? level?.id ?? levelId;
    const payloadSessionId = session?.sessionid ?? session?.id;

    if (child?.id && payloadSessionId) {
      try {
        // Always save progress, regardless of score (sessions always allow progression)
        await updateChildProgress(Number(payloadLevelId), Number(payloadSessionId), Number(finalScore), true);
      } catch (err) {
        console.error('Error in updateChildProgress:', err);
      }
    }

    // Update session scores - always add the score
    const newSessionScores = [...sessionScores, finalScore];
    setSessionScores(newSessionScores);
    
    // Always mark session as complete and allow progression to next session
    setIsComplete(true);
    setShowQuestions(false);
    
    // Check if this was the last session - if so, calculate level score and check 50% rule
    if (sessionIndex >= sessions.length - 1) {
      const totalScore = newSessionScores.reduce((acc, s) => acc + s, 0);
      const avgScore = sessions.length ? Math.round(totalScore / sessions.length) : 0;
      setLevelScore(avgScore);
      
      // Check if level score >= 50% (canProgress rule)
      const canProgress = avgScore >= 50;
      setSessionCanProgress(canProgress);
      
      if (canProgress) {
        // Level passed - show level complete screen
        setIsLevelComplete(true);
        setIsComplete(false); // Don't show session complete screen, go straight to level complete
      } else {
        // Level failed (< 50%) - restart from session 1
        setIsLevelComplete(true);
        setIsComplete(false);
        setShowQuestions(false);
        // Reset to session 1 will happen in the level complete UI
      }
    }
    // Auto-advance to next session is handled by useEffect hook below
  };

  // -------------------- VIDEO HANDLERS --------------------
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setVideoDuration(Math.floor(videoRef.current.duration));
      setVideoError(false); // Clear error if video loads successfully
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && videoDuration) {
      const currentTime = Math.floor(videoRef.current.currentTime);
      const totalDuration = Math.floor(videoDuration);
      // Mark as watched when 95% complete or when video ends
      if (currentTime >= Math.floor(totalDuration * 0.95) || currentTime >= totalDuration - 1) {
        setVideoWatched(true);
      }
    }
  };

  const handleVideoEnded = () => {
    // Mark video as watched when it ends
    setVideoWatched(true);
  };

  const handleVideoError = (e) => {
    const currentVideoUrl = session?.video_link;
    console.warn('Video failed to load:', currentVideoUrl, e);
    setVideoError(true);
    // Don't prevent user from starting questions if video fails
    // They can still proceed
  };

  // -------------------- YOUTUBE IFRAME API --------------------
  const ensureYouTubeAPI = () =>
    new Promise((resolve, reject) => {
      if (window.YT && window.YT.Player) {
        return resolve(window.YT);
      }
      
      const existing = document.getElementById('youtube-iframe-api');
      if (existing) {
        // wait for it to become ready
        let attempts = 0;
        const maxAttempts = 50; // 5 seconds max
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
      
      // Small delay to ensure container is ready
      await new Promise(resolve => setTimeout(resolve, 100));
      
      if (!youtubeContainerRef.current) return;
      
      youtubePlayerRef.current = new YT.Player(youtubeContainerRef.current, {
        videoId,
        events: {
          onStateChange: (event) => {
            // 0 means ended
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

  // If you switch sessions or session.video_link changes, prepare YouTube player accordingly
  useEffect(() => {
    const videoUrl = session?.video_link ?? '';
    if (!videoUrl) {
      destroyYouTubePlayer();
      return;
    }
    
    const isYouTube = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be');
    if (isYouTube) {
      // extract id
      let videoId = '';
      if (videoUrl.includes('youtube.com/watch?v=')) {
        videoId = videoUrl.split('watch?v=')[1].split('&')[0];
      } else if (videoUrl.includes('youtu.be/')) {
        videoId = videoUrl.split('youtu.be/')[1].split('?')[0];
      } else if (videoUrl.includes('youtube.com/embed/')) {
        videoId = videoUrl.split('embed/')[1].split('?')[0];
      }
      
      if (videoId) {
        // Reset video watched state for new video
        setVideoWatched(false);
        setVideoError(false);
        // create player but do not mark watched until it finishes (onStateChange will handle)
        createYouTubePlayer(videoId);
      }
    } else {
      // Azure or regular video - clean YouTube player if switching from YouTube
      destroyYouTubePlayer();
      setVideoWatched(false);
      setVideoError(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.video_link]);

  // -------------------- SESSION AUTO-ADVANCE --------------------
  // Auto-advance after session completion - show brief message then move to next session
  useEffect(() => {
    if (isComplete && !isLevelComplete && sessionIndex < sessions.length - 1) {
      const timer = setTimeout(() => {
        // Move to next session
        setSessionIndex((prev) => prev + 1);
        setIsComplete(false);
        setShowQuestions(false);
      }, 2000); // 2 second delay to show completion message

      return () => clearTimeout(timer);
    }
  }, [isComplete, isLevelComplete, sessionIndex, sessions.length]);

  // -------------------- ERROR UI --------------------
  // Only show full error page for level/session loading errors, not question loading errors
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
    // Calculate flags: unlockGame (85% rule) and canProgress (50% rule)
    const unlockGame = levelScore >= 85;
    const canProgress = levelScore >= 50;
    const allLevelsCompleted = levelScore === 100 && !level; // Special case: all levels done
    const pokiGamesUrl = 'https://poki.com'; // Poki games URL
    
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
          ) : canProgress ? (
            <>
              <Trophy size={64} style={{ marginBottom: '24px', color: '#FFD700' }} />
              <h2 style={{ fontSize: '32px', marginBottom: '16px', fontWeight: '700' }}>
                {unlockGame ? 'Congratulations! 🎉' : 'Good Job! 👍'}
              </h2>
              <p style={{ fontSize: '20px', marginBottom: '8px' }}>
                You scored <strong style={{ fontSize: '24px' }}>{levelScore}%</strong>!
              </p>
              <p style={{ fontSize: '16px', marginBottom: '32px', opacity: 0.9 }}>
                {unlockGame 
                  ? 'Excellent work! You\'ve mastered this level! 🌟'
                  : 'You can progress to the next level! Keep practicing to unlock the game! 💪'}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', alignItems: 'center' }}>
                {unlockGame && (
                  <button
                    onClick={() => {
                      window.open(pokiGamesUrl, '_blank');
                    }}
                    className="btn-primary"
                    style={{ minWidth: '200px', padding: '14px 24px', fontSize: '16px', fontWeight: '600' }}
                  >
                    🎮 Play Reward Game
                  </button>
                )}
                <button
                  onClick={async () => {
                    try {
                      // Try to get next level from API
                      const currentLevelId = level?.levelid ?? level?.id ?? levelId;
                      const nextLevelRes = await axios.get(`${BASE_URL}/levels/next/${currentLevelId}`);
                      
                      if (nextLevelRes.data && nextLevelRes.data.levelid) {
                        // Next level exists - load it
                        // Handle both string and number formats
                        const levelIdValue = nextLevelRes.data.levelid;
                        const nextLevelId = typeof levelIdValue === 'string' 
                          ? (parseInt(levelIdValue.replace('level_', '')) || parseInt(levelIdValue) || (levelId + 1))
                          : (levelIdValue || (levelId + 1));
                        setLevelId(nextLevelId);
                      } else {
                        // No next level - increment manually
                        setLevelId(levelId + 1);
                      }
                      
                      setSessionScores([]);
                      setIsLevelComplete(false);
                      setIsComplete(false);
                      setLevelScore(0);
                      setShowQuestions(false);
                      resetSessionState();
                      // loadLevel will be called automatically via useEffect
                    } catch (err) {
                      console.error('Error loading next level:', err);
                      // Fallback to manual increment
                      setLevelId(levelId + 1);
                      setSessionScores([]);
                      setIsLevelComplete(false);
                      setIsComplete(false);
                      setLevelScore(0);
                      setShowQuestions(false);
                      resetSessionState();
                    }
                  }}
                  className="btn-secondary"
                  style={{ minWidth: '200px', padding: '12px 24px', fontSize: '15px' }}
                >
                  Next Level
                </button>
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
                You need 50% to progress to the next level. Don't give up! Try again to improve your score. 💪
              </p>
              <button
                onClick={() => {
                  // Restart from session 1 of this level
                  setSessionIndex(0);
                  setShowQuestions(false);
                  setSessionScores([]);
                  setIsLevelComplete(false);
                  setIsComplete(false);
                  setLevelScore(0);
                  setSessionUnlockGame(false);
                  setSessionCanProgress(false);
                  resetSessionState();
                }}
                className="btn-primary"
                style={{ minWidth: '200px', padding: '14px 24px', fontSize: '16px', fontWeight: '600' }}
              >
                Retry Level
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // -------------------- SESSION COMPLETE UI --------------------
  if (isComplete && !isLevelComplete) {
    return (
      <div className="storytelling-wrapper result-wrapper">
        <div className="result-card">
          <Trophy size={48} />
          <h2>Session Complete! 🎉</h2>
          {sessionUnlockGame && (
            <div style={{ marginTop: '16px', marginBottom: '16px' }}>
              <button
                onClick={() => {
                  window.open('https://poki.com', '_blank');
                }}
                className="btn-primary"
                style={{ minWidth: '200px', padding: '14px 24px', fontSize: '16px', fontWeight: '600' }}
              >
                🎮 Play Reward Game
              </button>
            </div>
          )}
          <p>Moving to next session...</p>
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
        <h4>Level: {level?.level_order ?? level?.levelid ?? levelId}</h4>
        <h5>Session: {session?.session_order ?? (sessionIndex + 1)}</h5>
      </div>

      <header className="lesson-header">
        <Link to="/child-dashboard" style={{ display: 'flex', alignItems: 'center' }}>
          <ArrowLeft />
        </Link>
        <div>
          <small>{lessonType}</small>
          <h4>Session {session?.session_order ?? (sessionIndex + 1)}</h4>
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
                    {/* The YouTube player will replace this div */}
                  </div>
                  <div style={{ marginTop: 12, textAlign: 'center', width: '100%' }}>
                    <small style={{ textAlign: 'center', display: 'block' }}>Watch the YouTube video. The session will unlock after the video finishes.</small>
                    {!videoWatched && (
                      <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center' }}>
                        <button
                          className="btn-secondary"
                          onClick={() => {
                            // fallback: allow manual marking if YouTube API failed or blocked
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
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', width: '100%' }}>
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
                  key={`${currentQuestion}-${idx}-${opt}`}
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