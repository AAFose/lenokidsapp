// controllers/nextSessionController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');

exports.getNextSession = async (req, res) => {
  const { childId, levelId } = req.params;

  try {
    const sessions = await cosmosService.getSessionsByLevel(levelId);
    if (sessions.length === 0) {
      return res.status(404).json({ error: 'No sessions found for this level' });
    }

    const progress = await cosmosService.query('progress', {
      query: 'SELECT * FROM c WHERE c.childid = @childId AND c.levelid = @levelId',
      parameters: [
        { name: '@childId', value: childId },
        { name: '@levelId', value: levelId }
      ]
    });

    const progressMap = {};
    progress.forEach(p => { progressMap[p.sessionid] = p.completed; });

    let nextSession = sessions.find(s => !progressMap[s.sessionid]);
    if (!nextSession) nextSession = sessions[sessions.length - 1];

    const questions = await cosmosService.getQuestionsBySession(nextSession.sessionid);

    res.json({
      session: nextSession,
      questions
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch next session' });
  }
};

