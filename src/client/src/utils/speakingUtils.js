// Audio recording and playback utilities for Speaking feature

/**
 * Request microphone permission and get media stream
 * @returns {Promise<MediaStream>} Media stream
 */
export const requestMicrophoneAccess = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    return stream;
  } catch (error) {
    console.error('Error accessing microphone:', error);
    throw new Error('Microphone access denied or not available');
  }
};

/**
 * Check if MediaRecorder is supported
 * @returns {boolean} True if supported
 */
export const isMediaRecorderSupported = () => {
  return typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported;
};

/**
 * Check if getUserMedia is supported
 * @returns {boolean} True if supported
 */
export const isGetUserMediaSupported = () => {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
};

/**
 * Record audio using MediaRecorder API
 * @param {MediaStream} stream - Media stream from getUserMedia
 * @param {number} maxDuration - Maximum recording duration in milliseconds (optional)
 * @returns {Promise<{blob: Blob, url: string, duration: number}>} Promise that resolves with recording result, also has controls property
 */
export const recordAudio = (stream, maxDuration = 60000) => {
  let mediaRecorder;
  let maxDurationTimer = null;
  
  const promise = new Promise((resolve, reject) => {
    try {
      // Find the best supported mime type
      const mimeTypes = [
        'audio/webm',
        'audio/webm;codecs=opus',
        'audio/ogg;codecs=opus',
        'audio/mp4',
        'audio/wav'
      ];
      
      let selectedMimeType = '';
      for (const mimeType of mimeTypes) {
        if (MediaRecorder.isTypeSupported(mimeType)) {
          selectedMimeType = mimeType;
          break;
        }
      }

      if (!selectedMimeType) {
        selectedMimeType = ''; // Let browser choose default
      }

      mediaRecorder = new MediaRecorder(stream, {
        mimeType: selectedMimeType
      });

      const chunks = [];
      const startTime = Date.now();

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: selectedMimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const duration = Date.now() - startTime;
        
        if (maxDurationTimer) clearTimeout(maxDurationTimer);
        resolve({ blob, url, duration });
      };

      mediaRecorder.onerror = (error) => {
        console.error('MediaRecorder error:', error);
        if (maxDurationTimer) clearTimeout(maxDurationTimer);
        reject(error);
      };

      mediaRecorder.start();

      // Auto-stop after max duration
      if (maxDuration) {
        maxDurationTimer = setTimeout(() => {
          if (mediaRecorder && mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
          }
        }, maxDuration);
      }
    } catch (error) {
      console.error('Error starting recording:', error);
      if (maxDurationTimer) clearTimeout(maxDurationTimer);
      reject(error);
    }
  });

  // Add controls to the promise
  promise.stop = () => {
    if (maxDurationTimer) clearTimeout(maxDurationTimer);
    if (mediaRecorder && (mediaRecorder.state === 'recording' || mediaRecorder.state === 'paused')) {
      mediaRecorder.stop();
    }
  };

  promise.pause = () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.pause();
    }
  };

  promise.resume = () => {
    if (mediaRecorder && mediaRecorder.state === 'paused') {
      mediaRecorder.resume();
    }
  };

  promise.state = () => mediaRecorder ? mediaRecorder.state : 'inactive';

  return promise;
};

/**
 * Stop a media stream
 * @param {MediaStream} stream - Media stream to stop
 */
export const stopMediaStream = (stream) => {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
  }
};

/**
 * Play audio from URL or Blob
 * @param {string|Blob} audioSource - URL string or Blob object
 * @returns {Promise<void>} Promise that resolves when playback ends
 */
export const playAudio = (audioSource) => {
  return new Promise((resolve, reject) => {
    try {
      const audio = new Audio();
      
      // Handle both URL strings and Blob objects
      if (audioSource instanceof Blob) {
        audio.src = URL.createObjectURL(audioSource);
      } else {
        audio.src = audioSource;
      }

      audio.onended = () => {
        if (audioSource instanceof Blob) {
          URL.revokeObjectURL(audio.src);
        }
        resolve();
      };

      audio.onerror = (error) => {
        console.error('Audio playback error:', error);
        if (audioSource instanceof Blob) {
          URL.revokeObjectURL(audio.src);
        }
        reject(error);
      };

      audio.play().catch(reject);
    } catch (error) {
      console.error('Error playing audio:', error);
      reject(error);
    }
  });
};

/**
 * Stop audio playback
 * @param {HTMLAudioElement} audioElement - Audio element to stop (optional)
 */
export const stopAudio = (audioElement = null) => {
  if (audioElement) {
    audioElement.pause();
    audioElement.currentTime = 0;
  }
};

/**
 * Play text-to-speech using Web Speech API
 * @param {string} text - Text to speak
 * @param {Object} options - Speech options (rate, pitch, volume, lang)
 * @returns {Promise<void>} Promise that resolves when speech finishes
 */
export const speakText = (text, options = {}) => {
  return new Promise((resolve, reject) => {
    try {
      if (!('speechSynthesis' in window)) {
        reject(new Error('Speech synthesis not supported'));
        return;
      }

      window.speechSynthesis.cancel(); // Cancel any ongoing speech

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = options.rate || 0.8;
      utterance.pitch = options.pitch || 1.0;
      utterance.volume = options.volume || 1.0;
      utterance.lang = options.lang || 'en-US';

      utterance.onend = () => {
        resolve();
      };

      utterance.onerror = (error) => {
        console.error('Speech synthesis error:', error);
        resolve(); // Resolve instead of reject to prevent uncaught errors
      };

      window.speechSynthesis.speak(utterance);
    } catch (error) {
      console.error('Error in text-to-speech:', error);
      reject(error);
    }
  });
};

/**
 * Stop text-to-speech
 */
export const stopSpeaking = () => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};

/**
 * Check if SpeechRecognition is supported
 */
export const isSpeechRecognitionSupported = () => {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  return Boolean(SpeechRec);
};

/**
 * Start speech recognition (one-shot) using Web Speech API
 * @param {Object} options
 * @param {string} options.lang - language code (default en-US)
 * @param {number} options.timeoutMs - max duration in ms (default 8000)
 * @returns {Promise<{transcript: string, confidence: number}>}
 */
export const startSpeechRecognition = ({ lang = 'en-US', timeoutMs = 8000 } = {}) => {
  return new Promise((resolve, reject) => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      reject(new Error('Speech recognition not supported'));
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    let timeoutId = null;

    const cleanup = () => {
      if (timeoutId) clearTimeout(timeoutId);
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
    };

    recognition.onresult = (event) => {
      cleanup();
      const result = event.results[0][0];
      resolve({ transcript: result.transcript || '', confidence: result.confidence || 0 });
    };

    recognition.onerror = (event) => {
      cleanup();
      reject(new Error(event.error || 'Speech recognition error'));
    };

    recognition.onend = () => {
      cleanup();
    };

    timeoutId = setTimeout(() => {
      try { recognition.stop(); } catch (_) {}
      cleanup();
      reject(new Error('Speech recognition timed out'));
    }, timeoutMs);

    try {
      recognition.start();
    } catch (err) {
      cleanup();
      reject(err);
    }
  });
};

/**
 * Compute normalized Levenshtein similarity between 0 and 1
 * @param {string} a
 * @param {string} b
 */
export const similarity = (a, b) => {
  const s1 = (a || '').trim().toLowerCase();
  const s2 = (b || '').trim().toLowerCase();
  if (!s1 && !s2) return 1;
  if (!s1 || !s2) return 0;

  const len1 = s1.length;
  const len2 = s2.length;
  const dist = levenshtein(s1, s2);
  const maxLen = Math.max(len1, len2);
  return 1 - dist / maxLen;
};

/**
 * Levenshtein distance (iterative DP)
 */
function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

