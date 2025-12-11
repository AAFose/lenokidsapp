// API Configuration
// In development: setupProxy.js forwards /api to http://localhost:3001
// In production: uses relative path (same server)
const getApiUrl = () => {
  // If REACT_APP_API_URL is set, use it (for custom deployments)
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }
  
  // In development with proxy, relative path works
  // Fallback: if proxy fails, use full URL (uncomment if needed)
  // if (process.env.NODE_ENV === 'development') {
  //   return 'http://localhost:3001/api';
  // }
  
  // In production, same server, so relative path works
  return '/api';
};

export const API_URL = getApiUrl();
export default API_URL;

