import { useState, useEffect, useMemo, useCallback } from 'react';
import { Volume2, CheckCircle, XCircle } from 'lucide-react';
import { playWordAudio, stopAudio } from '../utils/spellingUtils';
import StarBurst from './StarBurst';
import '../styles/Spelling.css';

export default function SpellingPractice({ words, onComplete, addStars, updateSkillLevel, addActivity }) {
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [spellingAnswer, setSpellingAnswer] = useState('');
  const [showSpellingFeedback, setShowSpellingFeedback] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [showStarBurst, setShowStarBurst] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const currentWord = useMemo(() => {
    return words[currentWordIndex] || null;
  }, [words, currentWordIndex]);

  const progress = useMemo(() => {
    return words.length > 0 ? Math.round(((currentWordIndex + (showSpellingFeedback ? 1 : 0)) / words.length) * 100) : 0;
  }, [currentWordIndex, words.length, showSpellingFeedback]);

  const accuracy = useMemo(() => {
    return correctCount + incorrectCount > 0
      ? Math.round((correctCount / (correctCount + incorrectCount)) * 100)
      : 0;
  }, [correctCount, incorrectCount]);

  const playAudio = useCallback(() => {
    if (currentWord) {
      stopAudio();
      playWordAudio(currentWord.word);
    }
  }, [currentWord]);

  // Auto-play audio on word change
  useEffect(() => {
    if (currentWord && !showSpellingFeedback) {
      const timer = setTimeout(() => {
        playAudio();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [currentWord, showSpellingFeedback, playAudio]);

  // Auto-repeat audio for incorrect answers
  useEffect(() => {
    if (showSpellingFeedback && !isCorrect && attempts < 2) {
      const timer = setTimeout(() => {
        playAudio();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [showSpellingFeedback, isCorrect, attempts, playAudio]);

  // Auto-advance on correct answer
  useEffect(() => {
    if (showSpellingFeedback && isCorrect) {
      setShowStarBurst(true);
      const timer = setTimeout(() => {
        handleNextWord();
      }, 1500);
      return () => clearTimeout(timer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showSpellingFeedback, isCorrect]);

  const handleSpellingSubmit = useCallback(() => {
    if (!spellingAnswer.trim() || !currentWord) return;

    const answer = spellingAnswer.toLowerCase().trim();
    const correct = answer === currentWord.word.toLowerCase();
    
    setIsCorrect(correct);
    setShowSpellingFeedback(true);
    setAttempts(prev => prev + 1);

    if (correct) {
      setCorrectCount(prev => prev + 1);
      addStars(5);
      updateSkillLevel('Spelling', 2);
    } else {
      setIncorrectCount(prev => prev + 1);
      updateSkillLevel('Spelling', -1);
    }
  }, [spellingAnswer, currentWord, addStars, updateSkillLevel]);

  const handleRetry = useCallback(() => {
    if (attempts >= 2) {
      // Max attempts reached, move to next word
      handleNextWord();
      return;
    }
    
    setSpellingAnswer('');
    setShowSpellingFeedback(false);
    setIsCorrect(false);
  }, [attempts]);

  const handleNextWord = useCallback(() => {
    if (currentWordIndex < words.length - 1) {
      setSpellingAnswer('');
      setShowSpellingFeedback(false);
      setIsCorrect(false);
      setAttempts(0);
      setCurrentWordIndex(prev => prev + 1);
      setShowStarBurst(false);
      stopAudio();
    } else {
      // Practice complete
      const score = Math.round((correctCount / words.length) * 100);
      addActivity({ type: 'Spelling', topic: 'Grade 2 Words', score, timeSpent: 10 });
      onComplete();
    }
  }, [currentWordIndex, words.length, correctCount, addActivity, onComplete]);

  if (!currentWord) {
    return <div className="spelling-practice">No words available</div>;
  }

  return (
    <div className="spelling-practice">
      {/* Progress Bar */}
      <div className="progress-bar-container">
        <div className="progress-bar-fill" style={{ width: `${progress}%` }}></div>
        <div className="progress-bar-text">
          Word {currentWordIndex + 1} of {words.length} ({progress}%)
        </div>
      </div>

      <div className="spelling-challenge">
        <div>Listen and spell:</div>

        <button onClick={playAudio} className="play-button" disabled={showSpellingFeedback}>
          <Volume2 /> Play Word
        </button>

        <input
          type="text"
          value={spellingAnswer}
          onChange={e => setSpellingAnswer(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !showSpellingFeedback && spellingAnswer.trim()) {
              handleSpellingSubmit();
            }
          }}
          placeholder="Type your spelling here"
          disabled={showSpellingFeedback}
        />

        {!showSpellingFeedback ? (
          <button
            onClick={handleSpellingSubmit}
            disabled={!spellingAnswer.trim()}
            className="check-button"
          >
            Check Spelling
          </button>
        ) : (
          <div className="feedback">
            {isCorrect ? (
              <div className="correct">
                <CheckCircle /> Correct! 🎉
              </div>
            ) : (
              <div className="incorrect">
                <XCircle /> Not quite right
                {attempts >= 2 && <div style={{ fontSize: '14px', marginTop: '8px' }}>Maximum attempts reached</div>}
              </div>
            )}

            {!isCorrect && (
              <div style={{ marginTop: '12px', marginBottom: '12px' }}>
                Correct spelling: <strong>{currentWord.word}</strong>
              </div>
            )}

            <div className="definition">
              <div><strong>Definition:</strong> {currentWord.definition}</div>
              {currentWord.example && <div><strong>Example:</strong> {currentWord.example}</div>}
              {/* Only show syllables when answer is correct - it's too much of a giveaway for incorrect answers */}
              {isCorrect && currentWord.syllables && Array.isArray(currentWord.syllables) && currentWord.syllables.length > 0 && (
                <div style={{ marginTop: '8px' }}>
                  <strong>Syllables:</strong> {currentWord.syllables.join(' • ')}
                </div>
              )}
            </div>

            {!isCorrect && attempts < 2 && (
              <button onClick={handleRetry} className="next-button" style={{ marginTop: '16px' }}>
                Try Again
              </button>
            )}

            {(!isCorrect && attempts >= 2) || isCorrect ? (
              <button onClick={handleNextWord} className="next-button" style={{ marginTop: '16px' }}>
                {currentWordIndex < words.length - 1 ? 'Next Word' : 'Complete Practice'}
              </button>
            ) : null}

            {isCorrect && <StarBurst trigger={showStarBurst} position={{ top: '20%', left: '50%' }} />}
          </div>
        )}
      </div>

      <div className="stats">
        <div>Correct: {correctCount}</div>
        <div>Incorrect: {incorrectCount}</div>
        <div>Accuracy: {accuracy}%</div>
      </div>
    </div>
  );
}

