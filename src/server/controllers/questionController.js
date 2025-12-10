// controllers/questionController.js - Updated for PostgreSQL
const { pool } = require('../config/database');

// Create Question
exports.createQuestion = async (req, res) => {
  try {
    const sessionId = req.body.sessionId || req.body.sessionid;
    const questionText = req.body.questionText || req.body.questiontext;
    const options = req.body.options;
    const correctIndex = req.body.correctIndex !== undefined ? req.body.correctIndex : req.body.correctindex;
    const explanations = req.body.explanations || req.body.explanation;

    if (!sessionId || !questionText || !options || correctIndex === undefined) {
      return res.status(400).json({ 
        error: "Missing required fields",
        required: {
          sessionId: "number (session ID)",
          questionText: "string (the question)",
          options: "array (e.g., [\"A\", \"B\", \"C\", \"D\"])",
          correctIndex: "number (0-based index of correct answer)"
        }
      });
    }

    // Generate questionid as integer - NOT NULL
    // PostgreSQL INTEGER max value is 2,147,483,647 (32-bit signed)
    // Use modulo to keep timestamp within INTEGER range, plus random for uniqueness
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 100000); // 0-99999
    // Take last 9 digits of timestamp (fits in INTEGER) and add random
    const questionid = (timestamp % 1000000000) + random;
    
    // Convert sessionid to integer
    let sessionidValue;
    if (typeof sessionId === 'string') {
      if (sessionId.startsWith('session_')) {
        // Extract number from "session_1234567890" format
        const numPart = sessionId.replace('session_', '');
        sessionidValue = parseInt(numPart);
      } else {
        // Try to parse as integer
        sessionidValue = parseInt(sessionId);
      }
    } else {
      // Already a number
      sessionidValue = parseInt(sessionId);
    }
    
    if (!sessionidValue || isNaN(sessionidValue)) {
      return res.status(400).json({ error: `Invalid session ID format: "${sessionId}". Expected integer or session_* format.` });
    }
    
    // Ensure correctIndex is an integer
    const correctIndexValue = parseInt(correctIndex);
    if (isNaN(correctIndexValue)) {
      return res.status(400).json({ error: `Invalid correctIndex: "${correctIndex}". Expected integer.` });
    }
    
    const optionsArray = Array.isArray(options) ? options : (typeof options === 'string' ? JSON.parse(options) : options);
    
    console.log('Creating question with:', {
      questionid,
      sessionid: sessionidValue,
      questionText,
      options: optionsArray,
      correctIndex: correctIndexValue,
      explanation: explanations || ''
    });
    
    const result = await pool.query(
      `INSERT INTO questions (questionid, sessionid, questiontext, options, correctindex, explanation)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        questionid, // INTEGER, NOT NULL
        sessionidValue, // INTEGER
        questionText, // TEXT/VARCHAR
        JSON.stringify(optionsArray), // JSON/TEXT
        correctIndexValue, // INTEGER
        explanations || '' // TEXT
      ]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error("Error creating question:", error);
    res.status(500).json({ error: "Server Error", details: error.message });
  }
};

// Get Questions by Session
exports.getQuestionsBySession = async (req, res) => {
  try {
    const sessionId = req.params.sessionId;
    const result = await pool.query(
      'SELECT * FROM questions WHERE sessionid = $1',
      [sessionId]
    );
    const questions = result.rows;

    const questionsWithParsedOptions = questions.map(question => {
      let parsedOptions = [];
      try {
        if (question.options) {
          parsedOptions = Array.isArray(question.options) 
            ? question.options 
            : (typeof question.options === 'string' ? JSON.parse(question.options) : question.options);
        }
      } catch (parseError) {
        console.warn('Error parsing options for question:', question.questionid, parseError);
        parsedOptions = [];
      }
      
      return {
        ...question,
        options: parsedOptions
      };
    });

    res.json({ success: true, data: questionsWithParsedOptions });
  } catch (error) {
    console.error("Error fetching questions:", error);
    // Handle all database connection/authentication errors gracefully
    if (error.code === 'ECONNREFUSED' || 
        error.code === 'ENOTFOUND' || 
        error.code === '28P01' || // Password authentication failed
        error.code === '3D000' || // Database does not exist
        error.code === '42P01' || // Table does not exist
        error.message.includes('timeout') || 
        error.message.includes('Connection terminated') ||
        error.message.includes('password authentication failed')) {
      console.warn('⚠️  Database not connected or table missing - returning empty array for testing');
      return res.json({ success: true, data: [] });
    }
    res.status(500).json({ error: "Server Error", details: error.message });
  }
};

// Get Single Question
exports.getQuestionById = async (req, res) => {
  try {
    const questionId = req.params.questionId;
    const result = await pool.query(
      'SELECT * FROM questions WHERE questionid = $1',
      [questionId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Question not found" });
    }

    const q = result.rows[0];
    q.options = Array.isArray(q.options) 
      ? q.options 
      : (typeof q.options === 'string' ? JSON.parse(q.options) : q.options);

    res.json({ success: true, data: q });
  } catch (error) {
    console.error("Error fetching question:", error);
    res.status(500).json({ error: "Server Error", details: error.message });
  }
};

// Update Question
exports.updateQuestion = async (req, res) => {
  try {
    const questionId = req.params.questionId;
    const questionText = req.body.questionText || req.body.questiontext;
    const options = req.body.options;
    const correctIndex = req.body.correctIndex !== undefined ? req.body.correctIndex : req.body.correctindex;
    const explanations = req.body.explanations || req.body.explanation;

    const result = await pool.query(
      `UPDATE questions 
       SET questiontext = COALESCE($1, questiontext),
           options = COALESCE($2, options),
           correctindex = COALESCE($3, correctindex),
           explanation = COALESCE($4, explanation)
       WHERE questionid = $5
       RETURNING *`,
      [
        questionText,
        options !== undefined ? JSON.stringify(Array.isArray(options) ? options : JSON.parse(options)) : null,
        correctIndex,
        explanations,
        questionId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Question not found" });
    }

    const updated = result.rows[0];
    updated.options = Array.isArray(updated.options) 
      ? updated.options 
      : (typeof updated.options === 'string' ? JSON.parse(updated.options) : updated.options);

    res.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error updating question:", error);
    res.status(500).json({ error: "Server Error", details: error.message });
  }
};

// Delete Question
exports.deleteQuestion = async (req, res) => {
  try {
    const questionId = req.params.questionId;

    const result = await pool.query('DELETE FROM questions WHERE questionid = $1 RETURNING *', [questionId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Question not found" });
    }

    res.json({ success: true, message: "Question deleted successfully" });
  } catch (error) {
    console.error("Error deleting question:", error);
    res.status(500).json({ error: "Server Error", details: error.message });
  }
};

