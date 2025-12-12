// Unified server.js - Serves API, React app, and WhatsApp webhook
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const morgan = require('morgan');
const fs = require('fs');
require('dotenv').config();

// Import logger
const logger = require('./src/server/utils/logger');

// Import configurations and services
const { initializeContainers } = require('./src/server/config/cosmosdb');
// PostgreSQL - Optional (for reference/backup, not actively used)
// const { initializeDatabase } = require('./src/server/config/database');
const { initializeWhatsApp } = require('./src/whatsapp/handlers/webhookHandler');
const corsMiddleware = require('./src/server/middleware/cors');
const errorHandler = require('./src/server/middleware/errorHandler');

// Import routes
const apiRouter = require('./src/server/routes/api');
const { router: whatsappRouter } = require('./src/whatsapp/handlers/webhookHandler');

const app = express();
// API server port - use 3001 in dev (React dev server uses 3000), 3000 in production
// Force 3001 in development to avoid conflict with React dev server
const PORT = process.env.PORT || (process.env.NODE_ENV === 'production' ? 3000 : 3001);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Adjust for React app if needed
}));

// CORS
app.use(corsMiddleware);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging - Create access log stream
const accessLogStream = fs.createWriteStream(
  path.join(__dirname, 'logs', `access-${new Date().toISOString().split('T')[0]}.log`),
  { flags: 'a' }
);

// HTTP request logging to file and console
app.use(morgan('combined', {
  stream: accessLogStream,
  skip: (req, res) => res.statusCode < 400 // Only log errors to file in production
}));
app.use(morgan('dev')); // Console logging for development

// Health check
app.get('/api/health', async (req, res) => {
  try {
    // Test PostgreSQL connection
    const { pool } = require('./src/server/config/database');
    await pool.query('SELECT NOW()');
    
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      database: 'postgresql_connected',
      whatsapp: 'ready'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      error: error.message
    });
  }
});

// API Routes
app.use('/api', apiRouter);

// WhatsApp Webhook Routes
app.use('/webhook/whatsapp', whatsappRouter);

// Serve static files from React app build directory (only if it exists)
const clientBuildPath = path.join(__dirname, 'src/client/build');
const buildExists = fs.existsSync(clientBuildPath) && fs.existsSync(path.join(clientBuildPath, 'index.html'));

// Only serve static files if build directory exists (production mode)
if (buildExists) {
  logger.info('📦 Serving React app from build directory');
  
  // Serve static files with proper MIME types
  app.use(express.static(clientBuildPath, {
    setHeaders: (res, filePath) => {
      // Set correct MIME types for JavaScript modules
      if (filePath.endsWith('.js')) {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      } else if (filePath.endsWith('.mjs')) {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      } else if (filePath.endsWith('.css')) {
        res.setHeader('Content-Type', 'text/css; charset=utf-8');
      } else if (filePath.endsWith('.json')) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
    },
    index: false,
    redirect: false
  }));

  // Serve React app for all non-API routes (SPA routing)
  app.get('*', (req, res, next) => {
    // Skip API and webhook routes
    if (req.path.startsWith('/api') || req.path.startsWith('/webhook')) {
      return res.status(404).json({ error: 'API endpoint not found', path: req.path });
    }
    // Skip static file requests
    if (req.path.startsWith('/static/') || req.path.match(/\.(js|css|json|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|map)$/i)) {
      return res.status(404).send('File not found');
    }
    // Serve index.html for all other routes (SPA)
    res.sendFile(path.join(clientBuildPath, 'index.html'), (err) => {
      if (err) {
        logger.error('Error serving index.html', err);
        next(err);
      }
    });
  });
} else {
  // Development mode - React dev server handles frontend
  logger.info('⚛️  Development mode: React dev server should handle frontend');
  logger.info('💡 Run "npm run dev" to start both server and client');
  
  // In development, only serve API routes
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/webhook')) {
      return res.status(404).json({ error: 'API endpoint not found', path: req.path });
    }
    // For non-API routes in dev mode, provide helpful HTML response
    res.status(503).send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>LenoKids - Development Mode</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: #333;
            }
            .container {
              background: white;
              padding: 40px;
              border-radius: 16px;
              box-shadow: 0 20px 60px rgba(0,0,0,0.3);
              max-width: 600px;
              text-align: center;
            }
            h1 { color: #667eea; margin-top: 0; }
            .info { background: #f0f4ff; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .code { background: #1e1e1e; color: #d4d4d4; padding: 15px; border-radius: 8px; font-family: 'Courier New', monospace; margin: 10px 0; }
            .link { color: #667eea; text-decoration: none; font-weight: bold; }
            .link:hover { text-decoration: underline; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🚀 LenoKids Development Server</h1>
            <div class="info">
              <p><strong>Frontend is not available on this port in development mode.</strong></p>
              <p>The React development server should be running separately.</p>
            </div>
            <h3>To start the full application:</h3>
            <div class="code">npm run dev</div>
            <p>This will start both the API server (port ${PORT}) and React dev server (port 3000)</p>
            <h3>Or start them separately:</h3>
            <div class="code">npm run server:dev</div>
            <p style="margin-top: 10px;">Then in another terminal:</p>
            <div class="code">npm run client:dev</div>
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
            <p><strong>API is available at:</strong> <a href="http://localhost:${PORT}/api" class="link">http://localhost:${PORT}/api</a></p>
            <p><strong>Frontend should be at:</strong> <a href="http://localhost:3000" class="link">http://localhost:3000</a></p>
          </div>
        </body>
      </html>
    `);
  });
}

// Error handling middleware
app.use(errorHandler);

// Initialize services and start server
async function startServer() {
  try {
    // Initialize Cosmos DB
    logger.info('🔌 Connecting to Cosmos DB...');
    await initializeContainers();
    logger.info('✅ Connected to Cosmos DB');
    
    // PostgreSQL - Optional (disabled, using Cosmos DB instead)
    // logger.info('🔌 Connecting to PostgreSQL...');
    // const { initializeDatabase } = require('./src/server/config/database');
    // const dbConnected = await initializeDatabase();
    // if (dbConnected) {
    //   logger.info('✅ Connected to PostgreSQL');
    // } else {
    //   logger.warn('⚠️  PostgreSQL not connected - server starting anyway');
    // }

    // Initialize WhatsApp Cloud API
    logger.info('📱 Initializing WhatsApp Cloud API...');
    await initializeWhatsApp();
    logger.info('✅ WhatsApp Cloud API ready');

    // Start server
    app.listen(PORT, () => {
      const startMessage = `🚀 LenoKids Unified Server running on port ${PORT}`;
      logger.info(startMessage);
      logger.info(`📱 API available at http://localhost:${PORT}/api`);
      logger.info(`🌐 Web app available at http://localhost:${PORT}`);
      logger.info(`📲 WhatsApp webhook at http://localhost:${PORT}/webhook/whatsapp`);
      logger.info(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`📝 Logs are being written to: ${path.join(__dirname, 'logs')}`);
    });
  } catch (error) {
    logger.error('❌ Failed to start server', error);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('\n🛑 Shutting down...');
  process.exit(0);
});

// Log uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', error);
  process.exit(1);
});

// Log unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', { reason, promise });
});

