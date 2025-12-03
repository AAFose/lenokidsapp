const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// GET /api/sessions/:levelId → fetch all sessions for a level
router.get('/:levelId', async (req, res) => {
  const { levelId } = req.params;

  try {
    const sessionsResult = await pool.query(
      `SELECT sessionId, name, session_order, difficulty, video_link
       FROM Sessions
       WHERE levelId = $1
       ORDER BY session_order ASC`,
      [levelId]
    );

    if (sessionsResult.rows.length === 0) {
      return res.status(404).json({ error: 'No sessions found for this level' });
    }

    res.json(sessionsResult.rows);
  } catch (err) {
    console.error('Error fetching sessions:', err);
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

// GET /api/sessions/:levelId/:sessionId → fetch a specific session with questions
router.get('/:levelId/:sessionId', async (req, res) => {
  const { levelId, sessionId } = req.params;

  try {
    // Fetch session details including video_link and difficulty
    const sessionResult = await pool.query(
      `SELECT sessionId, session_name, session_order, difficulty, video_link
       FROM Sessions
       WHERE levelId = $1 AND sessionId = $2`,
      [levelId, sessionId]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const session = sessionResult.rows[0];

    // Fetch questions for this session
    const questionsResult = await pool.query(
      `SELECT questionId, question_text, options, correct_answer, explanation
       FROM Questions
       WHERE sessionId = $1
       ORDER BY questionId ASC`,
      [sessionId]
    );

    res.json({
      ...session,
      questions: questionsResult.rows
    });
  } catch (err) {
    console.error('Error fetching session with questions:', err);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
});

module.exports = router;
