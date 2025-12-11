// Cache busting utility for development
// This helps ensure fresh content is loaded during development

export const clearCache = () => {
  if ('caches' in window) {
    caches.keys().then((names) => {
      names.forEach((name) => {
        caches.delete(name);
      });
    });
  }
  
  // Force reload if service worker is registered
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => {
        registration.unregister();
      });
    });
  }
};

// Add timestamp to force reload
export const getCacheBuster = () => {
  return `?v=${Date.now()}`;
};

// Development mode: clear cache on load
if (process.env.NODE_ENV === 'development') {
  if (typeof window !== 'undefined') {
    // Clear cache on page load in development
    window.addEventListener('load', () => {
      clearCache();
    });
  }
}

