// controllers/handwritingController.js - Handwriting feature API endpoints
const { pool } = require('../config/database');

// Get all handwriting levels
exports.getHandwritingLevels = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM handwriting_levels ORDER BY level_order ASC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching handwriting levels:', error);
    res.status(500).json({ error: 'Failed to fetch handwriting levels', details: error.message });
  }
};

// Get all sessions for a level
exports.getHandwritingSessions = async (req, res) => {
  try {
    const { levelId } = req.params;
    const levelIdInt = parseInt(levelId);

    if (isNaN(levelIdInt)) {
      return res.status(400).json({ error: 'Invalid level ID' });
    }

    const result = await pool.query(
      'SELECT * FROM handwriting_sessions WHERE level_id = $1 ORDER BY session_order ASC',
      [levelIdInt]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching handwriting sessions:', error);
    res.status(500).json({ error: 'Failed to fetch handwriting sessions', details: error.message });
  }
};

// Get single session by ID
exports.getHandwritingSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const sessionIdInt = parseInt(sessionId);

    if (isNaN(sessionIdInt)) {
      return res.status(400).json({ error: 'Invalid session ID' });
    }

    const result = await pool.query(
      'SELECT * FROM handwriting_sessions WHERE session_id = $1',
      [sessionIdInt]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching handwriting session:', error);
    res.status(500).json({ error: 'Failed to fetch handwriting session', details: error.message });
  }
};

// Analyze handwriting (lightweight client-side scoring)
// This endpoint receives the image and expected text, returns scoring result
exports.analyzeHandwriting = async (req, res) => {
  try {
    const { imageData, expectedText, childId, levelId, sessionId } = req.body;

    if (!imageData || !expectedText) {
      return res.status(400).json({ error: 'Missing required fields: imageData and expectedText' });
    }

    // Note: Actual scoring happens client-side in handwritingScorer.js
    // This endpoint can be used for logging or future server-side OCR integration
    // For now, we'll return a placeholder response that the client will enhance
    
    // Calculate basic metrics (client will do the actual scoring)
    const expectedLength = expectedText.length;
    
    // Return structure for client-side scoring enhancement
    const analysisResult = {
      score: 0, // Will be calculated client-side
      accuracyRating: 'pending',
      strengths: [],
      improvements: [],
      unlockGame: false, // score >= 85
      canProgress: false, // score >= 50
      expectedText: expectedText,
      expectedLength: expectedLength
    };

    res.json(analysisResult);
  } catch (error) {
    console.error('Error analyzing handwriting:', error);
    res.status(500).json({ error: 'Failed to analyze handwriting', details: error.message });
  }
};

// Save handwriting score
exports.saveHandwritingScore = async (req, res) => {
  try {
    const { childId, levelId, sessionId, score, accuracyRating, feedbackData } = req.body;

    if (!childId || !levelId || !sessionId || score === undefined) {
      return res.status(400).json({ error: 'Missing required fields: childId, levelId, sessionId, score' });
    }

    if (score < 0 || score > 100) {
      return res.status(400).json({ error: 'Score must be between 0 and 100' });
    }

    // Check if score already exists (update) or create new
    const existing = await pool.query(
      'SELECT id FROM handwriting_scores WHERE child_id = $1 AND level_id = $2 AND session_id = $3',
      [childId, levelId, sessionId]
    );

    if (existing.rows.length > 0) {
      // Update existing score
      const result = await pool.query(
        `UPDATE handwriting_scores 
         SET score = $1, accuracy_rating = $2, feedback_data = $3, updated_at = CURRENT_TIMESTAMP
         WHERE child_id = $4 AND level_id = $5 AND session_id = $6
         RETURNING *`,
        [score, accuracyRating || null, feedbackData || null, childId, levelId, sessionId]
      );
      res.json({ success: true, score: result.rows[0] });
    } else {
      // Create new score
      const result = await pool.query(
        `INSERT INTO handwriting_scores (child_id, level_id, session_id, score, accuracy_rating, feedback_data)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [childId, levelId, sessionId, score, accuracyRating || null, feedbackData || null]
      );
      res.json({ success: true, score: result.rows[0] });
    }
  } catch (error) {
    console.error('Error saving handwriting score:', error);
    res.status(500).json({ error: 'Failed to save handwriting score', details: error.message });
  }
};

// Get handwriting progress for a child
exports.getHandwritingProgress = async (req, res) => {
  try {
    const { childId } = req.params;
    const childIdInt = parseInt(childId);

    if (isNaN(childIdInt)) {
      return res.status(400).json({ error: 'Invalid child ID' });
    }

    // Get all scores for this child
    const scoresResult = await pool.query(
      `SELECT hs.*, hl.level_name, hl.level_order, hse.expected_text, hse.session_order
       FROM handwriting_scores hs
       JOIN handwriting_levels hl ON hs.level_id = hl.level_id
       JOIN handwriting_sessions hse ON hs.session_id = hse.session_id
       WHERE hs.child_id = $1
       ORDER BY hl.level_order ASC, hse.session_order ASC`,
      [childIdInt]
    );

    // Group scores by level
    const progressByLevel = {};
    scoresResult.rows.forEach(score => {
      if (!progressByLevel[score.level_id]) {
        progressByLevel[score.level_id] = {
          levelId: score.level_id,
          levelName: score.level_name,
          levelOrder: score.level_order,
          sessions: []
        };
      }
      progressByLevel[score.level_id].sessions.push({
        sessionId: score.session_id,
        sessionOrder: score.session_order,
        expectedText: score.expected_text,
        score: score.score,
        accuracyRating: score.accuracy_rating,
        feedbackData: score.feedback_data,
        completedAt: score.created_at
      });
    });

    // Calculate level completion status
    const levels = await pool.query('SELECT * FROM handwriting_levels ORDER BY level_order ASC');
    const progress = levels.rows.map(level => {
      const levelProgress = progressByLevel[level.level_id] || {
        levelId: level.level_id,
        levelName: level.level_name,
        levelOrder: level.level_order,
        sessions: []
      };

      // Get all sessions for this level
      return pool.query(
        'SELECT * FROM handwriting_sessions WHERE level_id = $1 ORDER BY session_order ASC',
        [level.level_id]
      ).then(sessionsResult => {
        const allSessions = sessionsResult.rows;
        const completedSessions = levelProgress.sessions;
        const sessionScores = allSessions.map(session => {
          const completed = completedSessions.find(s => s.sessionId === session.session_id);
          return completed ? completed.score : null;
        });

        // Check if level is complete (all 5 sessions have scores)
        const isComplete = sessionScores.every(score => score !== null);
        
        // Check if level passed (all scores >= 50)
        const allPassed = isComplete && sessionScores.every(score => score >= 50);
        
        // Calculate average score
        const avgScore = isComplete 
          ? Math.round(sessionScores.reduce((a, b) => a + b, 0) / sessionScores.length)
          : null;

        return {
          ...levelProgress,
          totalSessions: allSessions.length,
          completedSessions: completedSessions.length,
          isComplete,
          allPassed,
          avgScore,
          sessionScores: sessionScores.map((score, idx) => ({
            sessionId: allSessions[idx].session_id,
            sessionOrder: allSessions[idx].session_order,
            expectedText: allSessions[idx].expected_text,
            score
          }))
        };
      });
    });

    const progressData = await Promise.all(progress);
    res.json(progressData);
  } catch (error) {
    console.error('Error fetching handwriting progress:', error);
    res.status(500).json({ error: 'Failed to fetch handwriting progress', details: error.message });
  }
};

// Admin: Create level
exports.createHandwritingLevel = async (req, res) => {
  try {
    const { levelName, levelOrder, description } = req.body;

    if (!levelName || levelOrder === undefined) {
      return res.status(400).json({ error: 'Missing required fields: levelName, levelOrder' });
    }

    const result = await pool.query(
      `INSERT INTO handwriting_levels (level_name, level_order, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [levelName, levelOrder, description || null]
    );

    res.json({ success: true, level: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ error: 'Level name or order already exists' });
    }
    console.error('Error creating handwriting level:', error);
    res.status(500).json({ error: 'Failed to create handwriting level', details: error.message });
  }
};

// Admin: Update level
exports.updateHandwritingLevel = async (req, res) => {
  try {
    const { levelId } = req.params;
    const { levelName, levelOrder, description } = req.body;

    const result = await pool.query(
      `UPDATE handwriting_levels 
       SET level_name = $1, level_order = $2, description = $3, updated_at = CURRENT_TIMESTAMP
       WHERE level_id = $4
       RETURNING *`,
      [levelName, levelOrder, description || null, levelId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Level not found' });
    }

    res.json({ success: true, level: result.rows[0] });
  } catch (error) {
    console.error('Error updating handwriting level:', error);
    res.status(500).json({ error: 'Failed to update handwriting level', details: error.message });
  }
};

// Admin: Delete level
exports.deleteHandwritingLevel = async (req, res) => {
  try {
    const { levelId } = req.params;

    // Check if level has sessions
    const sessionsCheck = await pool.query(
      'SELECT COUNT(*) as count FROM handwriting_sessions WHERE level_id = $1',
      [levelId]
    );

    if (parseInt(sessionsCheck.rows[0].count) > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete level with existing sessions. Please delete sessions first.' 
      });
    }

    const result = await pool.query(
      'DELETE FROM handwriting_levels WHERE level_id = $1 RETURNING *',
      [levelId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Level not found' });
    }

    res.json({ success: true, message: 'Level deleted successfully' });
  } catch (error) {
    console.error('Error deleting handwriting level:', error);
    res.status(500).json({ error: 'Failed to delete handwriting level', details: error.message });
  }
};

// Admin: Create session
exports.createHandwritingSession = async (req, res) => {
  try {
    const { levelId, expectedText, sessionOrder, difficulty } = req.body;

    if (!levelId || !expectedText || sessionOrder === undefined) {
      return res.status(400).json({ error: 'Missing required fields: levelId, expectedText, sessionOrder' });
    }

    const result = await pool.query(
      `INSERT INTO handwriting_sessions (level_id, expected_text, session_order, difficulty)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [levelId, expectedText, sessionOrder, difficulty || 'medium']
    );

    res.json({ success: true, session: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ error: 'Session order already exists for this level' });
    }
    console.error('Error creating handwriting session:', error);
    res.status(500).json({ error: 'Failed to create handwriting session', details: error.message });
  }
};

// Admin: Update session
exports.updateHandwritingSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { levelId, expectedText, sessionOrder, difficulty } = req.body;

    const result = await pool.query(
      `UPDATE handwriting_sessions 
       SET level_id = $1, expected_text = $2, session_order = $3, difficulty = $4, updated_at = CURRENT_TIMESTAMP
       WHERE session_id = $5
       RETURNING *`,
      [levelId, expectedText, sessionOrder, difficulty || 'medium', sessionId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json({ success: true, session: result.rows[0] });
  } catch (error) {
    console.error('Error updating handwriting session:', error);
    res.status(500).json({ error: 'Failed to update handwriting session', details: error.message });
  }
};

// Admin: Delete session
exports.deleteHandwritingSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const result = await pool.query(
      'DELETE FROM handwriting_sessions WHERE session_id = $1 RETURNING *',
      [sessionId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json({ success: true, message: 'Session deleted successfully' });
  } catch (error) {
    console.error('Error deleting handwriting session:', error);
    res.status(500).json({ error: 'Failed to delete handwriting session', details: error.message });
  }
};

