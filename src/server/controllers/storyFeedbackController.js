// controllers/storyFeedbackController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');

exports.saveStoryFeedback = async (req, res) => {
  let { rating, comment, childid, levelid, sessionid } = req.body;

  rating = Number(rating);
  comment = String(comment || '').trim();
  childid = childid ? String(childid) : null;
  levelid = levelid ? String(levelid) : null;
  sessionid = sessionid ? String(sessionid) : null;

  if (isNaN(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ 
      error: 'Invalid input. Rating (1-5) is required.',
      received: { rating }
    });
  }

  try {
    const feedbackId = `${childid || 'anonymous'}_${levelid || 'none'}_${sessionid || 'none'}_${Date.now()}`;
    
    const feedback = {
      id: feedbackId,
      childid: childid,
      childId: childid, // Also include camelCase
      levelid: levelid,
      levelId: levelid, // Also include camelCase
      sessionid: sessionid,
      sessionId: sessionid, // Also include camelCase
      rating: rating,
      comment: comment || null,
      created_at: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('storyFeedback', feedback);
    
    return res.json({
      success: true,
      message: 'Story feedback saved successfully',
      feedback: created
    });
  } catch (error) {
    console.error('Error saving story feedback:', error);
    return res.status(500).json({ 
      error: 'Failed to save story feedback',
      details: error.message
    });
  }
};

exports.getStoryFeedback = async (req, res) => {
  try {
    const { childId } = req.params;
    
    let query = 'SELECT * FROM c';
    let parameters = [];
    
    if (childId) {
      query += ' WHERE c.childid = @childId';
      parameters.push({ name: '@childId', value: String(childId) });
    }
    
    query += ' ORDER BY c.created_at DESC';
    
    const feedback = await cosmosService.query('storyFeedback', {
      query: query,
      parameters: parameters
    });
    
    res.json({
      success: true,
      data: feedback
    });
  } catch (error) {
    console.error('Error fetching story feedback:', error);
    res.status(500).json({ 
      error: 'Failed to fetch story feedback',
      details: error.message
    });
  }
};
