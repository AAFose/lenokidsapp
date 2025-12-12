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

