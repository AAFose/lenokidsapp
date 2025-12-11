// controllers/storyFeedbackController.js - Updated for PostgreSQL
const { pool } = require('../config/database');

exports.saveStoryFeedback = async (req, res) => {
  let { rating, comment, childid, levelid, sessionid } = req.body;

  rating = Number(rating);
  comment = String(comment || '').trim();
  childid = childid ? Number(childid) : null;
  levelid = levelid ? Number(levelid) : null;
  sessionid = sessionid ? Number(sessionid) : null;

  if (isNaN(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ 
      error: 'Invalid input. Rating (1-5) is required.',
      received: { rating }
    });
  }

  try {
    // Check if story_feedback table exists, create if not
    await pool.query(`
      CREATE TABLE IF NOT EXISTS story_feedback (
        id SERIAL PRIMARY KEY,
        childid INTEGER,
        levelid INTEGER,
        sessionid INTEGER,
        rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Insert feedback
    const result = await pool.query(
      `INSERT INTO story_feedback (childid, levelid, sessionid, rating, comment, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING *`,
      [childid, levelid, sessionid, rating, comment]
    );

    const created = result.rows[0];
    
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
    
    let query = 'SELECT * FROM story_feedback';
    let params = [];
    
    if (childId) {
      query += ' WHERE childid = $1';
      params.push(Number(childId));
    }
    
    query += ' ORDER BY created_at DESC';
    
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching story feedback:', error);
    res.status(500).json({ 
      error: 'Failed to fetch story feedback',
      details: error.message
    });
  }
};

