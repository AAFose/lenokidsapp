const pool = require('../config/database');

// Complete a session + return next session with questions
exports.completeSession = async (childId, levelId, sessionId, score) => {
  if (!childId || !levelId || !sessionId || score === undefined) {
    throw { status: 400, message: 'Missing required fields' };
  }

  // Check existing progress
  const existing = await pool.query(
    `SELECT * FROM Progress WHERE childId = $1 AND levelId = $2 AND sessionId = $3`,
    [childId, levelId, sessionId]
  );

  const completed = score >= 85;

  if (existing.rows.length > 0) {
    await pool.query(
      `UPDATE Progress
       SET score = $1, completed = $2, updated_at = CURRENT_TIMESTAMP
       WHERE childId = $3 AND levelId = $4 AND sessionId = $5`,
      [score, completed, childId, levelId, sessionId]
    );
  } else {
    await pool.query(
      `INSERT INTO Progress (childId, levelId, sessionId, score, completed)
       VALUES ($1, $2, $3, $4, $5)`,
      [childId, levelId, sessionId, score, completed]
    );
  }

  // Fetch next session logic
  const sessionsResult = await pool.query(
    `SELECT sessionId, session_name, session_order, difficulty, video_link
     FROM Sessions
     WHERE levelId = $1
     ORDER BY session_order ASC`,
    [levelId]
  );
  const sessions = sessionsResult.rows;

  const progressResult = await pool.query(
    `SELECT sessionId, completed FROM Progress WHERE childId = $1 AND levelId = $2`,
    [childId, levelId]
  );

  const progressMap = {};
  progressResult.rows.forEach(p => (progressMap[p.sessionId] = p.completed));

  let nextSession = sessions.find(s => !progressMap[s.sessionId]);
  if (!nextSession) nextSession = sessions[sessions.length - 1];

  const questionsResult = await pool.query(
    `SELECT questionId, question_text, options, correct_answer, explanation
     FROM Questions
     WHERE sessionId = $1
     ORDER BY questionId ASC`,
    [nextSession.sessionId]
  );

  return {
    progress: { childId, levelId, sessionId, score, completed },
    nextSession,
    questions: questionsResult.rows
  };
};
