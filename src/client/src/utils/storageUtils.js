// Storage utilities for Spelling & Dictionary features

const STORAGE_KEYS = {
  RECENT_SEARCHES: 'lenoKids_recentSearches',
  WORD_OF_THE_DAY: 'lenoKids_wordOfTheDay'
};

const EXPIRY_TIME = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

/**
 * Get recent searches from localStorage with auto-expiration
 * @returns {Array} Array of recent search words
 */
export const getRecentSearches = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.RECENT_SEARCHES);
    if (!stored) return [];
    
    const searches = JSON.parse(stored);
    const now = Date.now();
    
    // Filter out expired entries (older than 24 hours)
    const validSearches = searches.filter(search => {
      return (now - search.timestamp) < EXPIRY_TIME;
    });
    
    // Update localStorage with only valid searches
    if (validSearches.length !== searches.length) {
      localStorage.setItem(STORAGE_KEYS.RECENT_SEARCHES, JSON.stringify(validSearches));
    }
    
    return validSearches.map(search => search.word);
  } catch (error) {
    console.error('Error getting recent searches:', error);
    return [];
  }
};

/**
 * Add a word to recent searches
 * @param {string} word - The word to add
 */
export const addRecentSearch = (word) => {
  try {
    if (!word || !word.trim()) return;
    
    const wordLower = word.toLowerCase().trim();
    const searches = getRecentSearches();
    
    // Remove if already exists
    const filtered = searches.filter(w => w.toLowerCase() !== wordLower);
    
    // Add to beginning
    const updated = [
      { word: wordLower, timestamp: Date.now() },
      ...filtered.map(w => ({ word: w, timestamp: Date.now() }))
    ].slice(0, 10); // Keep only last 10
    
    localStorage.setItem(STORAGE_KEYS.RECENT_SEARCHES, JSON.stringify(updated));
  } catch (error) {
    console.error('Error adding recent search:', error);
  }
};

/**
 * Get word of the day from localStorage
 * @returns {Object|null} Word of the day object or null
 */
export const getWordOfTheDay = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.WORD_OF_THE_DAY);
    if (!stored) return null;
    
    const data = JSON.parse(stored);
    const today = new Date().toDateString();
    
    // Check if word is from today
    if (data.date === today) {
      return data.word;
    }
    
    return null; // Expired, need new word
  } catch (error) {
    console.error('Error getting word of the day:', error);
    return null;
  }
};

/**
 * Set word of the day in localStorage
 * @param {string} word - The word to set as word of the day
 */
export const setWordOfTheDay = (word) => {
  try {
    if (!word) return;
    
    const data = {
      word: word.toLowerCase(),
      date: new Date().toDateString()
    };
    
    localStorage.setItem(STORAGE_KEYS.WORD_OF_THE_DAY, JSON.stringify(data));
  } catch (error) {
    console.error('Error setting word of the day:', error);
  }
};

/**
 * Clear recent searches
 */
export const clearRecentSearches = () => {
  try {
    localStorage.removeItem(STORAGE_KEYS.RECENT_SEARCHES);
  } catch (error) {
    console.error('Error clearing recent searches:', error);
  }
};

