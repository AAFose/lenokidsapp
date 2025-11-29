// src/views/Storytelling.jsx
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Volume2, CheckCircle, XCircle, Trophy } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import '../styles/Storytelling.css';

const questions = [
  {
    question: 'What color was the magic flower?',
    options: ['Red', 'Blue', 'Golden', 'Purple'],
    correctAnswer: 2,
    explanation: 'The story mentioned the flower had golden petals that sparkled in the sunlight.',
  },
  {
    question: "What was the girl's name in the story?",
    options: ['Rose', 'Lily', 'Daisy', 'Violet'],
    correctAnswer: 1,
    explanation: 'The main character was named Lily.',
  },
  {
    question: 'Where did Lily find the hidden path?',
    options: ['In her garden', 'Near the forest', 'Behind her house', 'At school'],
    correctAnswer: 1,
    explanation: 'Lily discovered the hidden path while exploring the forest near her home.',
  },
];

export default function Storytelling() {
  const { type } = useParams();
  const { addActivity, updateSkillLevel, addStars } = useAppContext();

  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [startTime] = useState(Date.now());

  const lessonTypes = {
    classes: 'Classes & Games',
    storytelling: 'Storytelling',
    speaking: 'Speaking',
    understanding: 'Understanding',
  };

  const handleSubmit = () => {
    setShowFeedback(true);
    const isCorrect = selectedAnswer === questions[currentQuestion].correctAnswer;

    if (isCorrect) {
      const newScore = Math.round(((correctAnswers + 1) / questions.length) * 100);
      setScore(newScore);
      setCorrectAnswers(prev => prev + 1);
      addStars(10);
    }
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setShowFeedback(false);
      setSelectedAnswer(null);
      setCurrentQuestion(prev => prev + 1);
    } else {
      const timeSpent = Math.round((Date.now() - startTime) / 60000);
      const finalScore = Math.round((correctAnswers / questions.length) * 100);

      addActivity({
        type: lessonTypes[type] || 'Storytelling',
        topic: 'Storytelling Lesson',
        score: finalScore,
        timeSpent,
      });

      updateSkillLevel('Storytelling', finalScore > 80 ? 2 : 1);
      setIsComplete(true);
    }
  };

  if (isComplete) {
    return (
      <div className="storytelling-wrapper result-wrapper">
        <div className="result-card">
          <div className="trophy">
            <Trophy size={48} />
          </div>
          <h2>Great Job!</h2>
          <p>You completed the storytelling lesson</p>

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

      {/* HEADER */}
      <header className="lesson-header">
        <Link to="/child-dashboard">
          <ArrowLeft />
        </Link>
        <div>
          <small>{lessonTypes[type]}</small>
          <h4>Storytelling Practice</h4>
        </div>
        <span>Question {currentQuestion + 1} of {questions.length}</span>
      </header>

      {/* GRID CONTENT */}
      <div className="lesson-grid">

        {/* LEFT PANEL */}
        <div className="left-panel">
          <div className="card video-card">
            <div className="video-placeholder">▶ Storytelling Video / Audio</div>
            <div className="audio-btn">
              <Volume2 /> Listen
            </div>
          </div>

          <div className="card">
            <h2>Prompt / Instructions</h2>
            <p>Listen carefully and answer the questions based on the story.</p>
            <p>Pay attention to details and the sequence of events.</p>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="right-panel">
          <div className="card">
            <div className="quiz-header">
              <h2>Question {currentQuestion + 1}</h2>
              <span className="score-badge">Score: {score}%</span>
            </div>

            <p>{questions[currentQuestion].question}</p>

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
              <div className={`feedback ${selectedAnswer === questions[currentQuestion].correctAnswer ? 'correct' : 'wrong'}`}>
                {selectedAnswer === questions[currentQuestion].correctAnswer
                  ? <CheckCircle />
                  : <XCircle />}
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

      </div>
    </div>
  );
}
