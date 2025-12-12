import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { API_URL } from '../config/api';
import axios from 'axios';
import SpellingPractice from '../components/SpellingPractice';
import DictionaryTools from '../components/DictionaryTools';
import { getWordOfTheDay, setWordOfTheDay } from '../utils/storageUtils';
import '../styles/Spelling.css';

const BASE_URL = API_URL;

export default function Spelling() {
  const { addActivity, updateSkillLevel, addStars } = useAppContext();

  const [activeTab, setActiveTab] = useState('spelling');
  const [spellingWords, setSpellingWords] = useState([]);
  const [dictionaryData, setDictionaryData] = useState({});
  const [wordOfTheDay, setWordOfTheDayState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [practiceComplete, setPracticeComplete] = useState(false);

  // Fetch spelling words from API
  useEffect(() => {
    fetchSpellingWords();
    fetchWordOfTheDay();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSpellingWords = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/spelling-words?is_active=true`);
      const words = response.data?.data || response.data || [];
      setSpellingWords(words);

      // Convert to dictionary map for easy lookup (case-insensitive key)
      const dictMap = {};
      words.forEach(word => {
        if (word.word) {
          dictMap[word.word.toLowerCase()] = word;
        }
      });
      setDictionaryData(dictMap);
    } catch (error) {
      console.error('Error fetching spelling words:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchWordOfTheDay = async () => {
    try {
      // Check if we have a word of the day for today
      const storedWord = getWordOfTheDay();
      if (storedWord) {
        setWordOfTheDayState(storedWord);
        return;
      }

      // Fetch new word of the day from API
      try {
        const response = await axios.get(`${BASE_URL}/spelling-words/word-of-the-day`);
        if (response.data?.success && response.data.data) {
          const word = response.data.data;
          setWordOfTheDayState(word);
          setWordOfTheDay(word.word);
        }
      } catch (fetchError) {
        // Silently fail - word of the day is optional
        console.warn('Could not fetch word of the day:', fetchError.message);
      }
    } catch (error) {
      console.error('Error in fetchWordOfTheDay:', error);
    }
  };

  const handlePracticeComplete = useCallback(() => {
    setPracticeComplete(true);
  }, []);

  const handleStartNewPractice = useCallback(() => {
    setPracticeComplete(false);
    fetchSpellingWords();
  }, [fetchSpellingWords]);

  // Memoize active words for spelling practice
  const activeSpellingWords = useMemo(() => {
    return spellingWords.filter(word => word.is_active !== false);
  }, [spellingWords]);

  if (loading) {
    return (
      <div className="spelling-dictionary-wrapper">
        <div className="container">
          <header className="header">
            <Link to="/child-dashboard" className="back-button">
              <ArrowLeft />
            </Link>
            <h1>Spelling & Dictionary Tools</h1>
          </header>
          <main className="main-content">
            <div style={{ textAlign: 'center', padding: '48px' }}>Loading...</div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="spelling-dictionary-wrapper">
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
                {practiceComplete ? (
                  <div style={{ textAlign: 'center', padding: '48px' }}>
                    <h2>Practice Complete! 🎉</h2>
                    <button
                      onClick={handleStartNewPractice}
                      className="check-button"
                      style={{ marginTop: '24px' }}
                    >
                      Start New Practice
                    </button>
                  </div>
                ) : (
                  <SpellingPractice
                    words={activeSpellingWords}
                    onComplete={handlePracticeComplete}
                    addStars={addStars}
                    updateSkillLevel={updateSkillLevel}
                    addActivity={addActivity}
                  />
                )}
              </div>
            )}

            {activeTab === 'define' && (
              <div className="define-tab">
                <DictionaryTools
                  dictionaryData={dictionaryData}
                  wordOfTheDay={wordOfTheDay}
                  onWordOfTheDayFetch={fetchWordOfTheDay}
                />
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
