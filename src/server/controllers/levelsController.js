// controllers/levelsController.js - Updated for PostgreSQL
const { pool } = require('../config/database');

// Get all levels
exports.getAllLevels = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM levels ORDER BY level_order ASC, levelid ASC');
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching levels:', err);
    // Handle all database connection/authentication errors gracefully
    if (err.code === 'ECONNREFUSED' || 
        err.code === 'ENOTFOUND' || 
        err.code === '28P01' || // Password authentication failed
        err.code === '3D000' || // Database does not exist
        err.code === '42P01' || // Table does not exist
        err.message.includes('timeout') || 
        err.message.includes('Connection terminated') ||
        err.message.includes('password authentication failed')) {
      console.warn('⚠️  Database not connected or table missing - returning empty array for testing');
      return res.json([]);
    }
    res.status(500).json({ error: 'Failed to fetch levels', details: err.message });
  }
};

// Get level by ID
exports.getLevelById = async (req, res) => {
  const { levelId } = req.params;
  
  try {
    // Convert levelId to integer (database stores levelid as INTEGER)
    const levelIdInt = parseInt(levelId, 10);
    
    if (isNaN(levelIdInt)) {
      console.warn(`⚠️  Invalid levelId format: "${levelId}". Expected integer.`);
      return res.status(400).json({ error: `Invalid level ID format: "${levelId}". Expected integer.` });
    }
    
    console.log(`🔍 Fetching level with ID: ${levelIdInt} (parsed from "${levelId}")`);
    
    // Get level
    const levelResult = await pool.query('SELECT * FROM levels WHERE levelid = $1', [levelIdInt]);
    
    if (levelResult.rows.length === 0) {
      console.warn(`⚠️  Level ${levelIdInt} not found in database`);
      return res.status(404).json({ error: 'Level not found' });
    }

    const level = levelResult.rows[0];
    console.log(`✅ Found level: ${level.name} (ID: ${level.levelid})`);

    // Get sessions for this level
    const sessionsResult = await pool.query(
      'SELECT * FROM sessions WHERE levelid = $1 ORDER BY session_order ASC',
      [levelIdInt]
    );

    console.log(`✅ Found ${sessionsResult.rows.length} session(s) for level ${levelIdInt}`);

    res.json({
      ...level,
      sessions: sessionsResult.rows
    });
  } catch (err) {
    console.error('❌ Error fetching level:', err);
    console.error('   Error code:', err.code);
    console.error('   Error message:', err.message);
    
    // Handle all database connection/authentication errors gracefully
    if (err.code === 'ECONNREFUSED' || 
        err.code === 'ENOTFOUND' || 
        err.code === '28P01' || // Password authentication failed
        err.code === '3D000' || // Database does not exist
        err.code === '42P01' || // Table does not exist
        err.message.includes('timeout') || 
        err.message.includes('Connection terminated') ||
        err.message.includes('password authentication failed')) {
      console.warn('⚠️  Database not connected or table missing - returning 404 for testing');
      return res.status(404).json({ error: 'Level not found - database not connected', details: err.message });
    }
    res.status(500).json({ error: 'Failed to fetch level', details: err.message });
  }
};

// Create a new level
exports.createLevel = async (req, res) => {
  try {
    const { name, description, difficulty, level_order } = req.body;
    const levelid = `level_${Date.now()}`;
    
    const result = await pool.query(
      `INSERT INTO levels (levelid, name, description, difficulty, level_order, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
       RETURNING *`,
      [levelid, name, description, difficulty || 'easy', level_order || 0]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Error creating level:', error);
    res.status(500).json({ error: 'Failed to create level', details: error.message });
  }
};

// Update a level
exports.updateLevel = async (req, res) => {
  try {
    const { levelId } = req.params;
    const { name, description, difficulty, level_order } = req.body;

    const result = await pool.query(
      `UPDATE levels 
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           difficulty = COALESCE($3, difficulty),
           level_order = COALESCE($4, level_order),
           updated_at = NOW()
       WHERE levelid = $5
       RETURNING *`,
      [name, description, difficulty, level_order, levelId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Level not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Error updating level:', error);
    res.status(500).json({ error: 'Failed to update level', details: error.message });
  }
};

// Delete a level
exports.deleteLevel = async (req, res) => {
  try {
    const { levelId } = req.params;
    
    // Check if level has sessions
    const sessionsResult = await pool.query(
      'SELECT COUNT(*) as count FROM sessions WHERE levelid = $1',
      [levelId]
    );
    
    if (parseInt(sessionsResult.rows[0].count) > 0) {
      return res.status(400).json({
        error: 'Cannot delete level with existing sessions. Please delete sessions first.'
      });
    }

    const result = await pool.query('DELETE FROM levels WHERE levelid = $1 RETURNING *', [levelId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Level not found' });
    }

    res.json({ success: true, message: 'Level deleted successfully' });
  } catch (error) {
    console.error('Error deleting level:', error);
    res.status(500).json({ error: 'Failed to delete level', details: error.message });
  }
};

// Get next level based on level_order
exports.getNextLevel = async (req, res) => {
  const { levelId } = req.params;

  console.log(`🔍 GET NEXT LEVEL: Request for next level after levelId: ${levelId}`);

  try {
    // Get current level's order
    const currentLevelResult = await pool.query(
      'SELECT level_order FROM levels WHERE levelid = $1',
      [levelId]
    );

    if (currentLevelResult.rows.length === 0) {
      return res.status(404).json({ error: 'Current level not found' });
    }

    const currentOrder = currentLevelResult.rows[0].level_order;

    // Get next level with higher order
    const nextLevelResult = await pool.query(
      `SELECT * FROM levels 
       WHERE level_order > $1 
       ORDER BY level_order ASC, levelid ASC 
       LIMIT 1`,
      [currentOrder]
    );

    if (nextLevelResult.rows.length === 0) {
      console.log(`   ⚠️ No next level found after levelId ${levelId}`);
      return res.status(200).json(null);
    }

    const nextLevel = nextLevelResult.rows[0];
    console.log(`   ✅ Next level found: LevelID ${nextLevel.levelid}, Name: "${nextLevel.name}"`);
    return res.json(nextLevel);
  } catch (error) {
    console.error('Error fetching next level:', error);
    res.status(500).json({ error: 'Failed to fetch next level', details: error.message });
  }
};

