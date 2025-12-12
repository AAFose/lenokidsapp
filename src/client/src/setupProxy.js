// Setup proxy for API requests in development
// This proxies /api/* requests to http://localhost:3001
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  app.use(
    '/api',
    createProxyMiddleware({
      target: 'http://localhost:3001',
      changeOrigin: true,
      logLevel: 'debug',
      onProxyReq: (proxyReq, req, res) => {
        console.log(`[PROXY] ${req.method} ${req.url} -> http://localhost:3001${req.url}`);
      },
      onError: (err, req, res) => {
        console.error('[PROXY ERROR]', err.message);
        res.status(500).json({ 
          error: 'Proxy error', 
          message: 'Cannot connect to API server. Make sure the backend is running on port 3001.',
          details: err.message 
        });
      }
    })
  );
};

