const express = require('express');
const router = express.Router();
const progressController = require('../controllers/progressController');

// Route to update or insert progress
router.post('/update', progressController.updateProgress);

// Route to get all progress for a child
router.get('/:childId', progressController.getChildProgress);

module.exports = router;
