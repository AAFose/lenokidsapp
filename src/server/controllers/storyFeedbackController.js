// controllers/storyFeedbackController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');

exports.saveStoryFeedback = async (req, res) => {
  let { rating, comment } = req.body;

  rating = Number(rating);
  comment = String(comment || '').trim();

  if (isNaN(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ 
      error: 'Invalid input. Rating (1-5) is required.',
      received: { rating }
    });
  }

  try {
    const feedback = {
      id: `feedback_${Date.now()}`,
      childid: null,
      levelid: null,
      sessionid: null,
      rating,
      comment,
      createdAt: new Date().toISOString(),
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
    const feedback = await cosmosService.query('storyFeedback', {
      query: 'SELECT * FROM c ORDER BY c.createdAt DESC'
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

