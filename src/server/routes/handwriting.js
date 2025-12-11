// routes/handwriting.js - Handwriting feature API routes
const express = require('express');
const router = express.Router();
const handwritingController = require('../controllers/handwritingController');

// Public endpoints (for children)
router.get('/levels', handwritingController.getHandwritingLevels);
router.get('/sessions/:levelId', handwritingController.getHandwritingSessions);
router.get('/sessions/single/:sessionId', handwritingController.getHandwritingSession);
router.get('/progress/:childId', handwritingController.getHandwritingProgress);

// Analysis endpoint (can be enhanced with server-side OCR later)
router.post('/analyze', handwritingController.analyzeHandwriting);

// Score saving
router.post('/scores', handwritingController.saveHandwritingScore);

// Admin endpoints (for managing content)
router.post('/admin/levels', handwritingController.createHandwritingLevel);
router.put('/admin/levels/:levelId', handwritingController.updateHandwritingLevel);
router.delete('/admin/levels/:levelId', handwritingController.deleteHandwritingLevel);

router.post('/admin/sessions', handwritingController.createHandwritingSession);
router.put('/admin/sessions/:sessionId', handwritingController.updateHandwritingSession);
router.delete('/admin/sessions/:sessionId', handwritingController.deleteHandwritingSession);

module.exports = router;

