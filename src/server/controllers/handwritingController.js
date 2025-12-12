// controllers/handwritingController.js - Handwriting feature API endpoints (Cosmos DB)
const cosmosService = require('../services/cosmosService');

// Get all handwriting levels
exports.getHandwritingLevels = async (req, res) => {
  try {
    const levels = await cosmosService.query('handwritingLevels', {
      query: 'SELECT * FROM c ORDER BY c.level_order ASC'
    });
    
    // Log for debugging
    console.log(`✅ Fetched ${levels.length} handwriting level(s)`);
    if (levels.length > 0) {
      console.log('Sample level:', { 
        id: levels[0].id, 
        level_id: levels[0].level_id, 
        level_name: levels[0].level_name 
      });
    }
    
    res.json(levels);
  } catch (error) {
    console.error('❌ Error fetching handwriting levels:', error);
    res.status(500).json({ error: 'Failed to fetch handwriting levels', details: error.message });
  }
};

// Get all sessions for a level
exports.getHandwritingSessions = async (req, res) => {
  try {
    const { levelId } = req.params;
    const levelIdStr = String(levelId);
    const levelIdNum = isNaN(parseInt(levelId)) ? null : parseInt(levelId);

    // Try string format first
    let sessions = await cosmosService.query('handwritingSessions', {
      query: 'SELECT * FROM c WHERE c.level_id = @levelId ORDER BY c.session_order ASC',
      parameters: [{ name: '@levelId', value: levelIdStr }]
    });

    // If not found, try numeric format
    if (sessions.length === 0 && levelIdNum !== null) {
      sessions = await cosmosService.query('handwritingSessions', {
        query: 'SELECT * FROM c WHERE c.level_id = @levelId ORDER BY c.session_order ASC',
        parameters: [{ name: '@levelId', value: levelIdNum }]
      });
    }

    console.log(`✅ Fetched ${sessions.length} handwriting session(s) for level ${levelId}`);
    if (sessions.length > 0) {
      console.log('Sample session:', { 
        id: sessions[0].id, 
        session_id: sessions[0].session_id, 
        level_id: sessions[0].level_id,
        expected_text: sessions[0].expected_text 
      });
    }

    res.json(sessions);
  } catch (error) {
    console.error('❌ Error fetching handwriting sessions:', error);
    res.status(500).json({ error: 'Failed to fetch handwriting sessions', details: error.message });
  }
};

// Get single session by ID
exports.getHandwritingSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const sessionIdStr = String(sessionId);

    // Need to query to find session (partition key is level_id, not session_id)
    const sessions = await cosmosService.query('handwritingSessions', {
      query: 'SELECT * FROM c WHERE c.session_id = @sessionId',
      parameters: [{ name: '@sessionId', value: sessionIdStr }]
    });

    if (sessions.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json(sessions[0]);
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

    const childIdStr = String(childId);
    const levelIdStr = String(levelId);
    const sessionIdStr = String(sessionId);
    const scoreId = `${childIdStr}_${levelIdStr}_${sessionIdStr}`;

    // Check if score already exists
    const existing = await cosmosService.getItem('handwritingScores', scoreId, childIdStr);

    if (existing) {
      // Update existing score
      const updated = {
        ...existing,
        score: Number(score),
        accuracy_rating: accuracyRating || null,
        accuracyRating: accuracyRating || null, // Also include camelCase
        feedback_data: feedbackData || null,
        feedbackData: feedbackData || null, // Also include camelCase
        updated_at: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const result = await cosmosService.updateItem('handwritingScores', scoreId, childIdStr, updated);
      res.json({ success: true, score: result });
    } else {
      // Create new score
      const newScore = {
        id: scoreId,
        child_id: childIdStr,
        childId: childIdStr, // Also include camelCase
        level_id: levelIdStr,
        levelId: levelIdStr, // Also include camelCase
        session_id: sessionIdStr,
        sessionId: sessionIdStr, // Also include camelCase
        score: Number(score),
        accuracy_rating: accuracyRating || null,
        accuracyRating: accuracyRating || null,
        feedback_data: feedbackData || null,
        feedbackData: feedbackData || null,
        created_at: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const result = await cosmosService.createItem('handwritingScores', newScore);
      res.json({ success: true, score: result });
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
    const childIdStr = String(childId);

    // Get all scores for this child
    const scores = await cosmosService.query('handwritingScores', {
      query: 'SELECT * FROM c WHERE c.child_id = @childId',
      parameters: [{ name: '@childId', value: childIdStr }]
    });

    // Get all levels
    const levels = await cosmosService.query('handwritingLevels', {
      query: 'SELECT * FROM c ORDER BY c.level_order ASC'
    });

    // Build progress data
    const progressData = await Promise.all(levels.map(async (level) => {
      const levelIdStr = String(level.level_id);
      
      // Get sessions for this level
      const sessions = await cosmosService.query('handwritingSessions', {
        query: 'SELECT * FROM c WHERE c.level_id = @levelId ORDER BY c.session_order ASC',
        parameters: [{ name: '@levelId', value: levelIdStr }]
      });

      // Get scores for this level
      const levelScores = scores.filter(s => String(s.level_id) === levelIdStr);

      // Map session scores
      const sessionScores = sessions.map(session => {
        const score = levelScores.find(s => String(s.session_id) === String(session.session_id));
        return {
          sessionId: session.session_id,
          sessionOrder: session.session_order,
          expectedText: session.expected_text,
          score: score ? score.score : null,
          accuracyRating: score ? score.accuracy_rating : null,
          feedbackData: score ? score.feedback_data : null,
          completedAt: score ? score.created_at : null
        };
      });

      // Check if level is complete (all sessions have scores)
      const isComplete = sessionScores.every(s => s.score !== null);
      
      // Check if level passed (all scores >= 50)
      const allPassed = isComplete && sessionScores.every(s => s.score >= 50);
      
      // Calculate average score
      const avgScore = isComplete 
        ? Math.round(sessionScores.reduce((a, b) => a + (b.score || 0), 0) / sessionScores.length)
        : null;

      return {
        levelId: level.level_id,
        levelName: level.level_name,
        levelOrder: level.level_order,
        totalSessions: sessions.length,
        completedSessions: levelScores.length,
        isComplete,
        allPassed,
        avgScore,
        sessionScores
      };
    }));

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

    const levelId = String(Date.now());
    const level = {
      id: levelId,
      level_id: Number(levelId),
      level_name: levelName,
      levelName: levelName, // Also include camelCase
      level_order: Number(levelOrder),
      levelOrder: Number(levelOrder), // Also include camelCase
      description: description || null,
      created_at: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('handwritingLevels', level);
    res.json({ success: true, level: created });
  } catch (error) {
    console.error('Error creating handwriting level:', error);
    res.status(500).json({ error: 'Failed to create handwriting level', details: error.message });
  }
};

// Admin: Update level
exports.updateHandwritingLevel = async (req, res) => {
  try {
    const { levelId } = req.params;
    const { levelName, levelOrder, description } = req.body;
    const levelIdStr = String(levelId);

    const existing = await cosmosService.getItem('handwritingLevels', levelIdStr, levelIdStr);
    
    if (!existing) {
      return res.status(404).json({ error: 'Level not found' });
    }

    const updated = {
      ...existing,
      ...(levelName !== undefined && { 
        level_name: levelName,
        levelName: levelName 
      }),
      ...(levelOrder !== undefined && { 
        level_order: Number(levelOrder),
        levelOrder: Number(levelOrder)
      }),
      ...(description !== undefined && { description }),
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const result = await cosmosService.updateItem('handwritingLevels', levelIdStr, levelIdStr, updated);
    res.json({ success: true, level: result });
  } catch (error) {
    console.error('Error updating handwriting level:', error);
    res.status(500).json({ error: 'Failed to update handwriting level', details: error.message });
  }
};

// Admin: Delete level
exports.deleteHandwritingLevel = async (req, res) => {
  try {
    const { levelId } = req.params;
    const levelIdStr = String(levelId);

    // Check if level has sessions
    const sessions = await cosmosService.query('handwritingSessions', {
      query: 'SELECT * FROM c WHERE c.level_id = @levelId',
      parameters: [{ name: '@levelId', value: levelIdStr }]
    });

    if (sessions.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete level with existing sessions. Please delete sessions first.' 
      });
    }

    const existing = await cosmosService.getItem('handwritingLevels', levelIdStr, levelIdStr);
    if (!existing) {
      return res.status(404).json({ error: 'Level not found' });
    }

    await cosmosService.deleteItem('handwritingLevels', levelIdStr, levelIdStr);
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

    const sessionId = String(Date.now());
    const levelIdStr = String(levelId);
    
    const session = {
      id: sessionId,
      session_id: Number(sessionId),
      sessionId: Number(sessionId), // Also include camelCase
      level_id: Number(levelId),
      levelId: Number(levelId), // Also include camelCase
      expected_text: expectedText,
      expectedText: expectedText, // Also include camelCase
      session_order: Number(sessionOrder),
      sessionOrder: Number(sessionOrder), // Also include camelCase
      difficulty: difficulty || 'medium',
      created_at: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('handwritingSessions', session);
    res.json({ success: true, session: created });
  } catch (error) {
    console.error('Error creating handwriting session:', error);
    res.status(500).json({ error: 'Failed to create handwriting session', details: error.message });
  }
};

// Admin: Update session
exports.updateHandwritingSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { levelId, expectedText, sessionOrder, difficulty } = req.body;
    const sessionIdStr = String(sessionId);

    // Get existing session to find partition key
    const sessions = await cosmosService.query('handwritingSessions', {
      query: 'SELECT * FROM c WHERE c.session_id = @sessionId',
      parameters: [{ name: '@sessionId', value: sessionIdStr }]
    });

    if (sessions.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const existing = sessions[0];
    const partitionKey = String(existing.level_id || levelId);

    const updated = {
      ...existing,
      ...(levelId !== undefined && { 
        level_id: Number(levelId),
        levelId: Number(levelId)
      }),
      ...(expectedText !== undefined && { 
        expected_text: expectedText,
        expectedText: expectedText
      }),
      ...(sessionOrder !== undefined && { 
        session_order: Number(sessionOrder),
        sessionOrder: Number(sessionOrder)
      }),
      ...(difficulty !== undefined && { difficulty: difficulty || 'medium' }),
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const result = await cosmosService.updateItem('handwritingSessions', sessionIdStr, partitionKey, updated);
    res.json({ success: true, session: result });
  } catch (error) {
    console.error('Error updating handwriting session:', error);
    res.status(500).json({ error: 'Failed to update handwriting session', details: error.message });
  }
};

// Admin: Delete session
exports.deleteHandwritingSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const sessionIdStr = String(sessionId);

    // Get session to find partition key
    const sessions = await cosmosService.query('handwritingSessions', {
      query: 'SELECT * FROM c WHERE c.session_id = @sessionId',
      parameters: [{ name: '@sessionId', value: sessionIdStr }]
    });

    if (sessions.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const session = sessions[0];
    const partitionKey = String(session.level_id);

    await cosmosService.deleteItem('handwritingSessions', sessionIdStr, partitionKey);
    res.json({ success: true, message: 'Session deleted successfully' });
  } catch (error) {
    console.error('Error deleting handwriting session:', error);
    res.status(500).json({ error: 'Failed to delete handwriting session', details: error.message });
  }
};
