import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Pencil, Star, Trophy, Lock, CheckCircle, TrendingUp } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import axios from 'axios';
import { API_URL } from '../config/api';
import '../styles/Handwriting.css';

const BASE_URL = API_URL;

export default function HandwritingDashboard() {
  const { child, userData } = useAppContext();

  const [levels, setLevels] = useState([]);
  const [currentLevel, setCurrentLevel] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [progress, setProgress] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Stats
  const [totalStars, setTotalStars] = useState(0);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [avgScore, setAvgScore] = useState(0);
  const [nextSession, setNextSession] = useState(null);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [child]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      // Load levels
      const levelsRes = await axios.get(`${BASE_URL}/handwriting/levels`);
      const levelsData = Array.isArray(levelsRes.data) ? levelsRes.data : [];
      console.log('📊 Handwriting levels loaded:', levelsData.length, levelsData);
      setLevels(levelsData);

      let progressData = [];
      
      // Load progress if child exists
      if (child?.id) {
        try {
          const progressRes = await axios.get(`${BASE_URL}/handwriting/progress/${child.id}`);
          progressData = Array.isArray(progressRes.data) ? progressRes.data : [];
          const progressMap = {};
          progressData.forEach(level => {
            // Handle both levelId and level_id formats
            const key = level.levelId || level.level_id;
            if (key) {
              progressMap[key] = level;
            }
          });
          setProgress(progressMap);

          // Calculate stats
          calculateStats(progressData, levelsData);
        } catch (err) {
          console.error('Error loading progress:', err);
          // Continue without progress data
          progressData = [];
        }
      } else {
        // No child - set default stats
        setTotalStars(0);
        setSessionsCompleted(0);
        setAvgScore(0);
      }

      // Determine current level (first incomplete level or last level)
      const currentLevelData = determineCurrentLevel(levelsData, progressData);
      console.log('📊 Current level determined:', currentLevelData);
      setCurrentLevel(currentLevelData);

      // Load sessions for current level
      if (currentLevelData) {
        const levelId = currentLevelData.level_id || currentLevelData.levelId || currentLevelData.id;
        console.log('📊 Loading sessions for level:', levelId);
        const sessionsRes = await axios.get(`${BASE_URL}/handwriting/sessions/${levelId}`);
        const sessionsData = Array.isArray(sessionsRes.data) ? sessionsRes.data : [];
        console.log('📊 Handwriting sessions loaded:', sessionsData.length, sessionsData);
        setSessions(sessionsData);
        
        // Find next session
        const next = findNextSession(sessionsData, currentLevelData, progressData);
        setNextSession(next);
      } else {
        console.warn('⚠️ No current level determined - levelsData:', levelsData);
        setSessions([]);
      }

      setLoading(false);
    } catch (err) {
      console.error('Error loading handwriting data:', err);
      setError('Failed to load handwriting data. Please try again.');
      setLoading(false);
    }
  };

  const calculateStats = (progressData, levelsData) => {
    let completedSessions = 0;
    let totalScore = 0;
    let scoreCount = 0;

    progressData.forEach(level => {
      completedSessions += level.completedSessions || 0;
      if (level.avgScore !== null) {
        totalScore += level.avgScore;
        scoreCount++;
      }
    });

    setSessionsCompleted(completedSessions);
    setAvgScore(scoreCount > 0 ? Math.round(totalScore / scoreCount) : 0);
    setTotalStars(userData?.stars || 0);
  };

  const determineCurrentLevel = (levelsData, progressData) => {
    // Find first level that is not complete or not all passed
    for (const level of levelsData) {
      const levelId = level.level_id || level.levelId || level.id;
      const levelProgress = progressData.find(p => {
        const pLevelId = p.levelId || p.level_id;
        return String(pLevelId) === String(levelId);
      });
      if (!levelProgress || !levelProgress.allPassed) {
        return level;
      }
    }
    // All levels complete - return last level
    return levelsData[levelsData.length - 1] || levelsData[0];
  };

  const findNextSession = (sessionsData, levelData, progressData) => {
    const levelId = levelData.level_id || levelData.levelId || levelData.id;
    const levelProgress = progressData.find(p => {
      const pLevelId = p.levelId || p.level_id;
      return String(pLevelId) === String(levelId);
    });
    if (!levelProgress) {
      // No progress - return first session
      return sessionsData[0] || null;
    }

    // Find first session without score
    for (const session of sessionsData) {
      const sessionId = session.session_id || session.sessionId || session.id;
      const sessionScore = levelProgress.sessionScores?.find(
        s => String(s.sessionId || s.session_id) === String(sessionId)
      );
      if (!sessionScore || sessionScore.score === null) {
        return session;
      }
    }

    // All sessions completed - return null
    return null;
  };

  const getSessionStatus = (session, levelProgress) => {
    if (!levelProgress || !levelProgress.sessionScores) {
      return { completed: false, score: null, locked: false };
    }

    const sessionId = session.session_id || session.sessionId || session.id;
    const sessionScore = levelProgress.sessionScores.find(
      s => String(s.sessionId || s.session_id) === String(sessionId)
    );

    return {
      completed: sessionScore && sessionScore.score !== null,
      score: sessionScore?.score || null,
      locked: false // Sessions are never locked - always allow progression
    };
  };

  if (loading) {
    return (
      <div className="hw-page">
        <div className="hw-container" style={{ textAlign: 'center', padding: '40px' }}>
          <p>Loading handwriting dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="hw-page">
        <div className="hw-container" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ color: '#ef4444' }}>{error}</p>
          <button onClick={loadData} className="primary-btn" style={{ marginTop: '16px' }}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Get level progress - handle different ID formats
  const levelId = currentLevel ? (currentLevel.level_id || currentLevel.levelId || currentLevel.id) : null;
  const levelProgress = levelId ? (progress[levelId] || progress[String(levelId)]) : null;

  return (
    <div className="hw-page">
      {/* Header */}
      <div className="hw-header">
        <div className="hw-header-content">
          <Link to="/child-dashboard" className="hw-back-link" aria-label="Back to dashboard">
            <ArrowLeft className="hw-back-icon" />
          </Link>

          <div className="hw-header-info">
            <div className="hw-header-sub">Handwriting Practice</div>
            <div className="hw-header-title">Practice Your Writing Skills</div>
          </div>

          <div className="hw-exercise-meta">
            <Star className="hw-star-icon" />
            {totalStars} stars
          </div>
        </div>
      </div>

      <main className="hw-main">
        <div className="hw-container">
          {/* Stats Cards */}
          <section className="card hw-stats-section">
            <div className="hw-stats-grid">
              <div className="hw-stat-card">
                <div className="hw-stat-icon" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                  <Trophy size={24} />
                </div>
                <div className="hw-stat-content">
                  <div className="hw-stat-value">{sessionsCompleted}</div>
                  <div className="hw-stat-label">Sessions Completed</div>
                </div>
              </div>

              <div className="hw-stat-card">
                <div className="hw-stat-icon" style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }}>
                  <TrendingUp size={24} />
                </div>
                <div className="hw-stat-content">
                  <div className="hw-stat-value">{avgScore}%</div>
                  <div className="hw-stat-label">Average Score</div>
                </div>
              </div>

              <div className="hw-stat-card">
                <div className="hw-stat-icon" style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' }}>
                  <Pencil size={24} />
                </div>
                <div className="hw-stat-content">
                  <div className="hw-stat-value">{currentLevel?.level_name || 'N/A'}</div>
                  <div className="hw-stat-label">Current Level</div>
                </div>
              </div>
            </div>
          </section>

          {/* Current Level Card */}
          {currentLevel && (
            <section className="card hw-level-card">
              <h2 className="card-title">Current Level: {currentLevel.level_name}</h2>
              {currentLevel.description && (
                <p style={{ color: '#6b7280', marginBottom: '20px' }}>{currentLevel.description}</p>
              )}

              {/* Session Progress */}
              <div className="hw-sessions-grid">
                {sessions.map((session, idx) => {
                  const status = getSessionStatus(session, levelProgress);
                  return (
                    <Link
                      key={session.session_id}
                      to={`/handwriting/${currentLevel.level_id}/${session.session_id}`}
                      className={`hw-session-card ${status.completed ? 'hw-session-completed' : ''}`}
                    >
                      <div className="hw-session-number">Session {session.session_order}</div>
                      <div className="hw-session-text">{session.expected_text}</div>
                      {status.completed ? (
                        <div className="hw-session-score">
                          <CheckCircle size={20} />
                          <span>{status.score}%</span>
                        </div>
                      ) : (
                        <div className="hw-session-start">Start →</div>
                      )}
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Next Session Card */}
          {nextSession && currentLevel && (
            <section className="card hw-next-session-card">
              <h3 className="card-title">Next Up</h3>
              <div className="hw-next-session-content">
                <div className="hw-next-session-text">
                  <div className="hw-next-label">Write:</div>
                  <div className="hw-next-text">{nextSession.expected_text}</div>
                </div>
                <Link
                  to={`/handwriting/${currentLevel.level_id}/${nextSession.session_id}`}
                  className="primary-btn"
                  style={{ minWidth: '150px' }}
                >
                  Start Session
                </Link>
              </div>
            </section>
          )}

          {/* All Levels Overview */}
          <section className="card hw-levels-overview">
            <h3 className="card-title">All Levels</h3>
            <div className="hw-levels-list">
              {levels.map((level) => {
                const levelProg = progress[level.level_id];
                const isComplete = levelProg?.allPassed || false;
                const isCurrent = currentLevel?.level_id === level.level_id;

                return (
                  <div
                    key={level.level_id}
                    className={`hw-level-item ${isCurrent ? 'hw-level-current' : ''} ${isComplete ? 'hw-level-complete' : ''}`}
                  >
                    <div className="hw-level-info">
                      <div className="hw-level-name">{level.level_name}</div>
                      <div className="hw-level-desc">{level.description || 'Practice writing'}</div>
                    </div>
                    <div className="hw-level-status">
                      {isComplete ? (
                        <CheckCircle size={20} color="#22c55e" />
                      ) : isCurrent ? (
                        <span className="hw-level-badge">Current</span>
                      ) : (
                        <Lock size={20} color="#9ca3af" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

