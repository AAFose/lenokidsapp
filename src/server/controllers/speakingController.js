// controllers/speakingController.js - Speaking feature API endpoints (Cosmos DB)
const cosmosService = require('../services/cosmosService');

// Get all speaking levels
exports.getSpeakingLevels = async (req, res) => {
  try {
    const levels = await cosmosService.query('speakingLevels', {
      query: 'SELECT * FROM c ORDER BY c.level_order ASC'
    });
    
    console.log(`✅ Fetched ${levels.length} speaking level(s)`);
    res.json(levels);
  } catch (error) {
    console.error('❌ Error fetching speaking levels:', error);
    res.status(500).json({ error: 'Failed to fetch speaking levels', details: error.message });
  }
};

// Get all exercises for a level
exports.getSpeakingExercises = async (req, res) => {
  try {
    const { levelId } = req.params;
    const levelIdStr = String(levelId);
    const levelIdNum = isNaN(parseInt(levelId)) ? null : parseInt(levelId);

    // Try string format first
    let exercises = await cosmosService.query('speakingExercises', {
      query: 'SELECT * FROM c WHERE c.level_id = @levelId ORDER BY c.exercise_order ASC',
      parameters: [{ name: '@levelId', value: levelIdStr }]
    });

    // If not found, try numeric format
    if (exercises.length === 0 && levelIdNum !== null) {
      exercises = await cosmosService.query('speakingExercises', {
        query: 'SELECT * FROM c WHERE c.level_id = @levelId ORDER BY c.exercise_order ASC',
        parameters: [{ name: '@levelId', value: levelIdNum }]
      });
    }

    console.log(`✅ Fetched ${exercises.length} speaking exercise(s) for level ${levelId}`);
    res.json(exercises);
  } catch (error) {
    console.error('❌ Error fetching speaking exercises:', error);
    res.status(500).json({ error: 'Failed to fetch speaking exercises', details: error.message });
  }
};

// Get single exercise by ID
exports.getSpeakingExercise = async (req, res) => {
  try {
    const { exerciseId } = req.params;
    const exerciseIdStr = String(exerciseId);

    // Query to find exercise (partition key is level_id, not exercise_id)
    const exercises = await cosmosService.query('speakingExercises', {
      query: 'SELECT * FROM c WHERE c.exercise_id = @exerciseId',
      parameters: [{ name: '@exerciseId', value: exerciseIdStr }]
    });

    if (exercises.length === 0) {
      return res.status(404).json({ error: 'Exercise not found' });
    }

    res.json(exercises[0]);
  } catch (error) {
    console.error('Error fetching speaking exercise:', error);
    res.status(500).json({ error: 'Failed to fetch speaking exercise', details: error.message });
  }
};

// Admin: Create level
exports.createSpeakingLevel = async (req, res) => {
  try {
    const { levelName, levelOrder, topic, description } = req.body;

    if (!levelName || levelOrder === undefined) {
      return res.status(400).json({ error: 'Missing required fields: levelName, levelOrder' });
    }

    const levelId = String(Date.now());
    const level = {
      id: levelId,
      level_id: Number(levelId),
      level_name: levelName,
      levelName: levelName,
      level_order: Number(levelOrder),
      levelOrder: Number(levelOrder),
      topic: topic || levelName, // e.g., "Words", "Phrases", "Sentences"
      description: description || null,
      created_at: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('speakingLevels', level);
    res.json({ success: true, level: created });
  } catch (error) {
    console.error('Error creating speaking level:', error);
    res.status(500).json({ error: 'Failed to create speaking level', details: error.message });
  }
};

// Admin: Update level
exports.updateSpeakingLevel = async (req, res) => {
  try {
    const { levelId } = req.params;
    const { levelName, levelOrder, topic, description } = req.body;

    // Get existing level to determine partition key and preserve other fields
    const existingLevels = await cosmosService.query('speakingLevels', {
      query: 'SELECT * FROM c WHERE c.level_id = @levelId',
      parameters: [{ name: '@levelId', value: Number(levelId) }]
    });

    if (existingLevels.length === 0) {
      return res.status(404).json({ error: 'Level not found' });
    }

    const existing = existingLevels[0];
    const partitionKey = existing.level_id;

    const updates = {
      levelName: levelName,
      level_name: levelName,
      levelOrder: Number(levelOrder),
      level_order: Number(levelOrder),
      topic: topic || levelName,
      description: description || null,
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const merged = { ...existing, ...updates };

    const updated = await cosmosService.updateItem('speakingLevels', existing.id, partitionKey, merged);
    res.json({ success: true, level: updated });
  } catch (error) {
    console.error('Error updating speaking level:', error);
    res.status(500).json({ error: 'Failed to update speaking level', details: error.message });
  }
};

// Admin: Delete level
exports.deleteSpeakingLevel = async (req, res) => {
  try {
    const { levelId } = req.params;

    // Get existing level to determine partition key
    const existingLevels = await cosmosService.query('speakingLevels', {
      query: 'SELECT * FROM c WHERE c.level_id = @levelId',
      parameters: [{ name: '@levelId', value: Number(levelId) }]
    });

    if (existingLevels.length === 0) {
      return res.status(404).json({ error: 'Level not found' });
    }

    const existing = existingLevels[0];
    await cosmosService.deleteItem('speakingLevels', existing.id, existing.level_id);
    res.json({ success: true, message: 'Level deleted successfully' });
  } catch (error) {
    console.error('Error deleting speaking level:', error);
    res.status(500).json({ error: 'Failed to delete speaking level', details: error.message });
  }
};

// Admin: Create exercise
exports.createSpeakingExercise = async (req, res) => {
  try {
    const { levelId, title, textToSpeak, audioUrl, exerciseOrder, difficulty, category, hint } = req.body;

    if (!levelId || !textToSpeak || exerciseOrder === undefined) {
      return res.status(400).json({ error: 'Missing required fields: levelId, textToSpeak, exerciseOrder' });
    }

    const exerciseId = String(Date.now());
    const exercise = {
      id: exerciseId,
      exercise_id: Number(exerciseId),
      level_id: Number(levelId),
      title: title || textToSpeak.substring(0, 50),
      text_to_speak: textToSpeak,
      textToSpeak: textToSpeak,
      audio_url: audioUrl || null,
      audioUrl: audioUrl || null,
      exercise_order: Number(exerciseOrder),
      exerciseOrder: Number(exerciseOrder),
      difficulty: difficulty || 'medium',
      category: category || 'general',
      hint: hint || null,
      created_at: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('speakingExercises', exercise);
    res.json({ success: true, exercise: created });
  } catch (error) {
    console.error('Error creating speaking exercise:', error);
    res.status(500).json({ error: 'Failed to create speaking exercise', details: error.message });
  }
};

// Admin: Update exercise
exports.updateSpeakingExercise = async (req, res) => {
  try {
    const { exerciseId } = req.params;
    const { levelId, title, textToSpeak, audioUrl, exerciseOrder, difficulty, category, hint } = req.body;

    // Get existing exercise to get level_id for partition key
    const existingExercise = await cosmosService.query('speakingExercises', {
      query: 'SELECT * FROM c WHERE c.exercise_id = @exerciseId',
      parameters: [{ name: '@exerciseId', value: Number(exerciseId) }]
    });

    if (existingExercise.length === 0) {
      return res.status(404).json({ error: 'Exercise not found' });
    }

    const partitionKey = existingExercise[0].level_id;
    const updates = {
      title: title,
      text_to_speak: textToSpeak,
      textToSpeak: textToSpeak,
      audio_url: audioUrl,
      audioUrl: audioUrl,
      exercise_order: Number(exerciseOrder),
      exerciseOrder: Number(exerciseOrder),
      difficulty: difficulty || 'medium',
      category: category || 'general',
      hint: hint || null,
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (levelId !== undefined) {
      updates.level_id = Number(levelId);
    }

    const merged = { ...existingExercise[0], ...updates };

    const updated = await cosmosService.updateItem('speakingExercises', existingExercise[0].id, partitionKey, merged);
    res.json({ success: true, exercise: updated });
  } catch (error) {
    console.error('Error updating speaking exercise:', error);
    res.status(500).json({ error: 'Failed to update speaking exercise', details: error.message });
  }
};

// Admin: Delete exercise
exports.deleteSpeakingExercise = async (req, res) => {
  try {
    const { exerciseId } = req.params;

    // Get existing exercise to get level_id for partition key
    const existingExercise = await cosmosService.query('speakingExercises', {
      query: 'SELECT * FROM c WHERE c.exercise_id = @exerciseId',
      parameters: [{ name: '@exerciseId', value: Number(exerciseId) }]
    });

    if (existingExercise.length === 0) {
      return res.status(404).json({ error: 'Exercise not found' });
    }

    await cosmosService.deleteItem('speakingExercises', existingExercise[0].id, existingExercise[0].level_id);
    res.json({ success: true, message: 'Exercise deleted successfully' });
  } catch (error) {
    console.error('Error deleting speaking exercise:', error);
    res.status(500).json({ error: 'Failed to delete speaking exercise', details: error.message });
  }
};

// Get speaking progress for a child
exports.getSpeakingProgress = async (req, res) => {
  try {
    const { childId } = req.params;

    // Get all levels
    const levels = await cosmosService.query('speakingLevels', {
      query: 'SELECT * FROM c ORDER BY c.level_order ASC'
    });

    // Get completed exercises for this child
    const completedQuery = {
      query: 'SELECT c.exerciseId FROM c WHERE c.childId = @childId',
      parameters: [{ name: '@childId', value: childId }]
    };
    const completed = await cosmosService.query('speakingReports', completedQuery);
    const completedExerciseIds = completed.map(c => c.exerciseId);

    // Build progress data
    const progressData = await Promise.all(levels.map(async (level) => {
      const exercises = await cosmosService.query('speakingExercises', {
        query: 'SELECT * FROM c WHERE c.level_id = @levelId ORDER BY c.exercise_order ASC',
        parameters: [{ name: '@levelId', value: String(level.level_id) }]
      });

      const levelCompletedExercises = exercises.filter(e => completedExerciseIds.includes(String(e.exercise_id)));
      const isComplete = levelCompletedExercises.length === exercises.length && exercises.length > 0;

      return {
        levelId: level.level_id,
        levelName: level.level_name,
        topic: level.topic,
        levelOrder: level.level_order,
        totalExercises: exercises.length,
        completedExercises: levelCompletedExercises.length,
        isComplete,
        exercises: exercises.map(e => ({
          exerciseId: e.exercise_id,
          title: e.title,
          textToSpeak: e.text_to_speak || e.textToSpeak,
          isCompleted: completedExerciseIds.includes(String(e.exercise_id))
        }))
      };
    }));

    res.json(progressData);
  } catch (error) {
    console.error('Error fetching speaking progress:', error);
    res.status(500).json({ error: 'Failed to fetch speaking progress', details: error.message });
  }
};

// Create speaking report
exports.createSpeakingReport = async (req, res) => {
  try {
    const { childphonenumber, childId, exerciseId, levelId, completed, attempts } = req.body;

    if (!childphonenumber || !exerciseId) {
      return res.status(400).json({ error: 'Missing required fields: childphonenumber, exerciseId' });
    }

    const reportData = {
      childphonenumber,
      childId: childId || null,
      exerciseId: String(exerciseId),
      levelId: levelId ? String(levelId) : null,
      completed: completed !== undefined ? completed : true,
      attempts: attempts || 1,
      score: 100, // Default score (can be enhanced with pronunciation scoring later)
      datetime: new Date().toISOString()
    };

    const created = await cosmosService.createSpeakingReport(reportData);
    res.json({ success: true, report: created });
  } catch (error) {
    console.error('Error creating speaking report:', error);
    res.status(500).json({ error: 'Failed to create speaking report', details: error.message });
  }
};

