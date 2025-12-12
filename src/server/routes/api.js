// Main API Router - Aggregates all routes
const express = require('express');
const router = express.Router();

// Import all route modules
const levelsRouter = require('./levels');
const sessionsRouter = require('./sessions');
const progressRouter = require('./progress');
const nextSessionRouter = require('./nextSession');
const completeSessionRouter = require('./completeSession');
const questionRoutes = require('./questions');
const answerRoutes = require('./answers');
const videoLogsRoutes = require('./videoLogs');
const videosRouter = require('./video');
const mediaRouter = require('./media');
const registrationRoutes = require('./registrationRoute');
const loginRoutes = require('./loginRoute');
const storyFeedbackRoutes = require('./storyFeedback');
const spellingWordsRoutes = require('./spellingWords');
const handwritingRouter = require('./handwriting');
const understandingRouter = require('./understanding');
const speakingRouter = require('./speaking');

// Mount all routes
router.use('/levels', levelsRouter);
router.use('/sessions', sessionsRouter);
router.use('/progress', progressRouter);
router.use('/next-session', nextSessionRouter);
router.use('/complete-session', completeSessionRouter);
router.use('/questions', questionRoutes);
router.use('/answers', answerRoutes);
router.use('/video-logs', videoLogsRoutes);
router.use('/videos', videosRouter);
router.use('/media', mediaRouter);
router.use('/registration', registrationRoutes);
router.use('/login', loginRoutes);
router.use('/story-feedback', storyFeedbackRoutes);
router.use('/spelling-words', spellingWordsRoutes);
router.use('/handwriting', handwritingRouter);
router.use('/understanding', understandingRouter);
router.use('/speaking', speakingRouter);

module.exports = router;

