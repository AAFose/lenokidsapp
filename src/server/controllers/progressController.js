// controllers/progressController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');

exports.updateProgress = async (req, res) => {
  let { childId, levelId, sessionId, completed, score } = req.body;

  childId = childId.toString();
  levelId = levelId.toString();
  sessionId = sessionId.toString();
  completed = Boolean(completed);
  score = Number(score || 0);

  try {
    const progressId = `${childId}_${levelId}_${sessionId}`;
    const existing = await cosmosService.getItem('progress', progressId, childId);

    const progress = {
      id: progressId,
      childid: childId,
      levelid: levelId,
      sessionid: sessionId,
      completed,
      score,
      updatedAt: new Date().toISOString()
    };

    if (existing) {
      const updated = await cosmosService.updateItem('progress', progressId, childId, progress);
      res.json({
        success: true,
        message: "Progress updated successfully",
        progress: updated,
      });
    } else {
      progress.createdAt = new Date().toISOString();
      const created = await cosmosService.createItem('progress', progress);
      res.json({
        success: true,
        message: "Progress created successfully",
        progress: created,
      });
    }
  } catch (error) {
    console.error("Error updating progress:", error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getChildProgress = async (req, res) => {
  const childId = req.params.childId.toString();

  try {
    const progress = await cosmosService.query('progress', {
      query: 'SELECT * FROM c WHERE c.childid = @childId ORDER BY c.levelid ASC, c.sessionid ASC',
      parameters: [{ name: '@childId', value: childId }]
    });

    res.json(progress);
  } catch (error) {
    console.error("Error fetching child progress:", error);
    res.status(500).json({ error: "Server error" });
  }
};

