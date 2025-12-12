import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, ChevronRight, Trophy } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import axios from 'axios';
import { API_URL } from '../config/api';
import '../styles/Understanding.css';

const BASE_URL = API_URL;

export default function UnderstandingSession() {
  const navigate = useNavigate();
  const { levelId, videoId } = useParams();
  const { addActivity, updateSkillLevel, addStars, child } = useAppContext();

  const [level, setLevel] = useState(null);
  const [video, setVideo] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Video state
  const [videoWatched, setVideoWatched] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);

  // Question state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [answers, setAnswers] = useState([]); // Track all answers
  const [quizComplete, setQuizComplete] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    loadSessionData();
  }, [levelId, videoId]);

  const loadSessionData = async () => {
    try {
      setLoading(true);
      setError('');

      // Load level
      const levelsRes = await axios.get(`${BASE_URL}/understanding/levels`);
      const currentLevel = levelsRes.data.find(l => l.level_id === parseInt(levelId));
      if (!currentLevel) {
        setError('Level not found');
        setLoading(false);
        return;
      }
      setLevel(currentLevel);

      // Load videos for this level
      const videosRes = await axios.get(`${BASE_URL}/understanding/levels/${levelId}/videos`);
      setVideos(videosRes.data || []);

      // Find current video
      let currentVideo;
      if (videoId) {
        currentVideo = videosRes.data.find(v => v.video_id === parseInt(videoId));
      } else {
        currentVideo = videosRes.data[0];
      }

      if (!currentVideo) {
        setError('Video not found');
        setLoading(false);
        return;
      }
      setVideo(currentVideo);

      // Load questions for this video
      const questionsRes = await axios.get(`${BASE_URL}/understanding/videos/${currentVideo.video_id}/questions`);
      setQuestions(questionsRes.data || []);

      setLoading(false);
    } catch (err) {
      console.error('Error loading session data:', err);
      setError('Failed to load session. Please try again.');
      setLoading(false);
    }
  };

  const handleVideoProgress = (event) => {
    if (event.target && event.target.readyState >= 2) {
      const videoElement = event.target;
      const progress = (videoElement.currentTime / videoElement.duration) * 100;
      setVideoProgress(progress);

      // Mark as watched when 80% complete
      if (progress >= 80 && !videoWatched) {
        setVideoWatched(true);
      }
    }
  };

  const handleAnswerSelect = (answer) => {
    if (showFeedback || quizComplete) return;
    setSelectedAnswer(answer);
  };

  const handleSubmitAnswer = () => {
    if (!selectedAnswer) return;

    const currentQuestion = questions[currentQuestionIndex];
    const correct = selectedAnswer.toLowerCase().trim() === (currentQuestion.correct_answer || currentQuestion.correctAnswer).toLowerCase().trim();
    
    setIsCorrect(correct);
    setShowFeedback(true);

    // Track answer
    const answerData = {
      questionId: currentQuestion.question_id,
      selectedAnswer,
      correct,
      questionText: currentQuestion.question_text || currentQuestion.questionText
    };
    setAnswers([...answers, answerData]);

    if (correct) {
      addStars(3);
      updateSkillLevel('Understanding', 2);
    } else {
      updateSkillLevel('Understanding', -1);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer('');
      setShowFeedback(false);
    } else {
      // Quiz complete
      const correctCount = answers.filter(a => a.correct).length + (isCorrect ? 1 : 0);
      const finalScore = Math.round((correctCount / questions.length) * 100);
      setScore(finalScore);
      setQuizComplete(true);

      // Record progress
      recordProgress(finalScore);
    }
  };

  const recordProgress = async (finalScore) => {
    try {
      if (!child?.id || !video?.video_id) return;

      await axios.post(`${BASE_URL}/understanding/reports`, {
        childphonenumber: child.phonenumber || child.phone,
        childId: child.id,
        videoId: video.video_id,
        levelId: level.level_id,
        score: finalScore,
        totalQuestions: questions.length,
        correctAnswers: answers.filter(a => a.correct).length + (isCorrect ? 1 : 0),
        completed: true
      });

      addActivity('Understanding', `Completed ${level.topic} video with ${finalScore}% score`);
    } catch (err) {
      console.error('Error recording progress:', err);
    }
  };

  const handleNextVideo = () => {
    const currentIndex = videos.findIndex(v => v.video_id === video.video_id);
    if (currentIndex < videos.length - 1) {
      const nextVideo = videos[currentIndex + 1];
      navigate(`/understanding/${levelId}/${nextVideo.video_id}`);
    } else {
      // Return to dashboard
      navigate('/understanding');
    }
  };

  const handleBackToDashboard = () => {
    navigate('/understanding');
  };

  if (loading) {
    return (
      <div className="understanding-session">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div className="loading-spinner"></div>
          <p>Loading lesson...</p>
        </div>
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="understanding-session">
        <header className="session-header">
          <Link to="/understanding" className="back-button">
            <ArrowLeft size={20} /> Back to Dashboard
          </Link>
        </header>
        <div className="error-message">{error || 'Video not found'}</div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const videoUrl = video.video_url || video.videoUrl;

  return (
    <div className="understanding-session">
      <header className="session-header">
        <div className="session-header-inner">
          <button onClick={handleBackToDashboard} className="back-button">
            <ArrowLeft size={18} className="back-icon" />
          </button>
          <div style={{ flex: 1 }}>
            <h1 className="session-title">{video.title}</h1>
            <div className="session-progress">
              {questions.length > 0 && (
                <span>
                  Question {currentQuestionIndex + 1} / {questions.length}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="session-main">
        {/* Video Section */}
        {!videoWatched && (
          <section className="video-section">
            <h2 className="section-title">Watch the Teaching Video</h2>
            <div className="video-container">
              {videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be') ? (
                <iframe
                  src={videoUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                  title={video.title}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="video-iframe"
                  onLoad={(e) => {
                    // YouTube iframe doesn't support progress events, so we'll assume watched after some time
                    setTimeout(() => setVideoWatched(true), 30000); // 30 seconds
                  }}
                />
              ) : (
                <video
                  controls
                  className="video-player"
                  onTimeUpdate={handleVideoProgress}
                  onEnded={() => setVideoWatched(true)}
                >
                  <source src={videoUrl} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              )}
            </div>
            {!videoWatched && (
              <p className="video-hint">Please watch the video before answering questions</p>
            )}
          </section>
        )}

        {/* Questions Section */}
        {videoWatched && questions.length > 0 && !quizComplete && (
          <section className="questions-section">
            <h2 className="section-title">Answer the Questions</h2>
            <div className="question-card">
              <div className="question-header">
                <span className="question-number">Question {currentQuestionIndex + 1} of {questions.length}</span>
              </div>
              <p className="question-text">{currentQuestion.question_text || currentQuestion.questionText}</p>
              
              <div className="options-list">
                {(currentQuestion.options || []).map((option, index) => (
                  <button
                    key={index}
                    className={`option-button ${selectedAnswer === option ? 'selected' : ''} ${showFeedback && option === (currentQuestion.correct_answer || currentQuestion.correctAnswer) ? 'correct' : ''} ${showFeedback && selectedAnswer === option && !isCorrect ? 'incorrect' : ''}`}
                    onClick={() => handleAnswerSelect(option)}
                    disabled={showFeedback}
                  >
                    {option}
                  </button>
                ))}
              </div>

              {showFeedback && (
                <div className={`feedback ${isCorrect ? 'feedback-correct' : 'feedback-incorrect'}`}>
                  <div className="feedback-icon">
                    {isCorrect ? <CheckCircle size={24} /> : <XCircle size={24} />}
                  </div>
                  <div className="feedback-content">
                    <p className="feedback-text">
                      {isCorrect ? 'Correct!' : `Incorrect. The correct answer is: ${currentQuestion.correct_answer || currentQuestion.correctAnswer}`}
                    </p>
                    {currentQuestion.explanation && (
                      <p className="feedback-explanation">{currentQuestion.explanation}</p>
                    )}
                  </div>
                  <button className="next-button" onClick={handleNextQuestion}>
                    {currentQuestionIndex < questions.length - 1 ? (
                      <>Next Question <ChevronRight size={20} /></>
                    ) : (
                      <>Complete Quiz <CheckCircle size={20} /></>
                    )}
                  </button>
                </div>
              )}

              {!showFeedback && selectedAnswer && (
                <button className="submit-button" onClick={handleSubmitAnswer}>
                  Submit Answer
                </button>
              )}
            </div>
          </section>
        )}

        {/* Quiz Complete */}
        {quizComplete && (
          <section className="quiz-complete-section">
            <div className="complete-card">
              <div className="complete-icon">
                <Trophy size={64} color="#fbbf24" />
              </div>
              <h2 className="complete-title">Quiz Complete!</h2>
              <div className="score-display">
                <div className="score-value">{score}%</div>
                <div className="score-label">Your Score</div>
              </div>
              <div className="score-details">
                <p>You got {answers.filter(a => a.correct).length + (isCorrect ? 1 : 0)} out of {questions.length} questions correct!</p>
              </div>
              <div className="complete-actions">
                {videos.findIndex(v => v.video_id === video.video_id) < videos.length - 1 ? (
                  <button className="primary-button" onClick={handleNextVideo}>
                    Next Video <ChevronRight size={20} />
                  </button>
                ) : (
                  <button className="primary-button" onClick={handleBackToDashboard}>
                    Back to Dashboard
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Video watched but no questions */}
        {videoWatched && questions.length === 0 && (
          <section className="no-questions-section">
            <p>No questions available for this video. Well done watching!</p>
            <button className="primary-button" onClick={handleBackToDashboard}>
              Back to Dashboard
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

