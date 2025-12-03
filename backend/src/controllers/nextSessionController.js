const pool = require('../config/database');

exports.getNextSession = async (req, res) => {
  const { childId, levelId } = req.params;
  if (isNaN(childId) || isNaN(levelId)) return res.status(400).json({ error: 'Invalid ID' });

  try {
    const sessionsResult = await pool.query(
      `SELECT sessionid, session_name, session_order, difficulty, video_link
       FROM sessions
       WHERE levelid = $1
       ORDER BY session_order ASC`,
      [levelId]
    );

    const sessions = sessionsResult.rows;
    if (sessions.length === 0) return res.status(404).json({ error: 'No sessions found for this level' });

    const progressResult = await pool.query(
      `SELECT sessionid, completed
       FROM progress
       WHERE childid = $1 AND levelid = $2`,
      [childId, levelId]
    );

    const progressMap = {};
    progressResult.rows.forEach(p => { progressMap[p.sessionid] = p.completed; });

    let nextSession = sessions.find(s => !progressMap[s.sessionid]);
    if (!nextSession) nextSession = sessions[sessions.length - 1];

    const questionsResult = await pool.query(
      `SELECT questionid, question_text, options, correct_answer, explanation
       FROM questions
       WHERE sessionid = $1
       ORDER BY questionid ASC`,
      [nextSession.sessionid]
    );

    res.json({
      session: nextSession,
      questions: questionsResult.rows
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch next session' });
  }
};
