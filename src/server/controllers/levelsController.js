// controllers/levelsController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');

// Get all levels
exports.getAllLevels = async (req, res) => {
  try {
    // Query all levels (no ORDER BY in query to avoid potential issues)
    const levels = await cosmosService.query('levels', {
      query: 'SELECT * FROM c'
    });
    
    // Sort in JavaScript to handle missing fields gracefully
    const sortedLevels = levels.sort((a, b) => {
      // Try level_order first, then levelid, then id
      const orderA = a.level_order !== undefined && a.level_order !== null 
        ? Number(a.level_order) 
        : (a.levelid ? Number(a.levelid) : (a.id ? Number(a.id) : 999999));
      const orderB = b.level_order !== undefined && b.level_order !== null 
        ? Number(b.level_order) 
        : (b.levelid ? Number(b.levelid) : (b.id ? Number(b.id) : 999999));
      return orderA - orderB;
    });
    
    console.log(`✅ Fetched ${sortedLevels.length} level(s)`);
    res.json(sortedLevels);
  } catch (err) {
    console.error('❌ Error fetching levels:', err);
    console.error('Error details:', err.message, err.stack);
    res.status(500).json({ error: 'Failed to fetch levels', details: err.message });
  }
};

// Get level by ID
exports.getLevelById = async (req, res) => {
  const { levelId } = req.params;
  
  try {
    // Convert to string for consistency
    const levelIdStr = String(levelId);
    const levelIdNum = isNaN(parseInt(levelId)) ? null : parseInt(levelId);
    
    // First try to get by exact ID match (using levelid as partition key)
    let level = await cosmosService.getItem('levels', levelIdStr, levelIdStr);
    
    // If not found, try querying by levelid field (handles different ID formats)
    if (!level) {
      // Try querying with string format first
      let levels = await cosmosService.query('levels', {
        query: 'SELECT * FROM c WHERE c.levelid = @levelId',
        parameters: [{ name: '@levelId', value: levelIdStr }]
      });
      
      // If still not found, try by id field
      if (levels.length === 0) {
        levels = await cosmosService.query('levels', {
          query: 'SELECT * FROM c WHERE c.id = @levelId',
          parameters: [{ name: '@levelId', value: levelIdStr }]
        });
      }
      
      // If still not found and we have a numeric value, try numeric format
      if (levels.length === 0 && levelIdNum !== null) {
        levels = await cosmosService.query('levels', {
          query: 'SELECT * FROM c WHERE c.levelid = @levelId',
          parameters: [{ name: '@levelId', value: levelIdNum }]
        });
        
        if (levels.length === 0) {
          levels = await cosmosService.query('levels', {
            query: 'SELECT * FROM c WHERE c.id = @levelId',
            parameters: [{ name: '@levelId', value: levelIdNum }]
          });
        }
      }
      
      if (levels.length > 0) {
        level = levels[0];
      }
    }
    
    if (!level) {
      console.warn(`⚠️  Level ${levelId} not found in database`);
      // Let's also check what levels actually exist for debugging
      const allLevels = await cosmosService.query('levels', {
        query: 'SELECT c.id, c.levelid, c.name FROM c'
      });
      console.log(`📊 Available levels in DB:`, allLevels.map(l => ({ id: l.id, levelid: l.levelid, name: l.name })));
      return res.status(404).json({ error: 'Level not found' });
    }

    console.log(`✅ Found level: ${level.name} (ID: ${level.levelid || level.id})`);

    // Get sessions for this level - use the actual levelid from the found level
    const actualLevelId = String(level.levelid || level.id || levelIdStr);
    const sessions = await cosmosService.query('sessions', {
      query: 'SELECT * FROM c WHERE c.levelid = @levelId ORDER BY c.session_order ASC',
      parameters: [{ name: '@levelId', value: actualLevelId }]
    });

    console.log(`✅ Found ${sessions.length} session(s) for level ${actualLevelId}`);

    res.json({
      ...level,
      sessions: sessions
    });
  } catch (err) {
    console.error('❌ Error fetching level:', err);
    res.status(500).json({ error: 'Failed to fetch level', details: err.message });
  }
};

// Create a new level
exports.createLevel = async (req, res) => {
  try {
    const { name, description, difficulty, level_order } = req.body;
    const levelid = String(req.body.levelid || `level_${Date.now()}`);
    
    const level = {
      id: levelid,
      levelid: levelid,
      name: name,
      description: description || null,
      difficulty: difficulty || 'easy',
      level_order: level_order || 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('levels', level);

    res.status(201).json({ success: true, data: created });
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

    // Get existing level - use flexible query
    const levelIdStr = String(levelId);
    const levelIdNum = isNaN(parseInt(levelId)) ? null : parseInt(levelId);
    
    let levels = await cosmosService.query('levels', {
      query: 'SELECT * FROM c WHERE c.levelid = @levelId OR c.id = @levelId',
      parameters: [{ name: '@levelId', value: levelIdStr }]
    });
    
    if (levels.length === 0 && levelIdNum !== null) {
      levels = await cosmosService.query('levels', {
        query: 'SELECT * FROM c WHERE c.levelid = @levelId OR c.id = @levelId',
        parameters: [{ name: '@levelId', value: levelIdNum }]
      });
    }
    
    if (levels.length === 0) {
      return res.status(404).json({ error: 'Level not found' });
    }
    
    const existing = levels[0];

    // Merge updates
    const updated = {
      ...existing,
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(difficulty !== undefined && { difficulty }),
      ...(level_order !== undefined && { level_order }),
      updatedAt: new Date().toISOString()
    };

    const actualLevelId = String(existing.levelid || existing.id || levelIdStr);
    const result = await cosmosService.updateItem('levels', actualLevelId, actualLevelId, updated);

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error updating level:', error);
    res.status(500).json({ error: 'Failed to update level', details: error.message });
  }
};

// Delete a level
exports.deleteLevel = async (req, res) => {
  try {
    const { levelId } = req.params;
    const levelIdStr = String(levelId);
    const levelIdNum = isNaN(parseInt(levelId)) ? null : parseInt(levelId);
    
    // Check if level has sessions - try both formats
    let sessions = await cosmosService.query('sessions', {
      query: 'SELECT * FROM c WHERE c.levelid = @levelId',
      parameters: [{ name: '@levelId', value: levelIdStr }]
    });
    
    if (sessions.length === 0 && levelIdNum !== null) {
      sessions = await cosmosService.query('sessions', {
        query: 'SELECT * FROM c WHERE c.levelid = @levelId',
        parameters: [{ name: '@levelId', value: levelIdNum }]
      });
    }
    
    if (sessions.length > 0) {
      return res.status(400).json({
        error: 'Cannot delete level with existing sessions. Please delete sessions first.'
      });
    }

    // Check if level exists - use flexible query
    let levels = await cosmosService.query('levels', {
      query: 'SELECT * FROM c WHERE c.levelid = @levelId OR c.id = @levelId',
      parameters: [{ name: '@levelId', value: levelIdStr }]
    });
    
    if (levels.length === 0 && levelIdNum !== null) {
      levels = await cosmosService.query('levels', {
        query: 'SELECT * FROM c WHERE c.levelid = @levelId OR c.id = @levelId',
        parameters: [{ name: '@levelId', value: levelIdNum }]
      });
    }
    
    if (levels.length === 0) {
      return res.status(404).json({ error: 'Level not found' });
    }
    
    const existing = levels[0];
    const actualLevelId = String(existing.levelid || existing.id || levelIdStr);
    await cosmosService.deleteItem('levels', actualLevelId, actualLevelId);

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
    // Get current level - use flexible query
    const levelIdStr = String(levelId);
    const levelIdNum = isNaN(parseInt(levelId)) ? null : parseInt(levelId);
    
    let levels = await cosmosService.query('levels', {
      query: 'SELECT * FROM c WHERE c.levelid = @levelId OR c.id = @levelId',
      parameters: [{ name: '@levelId', value: levelIdStr }]
    });
    
    if (levels.length === 0 && levelIdNum !== null) {
      levels = await cosmosService.query('levels', {
        query: 'SELECT * FROM c WHERE c.levelid = @levelId OR c.id = @levelId',
        parameters: [{ name: '@levelId', value: levelIdNum }]
      });
    }
    
    if (levels.length === 0) {
      return res.status(404).json({ error: 'Current level not found' });
    }
    
    const currentLevel = levels[0];

    if (!currentLevel) {
      return res.status(404).json({ error: 'Current level not found' });
    }

    const currentOrder = currentLevel.level_order || 0;

    // Get next level with higher order
    const nextLevels = await cosmosService.query('levels', {
      query: 'SELECT * FROM c WHERE c.level_order > @currentOrder ORDER BY c.level_order ASC',
      parameters: [{ name: '@currentOrder', value: currentOrder }]
    });

    if (nextLevels.length === 0) {
      console.log(`   ⚠️ No next level found after levelId ${levelId}`);
      return res.status(200).json(null);
    }

    const nextLevel = nextLevels[0];
    console.log(`   ✅ Next level found: LevelID ${nextLevel.levelid}, Name: "${nextLevel.name}"`);
    return res.json(nextLevel);
  } catch (error) {
    console.error('Error fetching next level:', error);
    res.status(500).json({ error: 'Failed to fetch next level', details: error.message });
  }
};
