const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// GET /api/next-session/:childId/:levelId
router.get('/:childId/:levelId', async (req, res) => {
  const { childId, levelId } = req.params;

  try {
    // 1️⃣ Get all sessions for the level
    const sessionsResult = await pool.query(
      `SELECT sessionId, session_name, session_order, difficulty, video_link
       FROM Sessions
       WHERE levelId = $1
       ORDER BY session_order ASC`,
      [levelId]
    );

    const sessions = sessionsResult.rows;
    if (sessions.length === 0) {
      return res.status(404).json({ error: 'No sessions found for this level' });
    }

    // 2️⃣ Get child progress for this level
    const progressResult = await pool.query(
      `SELECT sessionId, completed
       FROM Progress
       WHERE childId = $1 AND levelId = $2`,
      [childId, levelId]
    );

    const progressMap = {};
    progressResult.rows.forEach(p => {
      progressMap[p.sessionId] = p.completed;
    });

    // 3️⃣ Find the first incomplete session
    let nextSession = sessions.find(s => !progressMap[s.sessionId]);

    // If all sessions completed, return the last session
    if (!nextSession) {
      nextSession = sessions[sessions.length - 1];
    }

    // 4️⃣ Get questions for this session
    const questionsResult = await pool.query(
      `SELECT questionId, question_text, options, correct_answer, explanation
       FROM Questions
       WHERE sessionId = $1
       ORDER BY questionId ASC`,
      [nextSession.sessionId]
    );

    // 5️⃣ Return session + questions
    res.json({
      session: nextSession,
      questions: questionsResult.rows
    });

  } catch (err) {
    console.error('Error fetching next session:', err);
    res.status(500).json({ error: 'Failed to fetch next session' });
  }
});

module.exports = router;
