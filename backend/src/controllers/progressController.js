const pool = require("../config/database");

// Update or insert progress for a child + session
exports.updateProgress = async (req, res) => {
  const { childId, levelId, sessionId, completed, score } = req.body;

  try {
    // Check if progress exists
    const existing = await pool.query(
      `SELECT * FROM progress WHERE childid = $1 AND levelid = $2 AND sessionid = $3`,
      [childId, levelId, sessionId]
    );

    let result;

    if (existing.rows.length > 0) {
      // Update
      result = await pool.query(
        `UPDATE progress
         SET completed = $1,
             score = $2,
             updated_at = NOW()
         WHERE childid = $3 AND levelid = $4 AND sessionid = $5
         RETURNING *`,
        [completed, score, childId, levelId, sessionId]
      );
    } else {
      // Insert
      result = await pool.query(
        `INSERT INTO progress (childid, levelid, sessionid, completed, score, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         RETURNING *`,
        [childId, levelId, sessionId, completed, score]
      );
    }

    res.json({
      message: "Progress updated successfully",
      progress: result.rows[0],
    });

  } catch (error) {
    console.error("Error updating progress:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Get all progress for a child
exports.getChildProgress = async (req, res) => {
  const childId = req.params.childId;

  try {
    const result = await pool.query(
      `SELECT p.*, s.title AS sessiontitle
       FROM progress p
       LEFT JOIN sessions s ON p.sessionid = s.sessionid
       WHERE p.childid = $1
       ORDER BY p.levelid ASC, p.sessionid ASC`,
      [childId]
    );

    res.json(result.rows);

  } catch (error) {
    console.error("Error fetching child progress:", error);
    res.status(500).json({ error: "Server error" });
  }
};
