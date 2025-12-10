// controllers/completeSessionController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');

exports.completeSession = async (req, res) => {
  const { childId, levelId, sessionId, score } = req.body;

  if (!childId || !levelId || !sessionId || score === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const completed = score >= 85;
    const progressId = `${childId}_${levelId}_${sessionId}`;
    
    const existing = await cosmosService.getItem('progress', progressId, childId);
    
    const progress = {
      id: progressId,
      childid: childId.toString(),
      levelid: levelId.toString(),
      sessionid: sessionId.toString(),
      score,
      completed,
      updatedAt: new Date().toISOString()
    };

    if (existing) {
      await cosmosService.updateItem('progress', progressId, childId, progress);
    } else {
      progress.createdAt = new Date().toISOString();
      await cosmosService.createItem('progress', progress);
    }

    // Get next session
    const sessions = await cosmosService.getSessionsByLevel(levelId);
    const allProgress = await cosmosService.query('progress', {
      query: 'SELECT * FROM c WHERE c.childid = @childId AND c.levelid = @levelId',
      parameters: [
        { name: '@childId', value: childId.toString() },
        { name: '@levelId', value: levelId.toString() }
      ]
    });

    const progressMap = {};
    allProgress.forEach(p => { progressMap[p.sessionid] = p.completed; });

    let nextSession = sessions.find(s => !progressMap[s.sessionid]);
    if (!nextSession) nextSession = sessions[sessions.length - 1];

    const questions = await cosmosService.getQuestionsBySession(nextSession.sessionid);

    res.json({
      progress: { childId, levelId, sessionId, score, completed },
      nextSession,
      questions
    });
  } catch (error) {
    console.error('Error completing session:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

