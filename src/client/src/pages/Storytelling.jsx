// src/views/Storytelling.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Volume2, CheckCircle, XCircle, Trophy } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import '../styles/Storytelling.css';
import axios from 'axios';

import { API_URL } from '../config/api';
const BASE_URL = API_URL;

export default function Storytelling() {
  const { addActivity, updateSkillLevel, addStars } = useAppContext();

  const [level, setLevel] = useState(null);
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [startTime] = useState(Date.now());
  const [showQuestions, setShowQuestions] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const lessonType = 'Classes & Games';

  // Hardcode levelId = 1
  const levelId = 1;

  useEffect(() => {
    const fetchData = async () => {
      try {
        setErrorMessage('');

        // 1️⃣ Fetch level
        const levelRes = await axios.get(`${BASE_URL}/levels/${levelId}`);
        if (!levelRes.data) throw new Error('No level found');
        setLevel(levelRes.data);

        // 2️⃣ Fetch sessions for this level
        const sessionsRes = await axios.get(`${BASE_URL}/sessions/${levelId}`);
        const sessions = sessionsRes.data;
        if (!sessions.length) throw new Error('No sessions found for this level');

        const firstSession = sessions[0];
        setSession(firstSession);

        // 3️⃣ Fetch questions for this session
        const questionsRes = await axios.get(`${BASE_URL}/questions/session/${firstSession.sessionid}`);
        let questionsData = questionsRes.data.data || [];
        questionsData = questionsData.map(q => ({
          ...q,
          options: Array.isArray(q.options) ? q.options : q.options?.split(',') || []
        }));
        if (!questionsData.length) throw new Error('No questions found for this session');

        setQuestions(questionsData);
      } catch (err) {
        console.error('Error fetching data:', err);
        setErrorMessage(err.message || 'Failed to load data');
      }
    };

    fetchData();
  }, [levelId]);

  const handleSubmit = () => {
    if (!questions.length) return;
    setShowFeedback(true);

    const correctIndex = questions[currentQuestion].correctindex;
    const isCorrect = selectedAnswer === correctIndex;
    if (isCorrect) setCorrectAnswers(prev => prev + 1);

    const newScore = Math.round(((correctAnswers + (isCorrect ? 1 : 0)) / questions.length) * 100);
    setScore(newScore);

    if (isCorrect) addStars(10);
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
      setSelectedAnswer(null);
      setShowFeedback(false);
    } else {
      const timeSpent = Math.round((Date.now() - startTime) / 60000);
      const finalScore = Math.round((correctAnswers / questions.length) * 100);

      addActivity({
        type: lessonType,
        topic: session?.name || 'Lesson',
        score: finalScore,
        timeSpent,
      });

      updateSkillLevel(lessonType, finalScore > 80 ? 2 : 1);
      setIsComplete(true);
    }
  };

  if (errorMessage) {
    return (
      <div className="storytelling-wrapper error-wrapper">
        <p className="error-message">{errorMessage}</p>
        <Link to="/child-dashboard" className="btn-primary">Back to Dashboard</Link>
      </div>
    );
  }

  if (isComplete) {
    return (
      <div className="storytelling-wrapper result-wrapper">
        <div className="result-card">
          <div className="trophy"><Trophy size={48} /></div>
          <h2>Great Job!</h2>
          <p>You completed the lesson</p>
          <div className="stats-grid">
            <div className="stat-box">{score}%<span>Score</span></div>
            <div className="stat-box">{correctAnswers}/{questions.length}<span>Correct</span></div>
            <div className="stat-box">+{correctAnswers * 10}<span>Stars</span></div>
          </div>
          <div className="actions">
            <Link to="/child-dashboard" className="btn-primary">Back to Dashboard</Link>
            <button onClick={() => window.location.reload()} className="btn-outline">Try Again</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="storytelling-wrapper">
      {/* Top section: current level and session */}
      <div className="current-level-session">
        <h4>Level: {level?.name}</h4>
        <h5>Session: {session?.name}</h5>
      </div>

      <header className="lesson-header">
        <Link to="/child-dashboard"><ArrowLeft /></Link>
        <div>
          <small>{lessonType}</small>
          <h4>{session?.name || 'Lesson'}</h4>
        </div>
        <span>Question {currentQuestion + 1} of {questions.length}</span>
      </header>

      <div className="lesson-grid">
        <div className="left-panel">
          <div className="card video-card">
            <div className="video-placeholder">
              {session ? `▶ ${session.name} Video / Audio` : 'Loading...'}
            </div>
            <div className="audio-btn"><Volume2 /> Listen</div>

            {!showQuestions && (
              <button className="btn-primary mt-4" onClick={() => setShowQuestions(true)}>
                Questions
              </button>
            )}
          </div>

          <div className="card">
            <h2>Prompt / Instructions</h2>
            <p>Listen carefully and answer the questions based on the lesson.</p>
          </div>
        </div>

        {showQuestions && questions.length > 0 && (
          <div className="right-panel">
            <div className="card">
              <div className="quiz-header">
                <h2>Question {currentQuestion + 1}</h2>
                <span className="score-badge">Score: {score}%</span>
              </div>

              <p>{questions[currentQuestion].questiontext}</p>

              {questions[currentQuestion].options?.map((opt, idx) => (
                <button
                  key={idx}
                  className={`option-btn ${selectedAnswer === idx ? 'selected' : ''}`}
                  onClick={() => !showFeedback && setSelectedAnswer(idx)}
                >
                  {opt}
                </button>
              ))}

              {showFeedback && (
                <div className={`feedback ${selectedAnswer === questions[currentQuestion].correctindex ? 'correct' : 'wrong'}`}>
                  {selectedAnswer === questions[currentQuestion].correctindex ? <CheckCircle /> : <XCircle />}
                  <p>{questions[currentQuestion].explanation}</p>
                </div>
              )}

              {!showFeedback ? (
                <button className="btn-primary" onClick={handleSubmit} disabled={selectedAnswer === null}>
                  Submit Answer
                </button>
              ) : (
                <button className="btn-primary" onClick={handleNext}>
                  {currentQuestion < questions.length - 1 ? 'Next Question' : 'Complete Lesson'}
                </button>
              )}
            </div>
          </div>
        )}

        {showQuestions && questions.length === 0 && (
          <div className="right-panel">
            <div className="card">
              <p>No questions available for this session.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
