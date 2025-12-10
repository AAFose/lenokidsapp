const express = require('express');
const router = express.Router();
const { saveStoryFeedback, getStoryFeedback } = require('../controllers/storyFeedbackController');

router.post('/', saveStoryFeedback);
router.get('/child/:childId', getStoryFeedback);

module.exports = router;

