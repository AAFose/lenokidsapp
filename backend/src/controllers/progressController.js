const pool = require("../config/database");

// ✅ UPSERT PROGRESS (Bullet-proof)
exports.updateProgress = async (req, res) => {
  let { childId, levelId, sessionId, completed, score } = req.body;

  // ✅ Force correct data types
  childId = Number(childId);
  levelId = Number(levelId);
  sessionId = Number(sessionId);
  completed = Boolean(completed);
  score = Number(score || 0);

  console.log("📥 Incoming Progress Update:", {
    childId,
    levelId,
    sessionId,
    completed,
    score,
  });

  try {
    const result = await pool.query(
      `
        INSERT INTO progress (childid, levelid, sessionid, completed, score, updated_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
        ON CONFLICT (childid, levelid, sessionid)
        DO UPDATE SET
          completed = EXCLUDED.completed,
          score = EXCLUDED.score,
          updated_at = NOW()
        RETURNING *;
      `,
      [childId, levelId, sessionId, completed, score]
    );

    console.log("✅ Progress Saved:", result.rows[0]);

    res.json({
      success: true,
      message: "Progress updated successfully",
      progress: result.rows[0],
    });

  } catch (error) {
    console.error("❌ Error updating progress:", error);
    res.status(500).json({ error: "Server error" });
  }
};


// ✅ GET CHILD PROGRESS
exports.getChildProgress = async (req, res) => {
  const childId = Number(req.params.childId);

  try {
    const result = await pool.query(
      `
        SELECT p.*, s.title AS sessiontitle
        FROM progress p
        LEFT JOIN sessions s ON p.sessionid = s.sessionid
        WHERE p.childid = $1
        ORDER BY p.levelid ASC, p.sessionid ASC
      `,
      [childId]
    );

    res.json(result.rows);

  } catch (error) {
    console.error("❌ Error fetching child progress:", error);
    res.status(500).json({ error: "Server error" });
  }
};
