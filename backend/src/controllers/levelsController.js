// controllers/levelsController.js
const pool = require('../config/database');

// Get all levels
exports.getAllLevels = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM levels ORDER BY level_order ASC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch levels' });
  }
};

// Get level by ID (using levelId)
exports.getLevelById = async (req, res) => {
  const { levelId } = req.params; // <-- updated
  if (isNaN(levelId)) return res.status(400).json({ error: 'Invalid level ID' });

  try {
    // Fetch level info
    const levelResult = await pool.query(
      'SELECT * FROM levels WHERE levelid = $1',
      [levelId]
    );
    if (levelResult.rows.length === 0) {
      return res.status(404).json({ error: 'Level not found' });
    }

    // Fetch sessions for this level
    const sessionsResult = await pool.query(
      'SELECT * FROM sessions WHERE levelid = $1 ORDER BY session_order ASC',
      [levelId]
    );

    // Return combined data
    res.json({
      ...levelResult.rows[0],
      sessions: sessionsResult.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch level' });
  }
};
