const pool = require("../config/database");

// Update or insert progress for a user + session
exports.updateProgress = async (req, res) => {
  const { userId, sessionId, isCompleted, percentage } = req.body;

  try {
    // Check if progress exists
    const existing = await pool.query(
      `SELECT * FROM progress WHERE userid = $1 AND sessionid = $2`,
      [userId, sessionId]
    );

    let result;

    if (existing.rows.length > 0) {
      // Update
      result = await pool.query(
        `UPDATE progress
         SET iscompleted = $1,
             percentage = $2,
             updatedat = NOW()
         WHERE userid = $3 AND sessionid = $4
         RETURNING *`,
        [isCompleted, percentage, userId, sessionId]
      );
    } else {
      // Insert
      result = await pool.query(
        `INSERT INTO progress (userid, sessionid, iscompleted, percentage, updatedat)
         VALUES ($1, $2, $3, $4, NOW())
         RETURNING *`,
        [userId, sessionId, isCompleted, percentage]
      );
    }

    res.json({
      message: "Progress updated successfully",
      progress: result.rows[0]
    });

  } catch (error) {
    console.error("Error updating progress:", error);
    res.status(500).json({ error: "Server error" });
  }
};


// Get all progress for a user
exports.getUserProgress = async (req, res) => {
  const userId = req.params.userId;

  try {
    const result = await pool.query(
      `SELECT p.*, s.title AS sessiontitle
       FROM progress p
       LEFT JOIN sessions s ON p.sessionid = s.sessionid
       WHERE p.userid = $1
       ORDER BY p.sessionid ASC`,
      [userId]
    );

    res.json(result.rows);

  } catch (error) {
    console.error("Error fetching user progress:", error);
    res.status(500).json({ error: "Server error" });
  }
};
