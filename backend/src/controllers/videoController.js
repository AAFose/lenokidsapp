const pool = require("../config/database");

// ================================
// Get all videos
// ================================
exports.getAllVideos = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT v.*, s.title AS sessiontitle, l.title AS leveltitle
       FROM videos v
       LEFT JOIN sessions s ON v.sessionid = s.sessionid
       LEFT JOIN levels l ON s.levelid = l.levelid
       ORDER BY v.levelid, v.sessionid, v.videoid ASC`
    );

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error fetching videos:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// ================================
// Get videos by session
// ================================
exports.getVideosBySession = async (req, res) => {
  const sessionId = req.params.sessionId;
  try {
    const result = await pool.query(
      `SELECT * FROM videos WHERE sessionid = $1 ORDER BY videoid ASC`,
      [sessionId]
    );
    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error fetching session videos:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// ================================
// Add a new video
// ================================
exports.addVideo = async (req, res) => {
  const { title, sessionId, levelId, link, difficulty } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO videos (title, sessionid, levelid, link, difficulty)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [title, sessionId, levelId, link, difficulty]
    );

    res.status(201).json({
      message: "Video added successfully",
      video: result.rows[0]
    });
  } catch (error) {
    console.error("Error adding video:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// ================================
// Update video
// ================================
exports.updateVideo = async (req, res) => {
  const videoId = req.params.videoId;
  const { title, sessionId, levelId, link, difficulty } = req.body;

  try {
    const result = await pool.query(
      `UPDATE videos
       SET title = $1, sessionid = $2, levelid = $3, link = $4, difficulty = $5
       WHERE videoid = $6
       RETURNING *`,
      [title, sessionId, levelId, link, difficulty, videoId]
    );

    res.status(200).json({
      message: "Video updated successfully",
      video: result.rows[0]
    });
  } catch (error) {
    console.error("Error updating video:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// ================================
// Delete video
// ================================
exports.deleteVideo = async (req, res) => {
  const videoId = req.params.videoId;

  try {
    await pool.query(
      `DELETE FROM videos WHERE videoid = $1`,
      [videoId]
    );

    res.status(200).json({ message: "Video deleted successfully" });
  } catch (error) {
    console.error("Error deleting video:", error);
    res.status(500).json({ error: "Server error" });
  }
};
