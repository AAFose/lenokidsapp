const express = require('express');
const router = express.Router();
const speakingController = require('../controllers/speakingController');

// Public endpoints
router.get('/levels', speakingController.getSpeakingLevels);
router.get('/levels/:levelId/exercises', speakingController.getSpeakingExercises);
router.get('/exercises/:exerciseId', speakingController.getSpeakingExercise);
router.get('/progress/:childId', speakingController.getSpeakingProgress);
router.post('/reports', speakingController.createSpeakingReport);

// Admin endpoints
router.post('/admin/levels', speakingController.createSpeakingLevel);
router.put('/admin/levels/:levelId', speakingController.updateSpeakingLevel);
router.delete('/admin/levels/:levelId', speakingController.deleteSpeakingLevel);

router.post('/admin/exercises', speakingController.createSpeakingExercise);
router.put('/admin/exercises/:exerciseId', speakingController.updateSpeakingExercise);
router.delete('/admin/exercises/:exerciseId', speakingController.deleteSpeakingExercise);

module.exports = router;

