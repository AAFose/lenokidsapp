import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mic, Volume2, Play, Square, CheckCircle, ChevronRight, Trophy, AlertCircle } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import axios from 'axios';
import { API_URL } from '../config/api';
import { 
  requestMicrophoneAccess, 
  recordAudio, 
  stopMediaStream, 
  playAudio, 
  speakText, 
  stopSpeaking,
  isMediaRecorderSupported,
  isGetUserMediaSupported
} from '../utils/speakingUtils';
import '../styles/Speaking.css';

const BASE_URL = API_URL;

export default function SpeakingSession() {
  const navigate = useNavigate();
  const { levelId, exerciseId } = useParams();
  const { addActivity, updateSkillLevel, addStars, child } = useAppContext();

  const [level, setLevel] = useState(null);
  const [exercise, setExercise] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState(null);
  const [mediaStream, setMediaStream] = useState(null);
  const [recorderControls, setRecorderControls] = useState(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingTimerRef = useRef(null);

  // Playback state
  const [isPlayingExample, setIsPlayingExample] = useState(false);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);

  // Completion state
  const [exerciseComplete, setExerciseComplete] = useState(false);
  const [completedExercises, setCompletedExercises] = useState(0);

  // Browser compatibility
  const [micSupported, setMicSupported] = useState(false);

  useEffect(() => {
    // Check browser compatibility
    setMicSupported(isMediaRecorderSupported() && isGetUserMediaSupported());
    loadSessionData();

    return () => {
      // Cleanup on unmount
      if (mediaStream) {
        stopMediaStream(mediaStream);
      }
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
      stopSpeaking();
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, [levelId, exerciseId]);

  const loadSessionData = async () => {
    try {
      setLoading(true);
      setError('');

      // Load level
      const levelsRes = await axios.get(`${BASE_URL}/speaking/levels`);
      const currentLevel = levelsRes.data.find(l => l.level_id === parseInt(levelId));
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

  const handleStartRecording = useCallback(async () => {
    try {
      if (!micSupported) {
        setError('Microphone recording is not supported in your browser. Please use Chrome or Firefox.');
        return;
      }

      const stream = await requestMicrophoneAccess();
      setMediaStream(stream);

      const controls = recordAudio(stream, 60000); // Max 60 seconds
      setRecorderControls(controls);

      setIsRecording(true);
      setRecordedAudio(null);
      setRecordedAudioUrl(null);
      setRecordingDuration(0);

      // Start duration timer
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);

      // Handle recording completion
      controls.then(result => {
        setRecordedAudio(result.blob);
        setRecordedAudioUrl(result.url);
        setIsRecording(false);
        setRecordingDuration(0);
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
        }
        stopMediaStream(stream);
      }).catch(err => {
        console.error('Recording error:', err);
        setIsRecording(false);
        setRecordingDuration(0);
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
        }
        stopMediaStream(stream);
      });
    } catch (err) {
      console.error('Error starting recording:', err);
      setError('Could not access microphone. Please check your permissions.');
    }
  }, [micSupported]);

  const handleStopRecording = useCallback(() => {
    if (recorderControls && typeof recorderControls.stop === 'function') {
      recorderControls.stop();
    } else if (mediaStream) {
      stopMediaStream(mediaStream);
      setIsRecording(false);
      setRecordingDuration(0);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    }
  }, [recorderControls, mediaStream]);

  const handlePlayRecording = useCallback(async () => {
    if (!recordedAudioUrl) return;
    
    try {
      setIsPlayingRecording(true);
      await playAudio(recordedAudioUrl);
    } catch (err) {
      console.error('Error playing recording:', err);
    } finally {
      setIsPlayingRecording(false);
    }
  }, [recordedAudioUrl]);

  const handleRecordAgain = useCallback(() => {
    setRecordedAudio(null);
    setRecordedAudioUrl(null);
    if (recordedAudioUrl) {
      URL.revokeObjectURL(recordedAudioUrl);
      setRecordedAudioUrl(null);
    }
  }, [recordedAudioUrl]);

  const handleSubmit = useCallback(async () => {
    if (!recordedAudio || !exercise || !child) return;

    try {
      // Record progress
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
      setExerciseComplete(true);
      setCompletedExercises(prev => prev + 1);
      
      addActivity('Speaking', `Completed ${level.topic} exercise: ${exercise.title || exercise.text_to_speak || exercise.textToSpeak}`);
    } catch (err) {
      console.error('Error submitting exercise:', err);
      setError('Failed to save progress. Please try again.');
    }
  }, [recordedAudio, exercise, child, level, addStars, updateSkillLevel, addActivity]);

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

  const textToSpeak = exercise?.text_to_speak || exercise?.textToSpeak || '';

  return (
    <div className="speaking-session">
      <header className="session-header">
        <div className="session-header-inner">
          <button onClick={handleBackToDashboard} className="back-button">
            <ArrowLeft size={18} className="back-icon" />
          </button>
          <div style={{ flex: 1 }}>
            <h1 className="session-title">{exercise?.title || 'Speaking Practice'}</h1>
            <div className="session-progress">
              {exercises.length > 0 && exercise && (
                <span>
                  Exercise {exercises.findIndex(e => e.exercise_id === exercise.exercise_id) + 1} / {exercises.length}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {error && (
        <div className="error-message" style={{ margin: '20px', padding: '12px', background: '#fee2e2', color: '#dc2626', borderRadius: '8px' }}>
          {error}
        </div>
      )}

      <main className="session-main">
        {!exerciseComplete ? (
          <>
            {/* Exercise Content */}
            <section className="exercise-section">
              <div className="exercise-card">
                <h2 className="exercise-text">{textToSpeak}</h2>
                
                {exercise?.hint && (
                  <div className="exercise-hint">
                    <AlertCircle size={16} />
                    <span>Hint: {exercise.hint}</span>
                  </div>
                )}

                {/* Listen to Example */}
                <div className="audio-controls">
                  <button 
                    onClick={handlePlayExample} 
                    className="audio-button"
                    disabled={isPlayingExample || isRecording}
                  >
                    <Volume2 size={20} />
                    {isPlayingExample ? 'Playing...' : 'Listen to Example'}
                  </button>
                </div>

                {/* Recording Section */}
                {!micSupported && (
                  <div className="warning-message">
                    <AlertCircle size={20} />
                    <p>Microphone recording is not supported in your browser. Please use Chrome, Firefox, or Edge.</p>
                  </div>
                )}

                {micSupported && (
                  <div className="recording-section">
                    {!recordedAudio ? (
                      <>
                        {!isRecording ? (
                          <button 
                            onClick={handleStartRecording} 
                            className="record-button start"
                          >
                            <Mic size={24} />
                            Start Recording
                          </button>
                        ) : (
                          <div className="recording-active">
                            <button 
                              onClick={handleStopRecording} 
                              className="record-button stop"
                            >
                              <Square size={24} />
                              Stop Recording
                            </button>
                            <div className="recording-indicator">
                              <div className="pulse-dot"></div>
                              <span>Recording... {recordingDuration}s</span>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="recording-complete">
                        <div className="recording-actions">
                          <button 
                            onClick={handlePlayRecording} 
                            className="play-recording-button"
                            disabled={isPlayingRecording}
                          >
                            <Play size={20} />
                            {isPlayingRecording ? 'Playing...' : 'Play Your Recording'}
                          </button>
                          <button 
                            onClick={handleRecordAgain} 
                            className="record-again-button"
                          >
                            Record Again
                          </button>
                        </div>
                        <button 
                          onClick={handleSubmit} 
                          className="submit-button"
                        >
                          <CheckCircle size={20} />
                          Submit & Continue
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          </>
        ) : (
          /* Exercise Complete */
          <section className="exercise-complete-section">
            <div className="complete-card">
              <div className="complete-icon">
                <CheckCircle size={64} color="#22c55e" />
              </div>
              <h2 className="complete-title">Great Job! 🎉</h2>
              <p className="complete-message">You've completed this exercise!</p>
              <div className="complete-actions">
                {exercises.findIndex(e => e.exercise_id === exercise.exercise_id) < exercises.length - 1 ? (
                  <button className="primary-button" onClick={handleNextExercise}>
                    Next Exercise <ChevronRight size={20} />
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
      </main>
    </div>
  );
}

