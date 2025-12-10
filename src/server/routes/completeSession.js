const express = require('express');
const router = express.Router();
const { completeSession } = require('../controllers/completeSessionController');

router.post('/', async (req, res) => {
  const { childId, levelId, sessionId, score } = req.body;

  try {
    const result = await completeSession(childId, levelId, sessionId, score);
    res.json({ message: 'Progress saved successfully', ...result });
  } catch (err) {
    console.error('Error completing session:', err);
    res.status(err.status || 500).json({ error: err.message || 'Failed to complete session' });
  }
});

module.exports = router;

