import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Volume2, CheckCircle, XCircle, Search } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import '../styles/Spelling.css';

const spellingWords = [
  { word: 'beautiful', definition: 'pleasing the senses or mind aesthetically', partOfSpeech: 'adjective', example: 'The sunset was beautiful.' },
  { word: 'adventure', definition: 'an exciting or unusual experience', partOfSpeech: 'noun', example: 'Their trip was a great adventure.' },
  { word: 'curious', definition: 'eager to know or learn something', partOfSpeech: 'adjective', example: 'She was curious about the world.' },
  { word: 'magnificent', definition: 'impressively beautiful or grand', partOfSpeech: 'adjective', example: 'The palace was magnificent.' },
  { word: 'journey', definition: 'an act of traveling from one place to another', partOfSpeech: 'noun', example: 'They began their long journey.' },
];

const dictionaryData = {
  book: { word: 'book', partOfSpeech: 'noun', definition: 'A written or printed work consisting of pages bound together', example: 'She borrowed a book from the library.', synonyms: ['volume', 'tome', 'publication', 'novel'] },
  adventure: { word: 'adventure', partOfSpeech: 'noun', definition: 'An exciting or unusual experience', example: 'Their camping trip was a real adventure.', synonyms: ['journey', 'expedition', 'quest', 'voyage'] },
  beautiful: { word: 'beautiful', partOfSpeech: 'adjective', definition: 'Pleasing the senses or mind aesthetically', example: 'The garden looked beautiful in spring.', synonyms: ['lovely', 'gorgeous', 'stunning', 'pretty'] },
  curious: { word: 'curious', partOfSpeech: 'adjective', definition: 'Eager to know or learn something', example: 'Children are naturally curious.', synonyms: ['inquisitive', 'interested', 'questioning'] },
};

export default function Spelling() {
  const { addActivity, updateSkillLevel, addStars } = useAppContext();

  const [activeTab, setActiveTab] = useState('spelling');
  const [spellingAnswer, setSpellingAnswer] = useState('');
  const [showSpellingFeedback, setShowSpellingFeedback] = useState(false);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);

  const [defineWord, setDefineWord] = useState('');
  const [showDefinition, setShowDefinition] = useState(false);
  const [recentSearches, setRecentSearches] = useState(['beautiful', 'adventure', 'curious', 'book']);

  const currentWord = spellingWords[currentWordIndex];

  const handleSpellingSubmit = () => {
    setShowSpellingFeedback(true);
    const isCorrect = spellingAnswer.toLowerCase().trim() === currentWord.word.toLowerCase();

    if (isCorrect) {
      setCorrectCount(prev => prev + 1);
      addStars(5);
      updateSkillLevel('Spelling', 2);
    } else {
      setIncorrectCount(prev => prev + 1);
      updateSkillLevel('Spelling', -1);
    }
  };

  const handleNextWord = () => {
    if (currentWordIndex < spellingWords.length - 1) {
      setSpellingAnswer('');
      setShowSpellingFeedback(false);
      setCurrentWordIndex(prev => prev + 1);
    } else {
      const score = Math.round((correctCount / spellingWords.length) * 100);
      addActivity({ type: 'Spelling', topic: 'Grade 2 Words', score, timeSpent: 10 });
    }
  };

  const handleDefineSearch = () => {
    if (defineWord.trim()) {
      setShowDefinition(true);
      if (!recentSearches.includes(defineWord.toLowerCase())) {
        setRecentSearches(prev => [defineWord.toLowerCase(), ...prev.slice(0, 3)]);
      }
    }
  };

  const playAudio = () => {
    const utterance = new SpeechSynthesisUtterance(currentWord.word);
    window.speechSynthesis.speak(utterance);
  };

  const accuracy = correctCount + incorrectCount > 0
    ? Math.round((correctCount / (correctCount + incorrectCount)) * 100)
    : 0;

  return (
    <div className="spelling-wrapper">
      <div className="container">

        <header className="header">
          <Link to="/child-dashboard" className="back-button">
            <ArrowLeft />
          </Link>
          <h1>Spelling & Dictionary Tools</h1>
        </header>

        <main className="main-content">
          <div className="tabs">
            <button
              className={activeTab === 'spelling' ? 'tab active' : 'tab'}
              onClick={() => setActiveTab('spelling')}
            >
              Spelling Practice
            </button>

            <button
              className={activeTab === 'define' ? 'tab active' : 'tab'}
              onClick={() => setActiveTab('define')}
            >
              Dictionary (Define)
            </button>
          </div>

          <div className="tab-content">
            {activeTab === 'spelling' && (
              <div className="spelling-tab">

                <div className="progress">
                  Word {currentWordIndex + 1} of {spellingWords.length}
                </div>

                <div className="spelling-challenge">
                  <div>Listen and spell:</div>

                  <button onClick={playAudio} className="play-button">
                    <Volume2 /> Play Word
                  </button>

                  <input
                    type="text"
                    value={spellingAnswer}
                    onChange={e => setSpellingAnswer(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !showSpellingFeedback && spellingAnswer.trim() && handleSpellingSubmit()}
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
                      {spellingAnswer.toLowerCase().trim() === currentWord.word.toLowerCase() ? (
                        <div className="correct"><CheckCircle /> Correct! 🎉</div>
                      ) : (
                        <div className="incorrect"><XCircle /> Not quite right</div>
                      )}

                      {spellingAnswer.toLowerCase().trim() !== currentWord.word.toLowerCase() && (
                        <div>Correct spelling: <strong>{currentWord.word}</strong></div>
                      )}

                      <div className="definition">
                        <div><strong>Definition:</strong> {currentWord.definition}</div>
                        <div><strong>Example:</strong> {currentWord.example}</div>
                      </div>

                      <button onClick={handleNextWord} className="next-button">
                        {currentWordIndex < spellingWords.length - 1 ? 'Next Word' : 'Complete Practice'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="stats">
                  <div>Correct: {correctCount}</div>
                  <div>Incorrect: {incorrectCount}</div>
                  <div>Accuracy: {accuracy}%</div>
                </div>

              </div>
            )}

            {activeTab === 'define' && (
              <div className="define-tab">

                <div className="search-box">
                  <input
                    type="text"
                    value={defineWord}
                    onChange={e => setDefineWord(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleDefineSearch()}
                    placeholder="Type a word..."
                  />

                  <button onClick={handleDefineSearch}>
                    <Search /> Search
                  </button>
                </div>

                {showDefinition && dictionaryData[defineWord.toLowerCase()] ? (
                  <div className="definition-result">
                    <h2>{dictionaryData[defineWord.toLowerCase()].word}</h2>
                    <div className="part-of-speech">
                      {dictionaryData[defineWord.toLowerCase()].partOfSpeech}
                    </div>

                    <button onClick={() => {
                      const utter = new SpeechSynthesisUtterance(defineWord);
                      window.speechSynthesis.speak(utter);
                    }}>
                      <Volume2 />
                    </button>

                    <p>{dictionaryData[defineWord.toLowerCase()].definition}</p>
                    <p>Example: "{dictionaryData[defineWord.toLowerCase()].example}"</p>

                    <div className="synonyms">
                      {dictionaryData[defineWord.toLowerCase()].synonyms.map(s => (
                        <button
                          key={s}
                          onClick={() => { setDefineWord(s); handleDefineSearch(); }}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="definition-placeholder">
                    <Search /> Type a word above to see its definition, pronunciation, and examples.
                  </div>
                )}

                <div className="recent-searches">
                  Recent searches:
                  {recentSearches.map(word => (
                    <button
                      key={word}
                      onClick={() => { setDefineWord(word); setShowDefinition(true); }}
                    >
                      {word}
                    </button>
                  ))}
                </div>

              </div>
            )}
          </div>
        </main>

        {/* Learning Tips */}
        <section className="learning-tips">
          <div className="learning-tips-title">💡 Learning Tips</div>
          <ul>
            {activeTab === 'spelling' ? (
              <>
                <li>• Listen carefully to the pronunciation</li>
                <li>• Break the word into syllables</li>
                <li>• Practice words you get wrong multiple times</li>
              </>
            ) : (
              <>
                <li>• Look up new words you encounter while reading</li>
                <li>• Try to use new words in sentences</li>
                <li>• Build your vocabulary every day</li>
              </>
            )}
          </ul>
        </section>

      </div>
    </div>
  );
}
