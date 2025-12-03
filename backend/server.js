// server.js
const express = require('express');
const cors = require("cors");
require('dotenv').config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

// Import route files
const levelsRouter = require('./src/routes/levels');
const sessionsRouter = require('./src/routes/sessions');
const progressRouter = require('./src/routes/progress');
const nextSessionRouter = require('./src/routes/nextSession');
const completeSessionRouter = require('./src/routes/completeSession');
const questionRoutes = require("./src/routes/questions");
const answerRoutes = require("./src/routes/answers");
const videoLogsRoutes = require("./src/routes/videoLogs");
const videosRouter = require("./src/routes/video");
const registrationRoutes = require("./src/routes/registrationRoute"); 
const loginRoutes = require('./src/routes/loginRoute');

// Use routes with proper prefixes
app.use('/api/levels', levelsRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/progress', progressRouter);
app.use('/api/next-session', nextSessionRouter);
app.use('/api/complete-session', completeSessionRouter);
app.use('/api/questions', questionRoutes);
app.use('/api/answers', answerRoutes);
app.use('/api/progress', progressRouter);
app.use('/api/video-logs', videoLogsRoutes);
app.use('/api/videos', videosRouter);
app.use('/api/registration', registrationRoutes); 
app.use('/api/login', loginRoutes);

// Root route for quick testing
app.get('/', (req, res) => {
  res.send('API is running!');
});

// Error-handling middleware for debugging
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
