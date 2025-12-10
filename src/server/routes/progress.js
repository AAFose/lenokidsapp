const express = require('express');
const router = express.Router();
const progressController = require('../controllers/progressController');

router.post('/update', progressController.updateProgress);
router.get('/:childId', progressController.getChildProgress);

module.exports = router;

