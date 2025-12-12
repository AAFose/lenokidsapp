import { useState, useEffect, useMemo, useCallback } from 'react';
import { Search, Volume2 } from 'lucide-react';
import { getRecentSearches, addRecentSearch, getWordOfTheDay, setWordOfTheDay } from '../utils/storageUtils';
import { playWordAudio } from '../utils/spellingUtils';
import '../styles/Spelling.css';

export default function DictionaryTools({ dictionaryData, wordOfTheDay, onWordOfTheDayFetch }) {
  const [defineWord, setDefineWord] = useState('');
  const [showDefinition, setShowDefinition] = useState(false);
  const [currentDefinition, setCurrentDefinition] = useState(null);
  const [recentSearches, setRecentSearches] = useState([]);
  const [loading, setLoading] = useState(false);

  // Load recent searches on mount
  useEffect(() => {
    setRecentSearches(getRecentSearches());
  }, []);

  // Handle word of the day
  useEffect(() => {
    if (onWordOfTheDayFetch) {
      const storedWord = getWordOfTheDay();
      if (!storedWord && wordOfTheDay) {
        setWordOfTheDay(wordOfTheDay.word || wordOfTheDay);
      }
    }
  }, [wordOfTheDay, onWordOfTheDayFetch]);

  const handleDefineSearch = useCallback(() => {
    if (!defineWord.trim()) return;

    const searchWord = defineWord.toLowerCase().trim();
    setLoading(true);
    
    // Find word in dictionary (case-insensitive)
    const foundWord = dictionaryData[searchWord];
    
    if (foundWord) {
      setCurrentDefinition(foundWord);
      setShowDefinition(true);
      addRecentSearch(searchWord);
      setRecentSearches(getRecentSearches());
    } else {
      setCurrentDefinition(null);
      setShowDefinition(true);
    }
    
    setLoading(false);
  }, [defineWord, dictionaryData]);

  const handleSynonymClick = useCallback((synonym) => {
    setDefineWord(synonym);
    // Trigger search after state update
    setTimeout(() => {
      const foundWord = dictionaryData[synonym.toLowerCase()];
      if (foundWord) {
        setCurrentDefinition(foundWord);
        setShowDefinition(true);
        addRecentSearch(synonym.toLowerCase());
        setRecentSearches(getRecentSearches());
      }
    }, 0);
  }, [dictionaryData]);

  const handleRecentSearchClick = useCallback((word) => {
    setDefineWord(word);
    const foundWord = dictionaryData[word.toLowerCase()];
    if (foundWord) {
      setCurrentDefinition(foundWord);
      setShowDefinition(true);
    }
  }, [dictionaryData]);

  const handleWordOfTheDayClick = useCallback(() => {
    const storedWord = getWordOfTheDay();
    if (storedWord) {
      const foundWord = dictionaryData[storedWord.toLowerCase()];
      if (foundWord) {
        setDefineWord(storedWord);
        setCurrentDefinition(foundWord);
        setShowDefinition(true);
      }
    } else if (wordOfTheDay) {
      const word = typeof wordOfTheDay === 'string' ? wordOfTheDay : wordOfTheDay.word;
      const foundWord = dictionaryData[word.toLowerCase()];
      if (foundWord) {
        setDefineWord(word);
        setCurrentDefinition(foundWord);
        setShowDefinition(true);
      }
    }
  }, [dictionaryData, wordOfTheDay]);

  const wordOfTheDayDisplay = useMemo(() => {
    const storedWord = getWordOfTheDay();
    if (storedWord) return storedWord;
    if (wordOfTheDay) {
      return typeof wordOfTheDay === 'string' ? wordOfTheDay : wordOfTheDay.word;
    }
    return null;
  }, [wordOfTheDay]);

  return (
    <div className="dictionary-tools">
      {/* Word of the Day Banner */}
      {wordOfTheDayDisplay && (
        <div className="word-of-the-day-banner" onClick={handleWordOfTheDayClick}>
          <div className="word-of-the-day-label">Word of the Day</div>
          <div className="word-of-the-day-word">{wordOfTheDayDisplay}</div>
          <div className="word-of-the-day-hint">Click to see definition</div>
        </div>
      )}

      <div className="search-box">
        <input
          type="text"
          value={defineWord}
          onChange={e => setDefineWord(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              handleDefineSearch();
            }
          }}
          placeholder="Type a word..."
        />
        <button onClick={handleDefineSearch} disabled={loading}>
          <Search /> Search
        </button>
      </div>

      {showDefinition && (
        <>
          {currentDefinition ? (
            <div className="definition-result">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <h2>{currentDefinition.word}</h2>
                <button
                  onClick={() => playWordAudio(currentDefinition.word)}
                  className="audio-button"
                  style={{
                    padding: '8px',
                    borderRadius: '50%',
                    border: '2px solid #d8b4fe',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  <Volume2 size={20} />
                </button>
              </div>

              <div className="part-of-speech" style={{
                display: 'inline-block',
                padding: '4px 12px',
                borderRadius: '12px',
                background: '#ede9fe',
                color: '#7c3aed',
                fontSize: '14px',
                marginBottom: '12px',
                textTransform: 'capitalize'
              }}>
                {currentDefinition.partOfSpeech || 'noun'}
              </div>

              <p style={{ marginBottom: '12px', fontSize: '16px' }}>{currentDefinition.definition}</p>
              
              {currentDefinition.example && (
                <p style={{ marginBottom: '12px', fontStyle: 'italic', color: '#6b7280' }}>
                  Example: "{currentDefinition.example}"
                </p>
              )}

              {currentDefinition.syllables && Array.isArray(currentDefinition.syllables) && currentDefinition.syllables.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <strong>Syllables:</strong> {currentDefinition.syllables.join(' • ')}
                </div>
              )}

              {currentDefinition.synonyms && Array.isArray(currentDefinition.synonyms) && currentDefinition.synonyms.length > 0 && (
                <div className="synonym-web">
                  <div style={{ marginBottom: '8px', fontWeight: '600' }}>Synonyms:</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {currentDefinition.synonyms.map((synonym, index) => (
                      <button
                        key={index}
                        onClick={() => handleSynonymClick(synonym)}
                        className="synonym-bubble"
                      >
                        {synonym}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="definition-placeholder">
              <Search /> Word not found. Try searching for another word.
            </div>
          )}
        </>
      )}

      {!showDefinition && (
        <div className="definition-placeholder">
          <Search /> Type a word above to see its definition, pronunciation, and examples.
        </div>
      )}

      {recentSearches.length > 0 && (
        <div className="recent-searches">
          <div style={{ marginBottom: '12px', fontWeight: '600' }}>Recent searches:</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {recentSearches.map((word, index) => (
              <button
                key={index}
                onClick={() => handleRecentSearchClick(word)}
                className="recent-search-button"
              >
                {word}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

