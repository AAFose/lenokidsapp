const express = require('express');
const router = express.Router();
const understandingController = require('../controllers/understandingController');

// Public endpoints
router.get('/levels', understandingController.getUnderstandingLevels);
router.get('/levels/:levelId/videos', understandingController.getUnderstandingVideos);
router.get('/videos/:videoId', understandingController.getUnderstandingVideo);
router.get('/videos/:videoId/questions', understandingController.getUnderstandingQuestions);
router.get('/progress/:childId', understandingController.getUnderstandingProgress);
router.post('/reports', understandingController.createUnderstandingReport);

// Admin endpoints
router.post('/admin/levels', understandingController.createUnderstandingLevel);
router.put('/admin/levels/:levelId', understandingController.updateUnderstandingLevel);
router.delete('/admin/levels/:levelId', understandingController.deleteUnderstandingLevel);

router.post('/admin/videos', understandingController.createUnderstandingVideo);
router.put('/admin/videos/:videoId', understandingController.updateUnderstandingVideo);
router.delete('/admin/videos/:videoId', understandingController.deleteUnderstandingVideo);

router.post('/admin/questions', understandingController.createUnderstandingQuestion);
router.put('/admin/questions/:questionId', understandingController.updateUnderstandingQuestion);
router.delete('/admin/questions/:questionId', understandingController.deleteUnderstandingQuestion);

module.exports = router;

