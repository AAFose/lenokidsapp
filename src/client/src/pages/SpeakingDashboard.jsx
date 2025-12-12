import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mic, Star, Trophy, Lock, CheckCircle } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import axios from 'axios';
import { API_URL } from '../config/api';
import '../styles/Speaking.css';

const BASE_URL = API_URL;

export default function SpeakingDashboard() {
  const { child, userData } = useAppContext();
  const navigate = useNavigate();

  const [levels, setLevels] = useState([]);
  const [progress, setProgress] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Stats
  const [totalStars, setTotalStars] = useState(0);
  const [exercisesCompleted, setExercisesCompleted] = useState(0);
  const [avgScore, setAvgScore] = useState(0);

  useEffect(() => {
    loadData();
  }, [child]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      // Load levels
      const levelsRes = await axios.get(`${BASE_URL}/speaking/levels`);
      const levelsData = Array.isArray(levelsRes.data) ? levelsRes.data : [];
      console.log('📊 Speaking levels loaded:', levelsData.length);
      setLevels(levelsData);

      // Load progress if child exists
      if (child?.id) {
        try {
          const progressRes = await axios.get(`${BASE_URL}/speaking/progress/${child.id}`);
          const progressData = Array.isArray(progressRes.data) ? progressRes.data : [];
          const progressMap = {};
          progressData.forEach(level => {
            const key = level.levelId || level.level_id;
            if (key) {
              progressMap[key] = level;
            }
          });
          setProgress(progressMap);

          // Calculate stats
          calculateStats(progressData);
        } catch (err) {
          console.error('Error loading progress:', err);
        }
      } else {
        setTotalStars(0);
        setExercisesCompleted(0);
        setAvgScore(0);
      }

      setLoading(false);
    } catch (err) {
      console.error('Error loading speaking data:', err);
      setError('Failed to load speaking data. Please try again.');
      setLoading(false);
    }
  };

  const calculateStats = (progressData) => {
    let completedExercises = 0;
    let totalScore = 0;
    let scoreCount = 0;

    progressData.forEach(level => {
      completedExercises += level.completedExercises || 0;
      if (level.avgScore !== null && level.avgScore !== undefined) {
        totalScore += level.avgScore;
        scoreCount++;
      }
    });

    setExercisesCompleted(completedExercises);
    setAvgScore(scoreCount > 0 ? Math.round(totalScore / scoreCount) : 0);
    setTotalStars(userData?.stars || 0);
  };

  const handleLevelClick = (level) => {
    // Find first incomplete exercise in this level
    const levelProgress = progress[level.level_id];
    if (levelProgress && levelProgress.exercises) {
      const incompleteExercise = levelProgress.exercises.find(e => !e.isCompleted);
      if (incompleteExercise) {
        navigate(`/speaking/${level.level_id}/${incompleteExercise.exerciseId}`);
        return;
      }
    }
    // If all exercises completed or no progress, navigate to first exercise
    navigate(`/speaking/${level.level_id}`);
  };

  const getLevelStatus = (level) => {
    const levelProgress = progress[level.level_id];
    if (!levelProgress) {
      return { isComplete: false, isLocked: false, isCurrent: true };
    }

    const isComplete = levelProgress.isComplete;
    const isCurrent = !isComplete;

    // Check if previous level is complete
    const levelOrder = level.level_order || level.levelOrder;
    const previousLevel = levels.find(l => (l.level_order || l.levelOrder) === levelOrder - 1);
    const isLocked = previousLevel ? !progress[previousLevel.level_id]?.isComplete : false;

    return { isComplete, isLocked, isCurrent };
  };

  if (loading) {
    return (
      <div className="speaking-dashboard">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div className="loading-spinner"></div>
          <p>Loading speaking lessons...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="speaking-dashboard">
      <header className="speaking-header">
        <div className="speaking-header-inner">
          <Link to="/child-dashboard" className="back-button">
            <ArrowLeft size={18} className="back-icon" />
          </Link>
          <div>
            <h1 className="speaking-title">Speaking Practice</h1>
            <p className="speaking-subtitle">Listen and practice speaking words, phrases, and sentences!</p>
          </div>
        </div>
      </header>

      {error && (
        <div className="error-message" style={{ margin: '20px', padding: '12px', background: '#fee2e2', color: '#dc2626', borderRadius: '8px' }}>
          {error}
        </div>
      )}

      <main className="speaking-main">
        {/* Stats Section */}
        <section className="speaking-stats">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: '#fef3c7' }}>
              <Star size={24} color="#d97706" />
            </div>
            <div className="stat-content">
              <div className="stat-value">{totalStars}</div>
              <div className="stat-label">Total Stars</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: '#dbeafe' }}>
              <CheckCircle size={24} color="#2563eb" />
            </div>
            <div className="stat-content">
              <div className="stat-value">{exercisesCompleted}</div>
              <div className="stat-label">Exercises Completed</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: '#fce7f3' }}>
              <Trophy size={24} color="#be185d" />
            </div>
            <div className="stat-content">
              <div className="stat-value">{avgScore}%</div>
              <div className="stat-label">Average Score</div>
            </div>
          </div>
        </section>

        {/* Levels Section */}
        <section className="speaking-levels">
          <h2 className="section-title">Speaking Levels</h2>
          <div className="levels-grid">
            {levels.map((level) => {
              const { isComplete, isLocked, isCurrent } = getLevelStatus(level);
              const levelProgress = progress[level.level_id];

              return (
                <div
                  key={level.level_id}
                  className={`level-card ${isCurrent ? 'level-current' : ''} ${isComplete ? 'level-complete' : ''} ${isLocked ? 'level-locked' : ''}`}
                  onClick={() => !isLocked && handleLevelClick(level)}
                  style={{ cursor: isLocked ? 'not-allowed' : 'pointer' }}
                >
                  <div className="level-header">
                    <div className="level-icon">
                      {isComplete ? (
                        <CheckCircle size={32} color="#22c55e" />
                      ) : isLocked ? (
                        <Lock size={32} color="#9ca3af" />
                      ) : (
                        <Mic size={32} color="#f97316" />
                      )}
                    </div>
                    <div className="level-info">
                      <h3 className="level-name">{level.level_name || level.levelName}</h3>
                      <p className="level-topic">{level.topic}</p>
                    </div>
                  </div>
                  <div className="level-progress">
                    {levelProgress ? (
                      <>
                        <div className="progress-bar">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${(levelProgress.completedExercises / levelProgress.totalExercises) * 100}%`
                            }}
                          ></div>
                        </div>
                        <span className="progress-text">
                          {levelProgress.completedExercises} / {levelProgress.totalExercises} exercises
                        </span>
                      </>
                    ) : (
                      <span className="progress-text">Not started</span>
                    )}
                  </div>
                  {isComplete && (
                    <div className="level-badge">
                      <CheckCircle size={16} color="#22c55e" />
                      Complete
                    </div>
                  )}
                  {isLocked && (
                    <div className="level-badge locked">
                      <Lock size={16} color="#9ca3af" />
                      Locked
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

