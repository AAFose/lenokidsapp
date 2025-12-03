// src/controllers/videoLogController.js
const pool = require("../config/database");

// ================================
// Mark video as started
// ================================
exports.startVideoLog = async (req, res) => {
  const { userId, videoId } = req.body;

  try {
    // Check if a log already exists
    const existing = await pool.query(
      `SELECT * FROM videowatchlogs WHERE userid = $1 AND videoid = $2`,
      [userId, videoId]
    );

    let result;

    if (existing.rows.length > 0) {
      // Update startedAt only if it's null
      result = await pool.query(
        `UPDATE videowatchlogs
         SET startedat = COALESCE(startedat, NOW())
         WHERE userid = $1 AND videoid = $2
         RETURNING *`,
        [userId, videoId]
      );
    } else {
      // Insert new log with startedAt
      result = await pool.query(
        `INSERT INTO videowatchlogs (userid, videoid, watched, startedat)
         VALUES ($1, $2, false, NOW())
         RETURNING *`,
        [userId, videoId]
      );
    }

    res.status(200).json({
      message: "Video start logged successfully",
      log: result.rows[0]
    });

  } catch (error) {
    console.error("Error starting video log:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// ================================
// Mark video as watched / finished
// ================================
exports.updateVideoLog = async (req, res) => {
  const { userId, videoId } = req.body;

  try {
    // Check if a log exists
    const existing = await pool.query(
      `SELECT * FROM videowatchlogs WHERE userid = $1 AND videoid = $2`,
      [userId, videoId]
    );

    let result;

    if (existing.rows.length > 0) {
      // Update watched and watchedAt
      result = await pool.query(
        `UPDATE videowatchlogs
         SET watched = true, watchedat = NOW()
         WHERE userid = $1 AND videoid = $2
         RETURNING *`,
        [userId, videoId]
      );
    } else {
      // Insert new log with watchedAt
      result = await pool.query(
        `INSERT INTO videowatchlogs (userid, videoid, watched, watchedat)
         VALUES ($1, $2, true, NOW())
         RETURNING *`,
        [userId, videoId]
      );
    }

    res.status(200).json({
      message: "Video log updated successfully",
      log: result.rows[0]
    });

  } catch (error) {
    console.error("Error updating video log:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// ================================
// Get all videos watched by a user
// ================================
exports.getUserVideoLogs = async (req, res) => {
  const userId = req.params.userId;

  try {
    const result = await pool.query(
      `SELECT v.*, l.title AS leveltitle, s.title AS sessiontitle,
              vw.watched, vw.watchedat, vw.startedat
       FROM videowatchlogs vw
       LEFT JOIN videos v ON vw.videoid = v.videoid
       LEFT JOIN sessions s ON v.sessionid = s.sessionid
       LEFT JOIN levels l ON s.levelid = l.levelid
       WHERE vw.userid = $1
       ORDER BY v.videoid ASC`,
      [userId]
    );

    res.status(200).json(result.rows);

  } catch (error) {
    console.error("Error fetching video logs:", error);
    res.status(500).json({ error: "Server error" });
  }
};
