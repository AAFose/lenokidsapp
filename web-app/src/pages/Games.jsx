import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, Trophy } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import '../styles/Storytelling.css';
import axios from 'axios';

// Temporary local video for frontend testing
import TestingVideo from '../videos/TestingVideo.mp4';

const BASE_URL = 'http://localhost:5000/api';

export default function Storytelling() {
  const { addActivity, updateSkillLevel, addStars, child, progress, updateChildProgress } = useAppContext();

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

  const lessonType = 'Classes & Games';

  // -------------------- LOAD LEVEL --------------------
  useEffect(() => {
    loadLevel(levelId);
  }, [levelId]);

  // -------------------- LOAD SESSION --------------------
  useEffect(() => {
    if (sessions.length) {
      setCurrentQuestion(0);
      setSelectedAnswer(null);
      setShowFeedback(false);
      setScore(0);
      setShowQuestions(false);
      setIsComplete(false);

      const newSession = sessions[sessionIndex];
      setSession(newSession);
      loadQuestions(newSession.sessionid);
    }
  }, [sessionIndex, sessions]);

  const loadLevel = async (id) => {
    try {
      setErrorMessage('');
      const levelRes = await axios.get(`${BASE_URL}/levels/${id}`);
      setLevel(levelRes.data);

      const sessionRes = await axios.get(`${BASE_URL}/sessions/${id}`);
      if (!sessionRes.data.length) throw new Error('No sessions found for this level');

      setSessions(sessionRes.data);
      setSessionIndex(0);
      setSessionScores([]);
    } catch (err) {
      console.error(err);
      setErrorMessage('No more levels available. You completed everything 🎉');
    }
  };

  const loadQuestions = async (sessionId) => {
    try {
      const qRes = await axios.get(`${BASE_URL}/questions/session/${sessionId}`);
      let data = qRes.data.data || [];
      data = data.map(q => ({
        ...q,
        options: Array.isArray(q.options) ? q.options : q.options?.split(',') || []
      }));

      setQuestions(data);
      setAnswers(new Array(data.length).fill(false));
      setCurrentQuestion(0);
      setSelectedAnswer(null);
      setScore(0);
      setShowQuestions(false);
      setShowFeedback(false);
      setIsComplete(false);
    } catch (err) {
      console.error(err);
      setErrorMessage('No questions found for this session');
    }
  };

  // -------------------- SUBMIT ANSWER --------------------
  const handleSubmit = () => {
    setShowFeedback(true);
    const correctIndex = questions[currentQuestion].correctindex;
    const isCorrect = selectedAnswer === correctIndex;

    if (isCorrect) addStars(10);

    setAnswers(prev => {
      const newAnswers = [...prev];
      newAnswers[currentQuestion] = isCorrect;
      const correctCount = newAnswers.filter(a => a).length;
      const percentage = Math.round((correctCount / questions.length) * 100);
      setScore(percentage);
      return newAnswers;
    });
  };

  // -------------------- NEXT QUESTION / SESSION --------------------
  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
      setSelectedAnswer(null);
      setShowFeedback(false);
    } else {
      handleSessionComplete();
    }
  };

  const handleSessionComplete = async () => {
    addActivity({ type: lessonType, topic: session?.name, score, timeSpent: 1 });
    updateSkillLevel(lessonType, score > 80 ? 2 : 1);

    // -------------------- Update child progress --------------------
    if (child?.id) {
      await updateChildProgress(levelId, session.sessionid, score, true);
    }

    setSessionScores(prev => [...prev, score]);

    if (sessionIndex < sessions.length - 1) {
      setSessionIndex(prev => prev + 1);
    } else {
      const totalScore = [...sessionScores, score].reduce((acc, s) => acc + s, 0);
      const avgScore = Math.round(totalScore / sessions.length);
      setLevelScore(avgScore);
      setIsLevelComplete(true);
    }

    setIsComplete(true);
    setShowQuestions(false);
  };

  // -------------------- ERROR UI --------------------
  if (errorMessage) {
    return (
      <div className="storytelling-wrapper error-wrapper">
        <p className="error-message">{errorMessage}</p>
        <Link to="/child-dashboard" className="btn-primary">Back to Dashboard</Link>
      </div>
    );
  }

  // -------------------- LEVEL COMPLETION UI --------------------
  if (isLevelComplete) {
    const passed = levelScore >= 30;
    return (
      <div className="storytelling-wrapper result-wrapper">
        <div className="result-card">
          <Trophy size={48} />
          {passed ? (
            <>
              <h2>Congratulations! 🎉</h2>
              <p>You scored {levelScore}% and can move to the next level.</p>
              <button
                onClick={() => {
                  setLevelId(prev => prev + 1);
                  setSessionScores([]);
                  setIsLevelComplete(false);
                  setIsComplete(false);
                }}
                className="btn-primary"
              >
                Next Level
              </button>
            </>
          ) : (
            <>
              <h2>Keep Trying! 😅</h2>
              <p>You scored {levelScore}%. Try the level again to improve your score.</p>
              <button
                onClick={() => {
                  setSessionIndex(0);
                  setShowQuestions(false);
                  setSessionScores([]);
                  setIsLevelComplete(false);
                  setIsComplete(false);
                }}
                className="btn-primary"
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
  if (isComplete) {
    return (
      <div className="storytelling-wrapper result-wrapper">
        <div className="result-card">
          <Trophy size={48} />
          <h2>Session Complete!</h2>
          <p>Moving to next lesson...</p>
          <button
            onClick={() => {
              setIsComplete(false);
              setShowQuestions(false);
            }}
            className="btn-primary"
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  // -------------------- MAIN UI --------------------
  return (
    <div className="storytelling-wrapper">
      <div className="current-level-session">
        <h4>Level: {level?.name}</h4>
        <h5>Session: {session?.name}</h5>
      </div>

      <header className="lesson-header">
        <Link to="/child-dashboard"><ArrowLeft /></Link>
        <div>
          <small>{lessonType}</small>
          <h4>{session?.name}</h4>
        </div>
        <span>Question {currentQuestion + 1} of {questions.length}</span>
      </header>

      <div className="lesson-grid">
        <div className="left-panel">
          <div className="card video-card">
            <video width="100%" height="220" controls>
              <source src={TestingVideo} type="video/mp4" />
              Your browser does not support the video tag.
            </video>

            {!showQuestions && (
              <button className="btn-primary mt-4" onClick={() => setShowQuestions(true)}>
                Start Questions
              </button>
            )}
          </div>

          <div className="card">
            <h2>Instructions</h2>
            <p>Watch the video carefully and answer all questions.</p>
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

              {questions[currentQuestion].options.map((opt, idx) => (
                <button
                  key={idx}
                  className={`option-btn ${selectedAnswer === idx ? 'selected' : ''}`}
                  onClick={() => !showFeedback && setSelectedAnswer(idx)}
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
