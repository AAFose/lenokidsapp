// Audio utilities for Spelling features

/**
 * Create a SpeechSynthesisUtterance object for a word
 * @param {string} word - The word to speak
 * @param {Object} options - Optional settings (rate, pitch, volume)
 * @returns {SpeechSynthesisUtterance} The utterance object
 */
export const createSpeechUtterance = (word, options = {}) => {
  const utterance = new SpeechSynthesisUtterance(word);
  
  utterance.rate = options.rate || 0.8; // Slightly slower for clarity
  utterance.pitch = options.pitch || 1.0;
  utterance.volume = options.volume || 1.0;
  utterance.lang = options.lang || 'en-US';
  
  return utterance;
};

/**
 * Play audio for a word using Web Speech API
 * @param {string} word - The word to speak
 * @param {Object} options - Optional settings
 * @returns {Promise} Promise that resolves when speech finishes
 */
export const playWordAudio = (word, options = {}) => {
  return new Promise((resolve, reject) => {
    try {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      
      const utterance = createSpeechUtterance(word, options);
      
      utterance.onend = () => {
        resolve();
      };
      
      utterance.onerror = (error) => {
        console.error('Speech synthesis error:', error);
        // Resolve instead of reject to prevent uncaught promise errors
        // The error is already logged for debugging
        resolve();
      };
      
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      console.error('Error playing word audio:', error);
      reject(error);
    }
  });
};

/**
 * Stop any ongoing speech
 */
export const stopAudio = () => {
  try {
    window.speechSynthesis.cancel();
  } catch (error) {
    console.error('Error stopping audio:', error);
  }
};

/**
 * Check if speech synthesis is available
 * @returns {boolean} True if available
 */
export const isSpeechSynthesisAvailable = () => {
  return 'speechSynthesis' in window;
};

