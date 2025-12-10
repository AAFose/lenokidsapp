// controllers/videoLogsController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');

exports.startVideoLog = async (req, res) => {
  const { userId, videoId } = req.body;

  try {
    const logId = `${userId}_${videoId}`;
    const existing = await cosmosService.getItem('videoLogs', logId, userId);

    if (existing) {
      if (!existing.startedat) {
        existing.startedat = new Date().toISOString();
        await cosmosService.updateItem('videoLogs', logId, userId, existing);
      }
      res.status(200).json({ message: "Video start logged successfully", log: existing });
    } else {
      const log = {
        id: logId,
        userid: userId,
        videoid: videoId,
        watched: false,
        startedat: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };
      const created = await cosmosService.createItem('videoLogs', log);
      res.status(200).json({ message: "Video start logged successfully", log: created });
    }
  } catch (error) {
    console.error("Error starting video log:", error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.completeVideoLog = async (req, res) => {
  const { userId, videoId } = req.body;

  try {
    const logId = `${userId}_${videoId}`;
    const existing = await cosmosService.getItem('videoLogs', logId, userId);

    const updates = {
      watched: true,
      completedat: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (existing) {
      const updated = await cosmosService.updateItem('videoLogs', logId, userId, updates);
      res.status(200).json({ message: "Video completion logged successfully", log: updated });
    } else {
      updates.id = logId;
      updates.userid = userId;
      updates.videoid = videoId;
      updates.startedat = new Date().toISOString();
      updates.createdAt = new Date().toISOString();
      const created = await cosmosService.createItem('videoLogs', updates);
      res.status(200).json({ message: "Video completion logged successfully", log: created });
    }
  } catch (error) {
    console.error("Error completing video log:", error);
    res.status(500).json({ error: "Server error" });
  }
};

