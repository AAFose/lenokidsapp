// controllers/understandingController.js - Understanding (Maths) feature API endpoints (Cosmos DB)
const cosmosService = require('../services/cosmosService');
const { getAzureBlobUrlWithSAS, isAzureBlobUrl, getBlobNameFromUrl } = require('../config/azure');

async function withSignedVideo(video) {
  const url = video.video_url || video.videoUrl;
  if (url && isAzureBlobUrl(url)) {
    const blobName = getBlobNameFromUrl(url);
    const signed = await getAzureBlobUrlWithSAS(blobName, 'videos', 240);
    return { ...video, video_url: signed, videoUrl: signed };
  }
  return { ...video };
}

// Get all understanding levels
exports.getUnderstandingLevels = async (req, res) => {
  try {
    const levels = await cosmosService.query('understandingLevels', {
      query: 'SELECT * FROM c ORDER BY c.level_order ASC'
    });
    
    console.log(`✅ Fetched ${levels.length} understanding level(s)`);
    res.json(levels);
  } catch (error) {
    console.error('❌ Error fetching understanding levels:', error);
    res.status(500).json({ error: 'Failed to fetch understanding levels', details: error.message });
  }
};

// Get all videos/sessions for a level
exports.getUnderstandingVideos = async (req, res) => {
  try {
    const { levelId } = req.params;
    const levelIdStr = String(levelId);
    const levelIdNum = isNaN(parseInt(levelId)) ? null : parseInt(levelId);

    // Try string format first
    let videos = await cosmosService.query('understandingVideos', {
      query: 'SELECT * FROM c WHERE c.level_id = @levelId ORDER BY c.video_order ASC',
      parameters: [{ name: '@levelId', value: levelIdStr }]
    });

    // If not found, try numeric format
    if (videos.length === 0 && levelIdNum !== null) {
      videos = await cosmosService.query('understandingVideos', {
        query: 'SELECT * FROM c WHERE c.level_id = @levelId ORDER BY c.video_order ASC',
        parameters: [{ name: '@levelId', value: levelIdNum }]
      });
    }

    const signed = await Promise.all(videos.map(withSignedVideo));
    console.log(`✅ Fetched ${signed.length} understanding video(s) for level ${levelId}`);
    res.json(signed);
  } catch (error) {
    console.error('❌ Error fetching understanding videos:', error);
    res.status(500).json({ error: 'Failed to fetch understanding videos', details: error.message });
  }
};

// Get single video by ID
exports.getUnderstandingVideo = async (req, res) => {
  try {
    const { videoId } = req.params;
    const videoIdStr = String(videoId);

    // Query to find video (partition key is level_id, not video_id)
    const videos = await cosmosService.query('understandingVideos', {
      query: 'SELECT * FROM c WHERE c.video_id = @videoId',
      parameters: [{ name: '@videoId', value: videoIdStr }]
    });

    if (videos.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const signed = await withSignedVideo(videos[0]);
    res.json(signed);
  } catch (error) {
    console.error('Error fetching understanding video:', error);
    res.status(500).json({ error: 'Failed to fetch understanding video', details: error.message });
  }
};

// Get all questions for a video
exports.getUnderstandingQuestions = async (req, res) => {
  try {
    const { videoId } = req.params;
    const videoIdStr = String(videoId);

    const questions = await cosmosService.query('understandingQuestions', {
      query: 'SELECT * FROM c WHERE c.video_id = @videoId ORDER BY c.question_order ASC',
      parameters: [{ name: '@videoId', value: videoIdStr }]
    });

    console.log(`✅ Fetched ${questions.length} question(s) for video ${videoId}`);
    res.json(questions);
  } catch (error) {
    console.error('❌ Error fetching understanding questions:', error);
    res.status(500).json({ error: 'Failed to fetch understanding questions', details: error.message });
  }
};

// Admin: Create level
exports.createUnderstandingLevel = async (req, res) => {
  try {
    const { levelName, levelOrder, description, topic } = req.body;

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
      topic: topic || levelName, // e.g., "Addition", "Subtraction", "Multiplication"
      description: description || null,
      created_at: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('understandingLevels', level);
    res.json({ success: true, level: created });
  } catch (error) {
    console.error('Error creating understanding level:', error);
    res.status(500).json({ error: 'Failed to create understanding level', details: error.message });
  }
};

// Admin: Update level
exports.updateUnderstandingLevel = async (req, res) => {
  try {
    const { levelId } = req.params;
    const { levelName, levelOrder, description, topic } = req.body;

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

    const updated = await cosmosService.updateItem('understandingLevels', levelId, levelId, updates);
    res.json({ success: true, level: updated });
  } catch (error) {
    console.error('Error updating understanding level:', error);
    res.status(500).json({ error: 'Failed to update understanding level', details: error.message });
  }
};

// Admin: Delete level
exports.deleteUnderstandingLevel = async (req, res) => {
  try {
    const { levelId } = req.params;
    await cosmosService.deleteItem('understandingLevels', levelId, levelId);
    res.json({ success: true, message: 'Level deleted successfully' });
  } catch (error) {
    console.error('Error deleting understanding level:', error);
    res.status(500).json({ error: 'Failed to delete understanding level', details: error.message });
  }
};

// Admin: Create video/session
exports.createUnderstandingVideo = async (req, res) => {
  try {
    const { levelId, title, videoUrl, videoOrder, description } = req.body;

    if (!levelId || !title || !videoUrl || videoOrder === undefined) {
      return res.status(400).json({ error: 'Missing required fields: levelId, title, videoUrl, videoOrder' });
    }

    const videoId = String(Date.now());
    const video = {
      id: videoId,
      video_id: Number(videoId),
      level_id: Number(levelId),
      title: title,
      video_url: videoUrl,
      videoUrl: videoUrl,
      video_order: Number(videoOrder),
      videoOrder: Number(videoOrder),
      description: description || null,
      created_at: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('understandingVideos', video);
    res.json({ success: true, video: created });
  } catch (error) {
    console.error('Error creating understanding video:', error);
    res.status(500).json({ error: 'Failed to create understanding video', details: error.message });
  }
};

// Admin: Update video/session
exports.updateUnderstandingVideo = async (req, res) => {
  try {
    const { videoId } = req.params;
    const { levelId, title, videoUrl, videoOrder, description } = req.body;

    // Get existing video to get level_id for partition key
    const existingVideo = await cosmosService.query('understandingVideos', {
      query: 'SELECT * FROM c WHERE c.video_id = @videoId',
      parameters: [{ name: '@videoId', value: String(videoId) }]
    });

    if (existingVideo.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const partitionKey = existingVideo[0].level_id;
    const updates = {
      title: title,
      video_url: videoUrl,
      videoUrl: videoUrl,
      video_order: Number(videoOrder),
      videoOrder: Number(videoOrder),
      description: description || null,
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (levelId !== undefined) {
      updates.level_id = Number(levelId);
    }

    const updated = await cosmosService.updateItem('understandingVideos', existingVideo[0].id, partitionKey, updates);
    res.json({ success: true, video: updated });
  } catch (error) {
    console.error('Error updating understanding video:', error);
    res.status(500).json({ error: 'Failed to update understanding video', details: error.message });
  }
};

// Admin: Delete video/session
exports.deleteUnderstandingVideo = async (req, res) => {
  try {
    const { videoId } = req.params;

    // Get existing video to get level_id for partition key
    const existingVideo = await cosmosService.query('understandingVideos', {
      query: 'SELECT * FROM c WHERE c.video_id = @videoId',
      parameters: [{ name: '@videoId', value: String(videoId) }]
    });

    if (existingVideo.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }

    await cosmosService.deleteItem('understandingVideos', existingVideo[0].id, existingVideo[0].level_id);
    res.json({ success: true, message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Error deleting understanding video:', error);
    res.status(500).json({ error: 'Failed to delete understanding video', details: error.message });
  }
};

// Admin: Create question
exports.createUnderstandingQuestion = async (req, res) => {
  try {
    const { videoId, questionText, options, correctAnswer, explanation, questionOrder } = req.body;

    if (!videoId || !questionText || !correctAnswer || questionOrder === undefined) {
      return res.status(400).json({ error: 'Missing required fields: videoId, questionText, correctAnswer, questionOrder' });
    }

    const questionId = String(Date.now());
    const question = {
      id: questionId,
      question_id: Number(questionId),
      video_id: String(videoId),
      question_text: questionText,
      questionText: questionText,
      options: Array.isArray(options) ? options : (options ? [options] : []),
      correct_answer: correctAnswer,
      correctAnswer: correctAnswer,
      explanation: explanation || null,
      question_order: Number(questionOrder),
      questionOrder: Number(questionOrder),
      created_at: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('understandingQuestions', question);
    res.json({ success: true, question: created });
  } catch (error) {
    console.error('Error creating understanding question:', error);
    res.status(500).json({ error: 'Failed to create understanding question', details: error.message });
  }
};

// Admin: Update question
exports.updateUnderstandingQuestion = async (req, res) => {
  try {
    const { questionId } = req.params;
    const { questionText, options, correctAnswer, explanation, questionOrder } = req.body;

    // Get existing question to get video_id for partition key
    const existingQuestion = await cosmosService.query('understandingQuestions', {
      query: 'SELECT * FROM c WHERE c.question_id = @questionId',
      parameters: [{ name: '@questionId', value: String(questionId) }]
    });

    if (existingQuestion.length === 0) {
      return res.status(404).json({ error: 'Question not found' });
    }

    const partitionKey = existingQuestion[0].video_id;
    const updates = {
      question_text: questionText,
      questionText: questionText,
      options: Array.isArray(options) ? options : (options ? [options] : []),
      correct_answer: correctAnswer,
      correctAnswer: correctAnswer,
      explanation: explanation || null,
      question_order: Number(questionOrder),
      questionOrder: Number(questionOrder),
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const updated = await cosmosService.updateItem('understandingQuestions', existingQuestion[0].id, partitionKey, updates);
    res.json({ success: true, question: updated });
  } catch (error) {
    console.error('Error updating understanding question:', error);
    res.status(500).json({ error: 'Failed to update understanding question', details: error.message });
  }
};

// Admin: Delete question
exports.deleteUnderstandingQuestion = async (req, res) => {
  try {
    const { questionId } = req.params;

    // Get existing question to get video_id for partition key
    const existingQuestion = await cosmosService.query('understandingQuestions', {
      query: 'SELECT * FROM c WHERE c.question_id = @questionId',
      parameters: [{ name: '@questionId', value: String(questionId) }]
    });

    if (existingQuestion.length === 0) {
      return res.status(404).json({ error: 'Question not found' });
    }

    await cosmosService.deleteItem('understandingQuestions', existingQuestion[0].id, existingQuestion[0].video_id);
    res.json({ success: true, message: 'Question deleted successfully' });
  } catch (error) {
    console.error('Error deleting understanding question:', error);
    res.status(500).json({ error: 'Failed to delete understanding question', details: error.message });
  }
};

// Get understanding progress for a child
exports.getUnderstandingProgress = async (req, res) => {
  try {
    const { childId } = req.params;

    // Get all levels
    const levels = await cosmosService.query('understandingLevels', {
      query: 'SELECT * FROM c ORDER BY c.level_order ASC'
    });

    // Get completed videos for this child
    const completedQuery = {
      query: 'SELECT c.videoId FROM c WHERE c.childId = @childId',
      parameters: [{ name: '@childId', value: childId }]
    };
    const completed = await cosmosService.query('understandingReports', completedQuery);
    const completedVideoIds = completed.map(c => c.videoId);

    // Build progress data
    const progressData = await Promise.all(levels.map(async (level) => {
      const videos = await cosmosService.query('understandingVideos', {
        query: 'SELECT * FROM c WHERE c.level_id = @levelId ORDER BY c.video_order ASC',
        parameters: [{ name: '@levelId', value: String(level.level_id) }]
      });

      const levelCompletedVideos = videos.filter(v => completedVideoIds.includes(String(v.video_id)));
      const isComplete = levelCompletedVideos.length === videos.length && videos.length > 0;

      return {
        levelId: level.level_id,
        levelName: level.level_name,
        topic: level.topic,
        levelOrder: level.level_order,
        totalVideos: videos.length,
        completedVideos: levelCompletedVideos.length,
        isComplete,
        videos: videos.map(v => ({
          videoId: v.video_id,
          title: v.title,
          isCompleted: completedVideoIds.includes(String(v.video_id))
        }))
      };
    }));

    res.json(progressData);
  } catch (error) {
    console.error('Error fetching understanding progress:', error);
    res.status(500).json({ error: 'Failed to fetch understanding progress', details: error.message });
  }
};

// Create understanding report
exports.createUnderstandingReport = async (req, res) => {
  try {
    const { childphonenumber, childId, videoId, levelId, score, totalQuestions, correctAnswers, completed } = req.body;

    if (!childphonenumber || !videoId) {
      return res.status(400).json({ error: 'Missing required fields: childphonenumber, videoId' });
    }

    const reportData = {
      childphonenumber,
      childId: childId || null,
      videoId: String(videoId),
      levelId: levelId ? String(levelId) : null,
      score: score || 0,
      totalQuestions: totalQuestions || 0,
      correctAnswers: correctAnswers || 0,
      completed: completed !== undefined ? completed : true,
      datetime: new Date().toISOString()
    };

    const created = await cosmosService.createUnderstandingReport(reportData);
    res.json({ success: true, report: created });
  } catch (error) {
    console.error('Error creating understanding report:', error);
    res.status(500).json({ error: 'Failed to create understanding report', details: error.message });
  }
};

