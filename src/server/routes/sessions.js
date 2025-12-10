const express = require('express');
const router = express.Router();
const sessionsController = require('../controllers/sessionsController');

router.get('/:levelId', sessionsController.getSessionsByLevel);
router.get('/:levelId/:sessionId', sessionsController.getSessionById);
router.post('/', sessionsController.createSession);
router.put('/:sessionId', sessionsController.updateSession);
router.delete('/:sessionId', sessionsController.deleteSession);

module.exports = router;

