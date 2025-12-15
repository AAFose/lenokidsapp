import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Volume2, CheckCircle, ChevronRight, AlertCircle } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import axios from 'axios';
import { API_URL } from '../config/api';
import { 
  playAudio, 
  speakText, 
  stopSpeaking,
  isSpeechRecognitionSupported,
  startSpeechRecognition,
  similarity
} from '../utils/speakingUtils';
import '../styles/Speaking.css';

const BASE_URL = API_URL;

export default function SpeakingSession() {
  const navigate = useNavigate();
  const { levelId, exerciseId } = useParams();
  const { addActivity, updateSkillLevel, addStars, child } = useAppContext();

  const [levels, setLevels] = useState([]);
  const [level, setLevel] = useState(null);
  const [exercise, setExercise] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Playback state
  const [isPlayingExample, setIsPlayingExample] = useState(false);

  const [speechSupported, setSpeechSupported] = useState(false);

  // Derived: target text for this exercise
  const textToSpeak = exercise?.text_to_speak || exercise?.textToSpeak || '';

  // Speech recognition state
  const [isListening, setIsListening] = useState(false);
  const [lastTranscript, setLastTranscript] = useState('');
  const [score, setScore] = useState(null);
  const [scoreMessage, setScoreMessage] = useState('');

  useEffect(() => {
    // Check browser compatibility
    setSpeechSupported(isSpeechRecognitionSupported());
    loadSessionData();

    return () => {
      // Cleanup on unmount
      stopSpeaking();
    };
  }, [levelId, exerciseId]);

  // When the exercise changes (new word), clear previous speaking results
  useEffect(() => {
    setLastTranscript('');
    setScore(null);
    setScoreMessage('');
    // keep any top-level error as-is so other issues still show
  }, [exercise?.exercise_id]);

  const loadSessionData = async () => {
    try {
      setLoading(true);
      setError('');

      // Load all levels and find current level
      const levelsRes = await axios.get(`${BASE_URL}/speaking/levels`);
      const levelsData = Array.isArray(levelsRes.data) ? levelsRes.data : [];
      setLevels(levelsData);

      const currentLevel = levelsData.find(l => String(l.level_id) === String(levelId));
      if (!currentLevel) {
        setError('Level not found');
        setLoading(false);
        return;
      }
      setLevel(currentLevel);

      // Load exercises for this level
      const exercisesRes = await axios.get(`${BASE_URL}/speaking/levels/${levelId}/exercises`);
      setExercises(exercisesRes.data || []);

      // Find current exercise
      let currentExercise;
      if (exerciseId) {
        currentExercise = exercisesRes.data.find(e => e.exercise_id === parseInt(exerciseId));
      } else {
        currentExercise = exercisesRes.data[0];
      }

      if (!currentExercise) {
        setError('Exercise not found');
        setLoading(false);
        return;
      }
      setExercise(currentExercise);

      setLoading(false);
    } catch (err) {
      console.error('Error loading session data:', err);
      setError('Failed to load session. Please try again.');
      setLoading(false);
    }
  };

  const handlePlayExample = useCallback(async () => {
    try {
      setIsPlayingExample(true);
      stopSpeaking();
      
      if (exercise.audio_url || exercise.audioUrl) {
        // Play pre-recorded audio
        await playAudio(exercise.audio_url || exercise.audioUrl);
      } else {
        // Use text-to-speech
        await speakText(exercise.text_to_speak || exercise.textToSpeak, { rate: 0.7 });
      }
    } catch (err) {
      console.error('Error playing example:', err);
    } finally {
      setIsPlayingExample(false);
    }
  }, [exercise]);

  const handleSubmitAndNext = useCallback(async () => {
    if (!exercise) {
      setError('Exercise data is missing. Please go back and try again.');
      return;
    }

    // Try to save progress, but even if it fails we still move the child forward
    if (child && level) {
      try {
        await axios.post(`${BASE_URL}/speaking/reports`, {
          childphonenumber: child.phonenumber || child.phone,
          childId: child.id,
          exerciseId: exercise.exercise_id,
          levelId: level.level_id,
          completed: true,
          attempts: 1
        });

        addStars(5);
        updateSkillLevel('Speaking', 2);
        // Record activity for Parent Dashboard
        addActivity({
          type: 'Speaking',
          topic: level.topic || 'Speaking practice',
          score: 100,
          timeSpent: 1,
          description: `Completed ${level.topic} exercise: ${exercise.title || textToSpeak}`,
        });
      } catch (err) {
        console.error('Error submitting exercise:', err);
        // Show a gentle warning, but do not block navigation
        setError('We could not save your progress, but you can still continue.');
      }
    }

    // Go to next exercise or next level, otherwise back to dashboard
    const currentIndex = exercises.findIndex(e => e.exercise_id === exercise.exercise_id);
    if (currentIndex !== -1 && currentIndex < exercises.length - 1) {
      // Next exercise in the same level
      const nextExercise = exercises[currentIndex + 1];
      navigate(`/speaking/${levelId}/${nextExercise.exercise_id}`);
    } else {
      // Last exercise in this level - move to next level if available
      const currentLevelIndex = levels.findIndex(l => String(l.level_id) === String(level?.level_id));
      if (currentLevelIndex !== -1 && currentLevelIndex < levels.length - 1) {
        const nextLevel = levels[currentLevelIndex + 1];
        navigate(`/speaking/${nextLevel.level_id}`);
      } else {
        // No more levels - back to speaking dashboard
        navigate('/speaking');
      }
    }
  }, [exercise, child, level, levelId, exercises, levels, addStars, updateSkillLevel, addActivity, navigate, textToSpeak]);

  const handleCheckPronunciation = useCallback(async () => {
    if (!speechSupported) {
      setError('Speech recognition is not supported in this browser. Please try Chrome.');
      return;
    }
    setIsListening(true);
    setError('');
    setScore(null);
    setScoreMessage('');
    try {
      const { transcript, confidence } = await startSpeechRecognition({ lang: 'en-US', timeoutMs: 8000 });
      setLastTranscript(transcript);
      const expected = exercise?.text_to_speak || exercise?.textToSpeak || '';
      const sim = similarity(expected, transcript);
      const pct = Math.round(sim * 100);
      setScore(pct);
      if (pct >= 80) {
        // High enough score – show success and let the child tap "Next Word"
        setScoreMessage(`Great! You unlocked the next word. (${pct}%)`);
      } else if (pct >= 60) {
        setScoreMessage(`Good try! (${pct}%). Aim for 80%+`);
      } else {
        setScoreMessage(`Keep practicing. (${pct}%)`);
      }
      if (confidence !== undefined) {
        // Optionally surface confidence
        // setInfo(`Recognition confidence: ${(confidence * 100).toFixed(0)}%`);
      }
    } catch (err) {
      console.error('Speech recognition error:', err);
      const msg = err?.message || '';
      if (msg.includes('no-speech')) {
        setError('I could not hear anything. Please try again and speak clearly into the microphone.');
      } else if (msg.includes('not-allowed')) {
        setError('Microphone permission was blocked. Please allow mic access in your browser and try again.');
      } else if (msg.includes('network')) {
        setError('There was a network issue while listening. Please check your connection and try again.');
      } else {
        setError('Speech recognition failed. Please try again.');
      }
    } finally {
      setIsListening(false);
    }
  }, [speechSupported, exercise, textToSpeak, handleSubmitAndNext]);

  const handleNextExercise = useCallback(() => {
    const currentIndex = exercises.findIndex(e => e.exercise_id === exercise.exercise_id);
    if (currentIndex < exercises.length - 1) {
      const nextExercise = exercises[currentIndex + 1];
      navigate(`/speaking/${levelId}/${nextExercise.exercise_id}`);
    } else {
      // Level complete - return to dashboard
      navigate('/speaking');
    }
  }, [exercises, exercise, levelId, navigate]);

  const handleBackToDashboard = useCallback(() => {
    navigate('/speaking');
  }, [navigate]);

  if (loading) {
    return (
      <div className="speaking-session">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div className="loading-spinner"></div>
          <p>Loading exercise...</p>
        </div>
      </div>
    );
  }

  if (error && !exercise) {
    return (
      <div className="speaking-session">
        <header className="session-header">
          <Link to="/speaking" className="back-button">
            <ArrowLeft size={20} /> Back to Dashboard
          </Link>
        </header>
        <div className="error-message">{error}</div>
      </div>
    );
  }

  return (
    <div className="speaking-session">
      <header className="session-header">
        <div className="session-header-inner">
          <button onClick={handleBackToDashboard} className="back-button">
            <ArrowLeft size={18} className="back-icon" />
          </button>
          <div style={{ flex: 1 }}>
            <h2 className="session-title">{exercise?.title || 'Speaking Practice'}</h2>
            {exercises.length > 0 && exercise && (
              <div className="session-progress">
                Exercise {exercises.findIndex(e => e.exercise_id === exercise.exercise_id) + 1} of {exercises.length}
              </div>
            )}
          </div>
        </div>
      </header>

      {error && (
        <div className="error-message" style={{ margin: '20px', padding: '12px', background: '#fee2e2', color: '#dc2626', borderRadius: '8px' }}>
          {error}
        </div>
      )}

      <main className="session-main">
        <section className="exercise-section">
          <div className="exercise-card">
            <h2 className="exercise-text">{textToSpeak}</h2>

            {exercise?.hint && (
              <div className="exercise-hint">
                <AlertCircle size={16} />
                <span>Hint: {exercise.hint}</span>
              </div>
            )}

            <div className="audio-controls">
              <button
                onClick={handlePlayExample}
                className="audio-button"
                disabled={isPlayingExample || isListening}
              >
                <Volume2 size={20} />
                {isPlayingExample ? 'Playing...' : 'Listen to Example'}
              </button>
            </div>

            <div className="recording-section">
              <div className="pronunciation-check">
                <div className="pronunciation-header">
                  <h3>Say it out loud</h3>
                  {!speechSupported && (
                    <span style={{ color: '#dc2626', fontSize: '0.9em' }}>
                      Speech recognition not supported in this browser.
                    </span>
                  )}
                </div>
                <button
                  onClick={handleCheckPronunciation}
                  className="secondary-button"
                  disabled={isListening || !speechSupported}
                >
                  {isListening ? 'Listening...' : 'Tap and Speak'}
                </button>
                {lastTranscript && (
                  <div className="pronunciation-result">
                    <div className="pronunciation-summary">
                      <div className="heard-text">
                        <p className="label">We heard</p>
                        <p className="value">“{lastTranscript}”</p>
                      </div>
                      {score !== null && (
                        <div className="score-badge-wrapper">
                          <p className="label">Your score</p>
                          <div
                            className={`score-badge ${
                              score >= 80 ? 'score-great' : score >= 60 ? 'score-good' : 'score-try'
                            }`}
                          >
                            <span>{score}%</span>
                            <span className="score-badge-text">
                              {score >= 80 ? 'Great!' : score >= 60 ? 'Keep going' : 'Try again'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {score !== null && (
                      <p className="score-message">
                        {scoreMessage}
                      </p>
                    )}

                    {score !== null && score >= 80 && (
                      <div className="next-word-row">
                        <p className="next-word-text">
                          🌟 Awesome job! Tap “Next Word” to practice the next one.
                        </p>
                        <button
                          className="primary-button"
                          type="button"
                          onClick={handleSubmitAndNext}
                        >
                          Next Word <ChevronRight size={18} />
                        </button>
                      </div>
                    )}

                    {score !== null && score < 80 && (
                      <p className="try-again-text">
                        Tip: listen again and say it slowly and clearly.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

