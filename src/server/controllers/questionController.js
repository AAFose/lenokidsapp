// controllers/questionController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');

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
          sessionId: "string (session ID)",
          questionText: "string (the question)",
          options: "array (e.g., [\"A\", \"B\", \"C\", \"D\"])",
          correctIndex: "number (0-based index of correct answer)"
        }
      });
    }

    // Generate questionid
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 100000);
    const questionid = String((timestamp % 1000000000) + random);
    
    // Convert sessionid to string
    const sessionidValue = String(sessionId);
    
    // Ensure correctIndex is a number
    const correctIndexValue = Number(correctIndex);
    if (isNaN(correctIndexValue)) {
      return res.status(400).json({ error: `Invalid correctIndex: "${correctIndex}". Expected number.` });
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
    
    const question = {
      id: questionid,
      questionid: questionid,
      sessionid: sessionidValue,
      questiontext: questionText,
      questionText: questionText, // Also include camelCase for compatibility
      options: optionsArray, // Store as array in Cosmos DB
      correctindex: correctIndexValue,
      correctIndex: correctIndexValue, // Also include camelCase
      explanation: explanations || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('questions', question);

    res.json({ success: true, data: created });
  } catch (error) {
    console.error("Error creating question:", error);
    res.status(500).json({ error: "Server Error", details: error.message });
  }
};

// Get Questions by Session
exports.getQuestionsBySession = async (req, res) => {
  try {
    const sessionId = req.params.sessionId;
    const sessionIdStr = String(sessionId);
    const sessionIdNum = isNaN(parseInt(sessionId)) ? null : parseInt(sessionId);
    
    // Try querying with string format first
    let questions = await cosmosService.query('questions', {
      query: 'SELECT * FROM c WHERE c.sessionid = @sessionId',
      parameters: [{ name: '@sessionId', value: sessionIdStr }]
    });
    
    // If not found, try with numeric format
    if (questions.length === 0 && sessionIdNum !== null) {
      questions = await cosmosService.query('questions', {
        query: 'SELECT * FROM c WHERE c.sessionid = @sessionId',
        parameters: [{ name: '@sessionId', value: sessionIdNum }]
      });
    }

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
    res.status(500).json({ error: "Server Error", details: error.message });
  }
};

// Get Single Question
exports.getQuestionById = async (req, res) => {
  try {
    const questionId = req.params.questionId;
    const questionIdStr = String(questionId);
    const questionIdNum = isNaN(parseInt(questionId)) ? null : parseInt(questionId);
    
    // Try querying with string format first
    let questions = await cosmosService.query('questions', {
      query: 'SELECT * FROM c WHERE c.questionid = @questionId OR c.id = @questionId',
      parameters: [{ name: '@questionId', value: questionIdStr }]
    });
    
    // If not found, try with numeric format
    if (questions.length === 0 && questionIdNum !== null) {
      questions = await cosmosService.query('questions', {
        query: 'SELECT * FROM c WHERE c.questionid = @questionId OR c.id = @questionId',
        parameters: [{ name: '@questionId', value: questionIdNum }]
      });
    }

    if (questions.length === 0) {
      return res.status(404).json({ error: "Question not found" });
    }

    const q = questions[0];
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

    // Get existing question to find partition key
    const questionIdStr = String(questionId);
    const questionIdNum = isNaN(parseInt(questionId)) ? null : parseInt(questionId);
    
    let questions = await cosmosService.query('questions', {
      query: 'SELECT * FROM c WHERE c.questionid = @questionId OR c.id = @questionId',
      parameters: [{ name: '@questionId', value: questionIdStr }]
    });
    
    // If not found, try numeric format
    if (questions.length === 0 && questionIdNum !== null) {
      questions = await cosmosService.query('questions', {
        query: 'SELECT * FROM c WHERE c.questionid = @questionId OR c.id = @questionId',
        parameters: [{ name: '@questionId', value: questionIdNum }]
      });
    }

    if (questions.length === 0) {
      return res.status(404).json({ error: "Question not found" });
    }

    const existing = questions[0];
    const actualQuestionId = String(existing.questionid || existing.id || questionIdStr);
    const partitionKey = String(existing.sessionid || actualQuestionId);

    // Merge updates
    const updated = {
      ...existing,
      ...(questionText !== undefined && { 
        questiontext: questionText,
        questionText: questionText 
      }),
      ...(options !== undefined && { 
        options: Array.isArray(options) ? options : JSON.parse(options)
      }),
      ...(correctIndex !== undefined && { 
        correctindex: Number(correctIndex),
        correctIndex: Number(correctIndex)
      }),
      ...(explanations !== undefined && { explanation: explanations }),
      updatedAt: new Date().toISOString()
    };

    const result = await cosmosService.updateItem('questions', actualQuestionId, partitionKey, updated);
    
    result.options = Array.isArray(result.options) 
      ? result.options 
      : (typeof result.options === 'string' ? JSON.parse(result.options) : result.options);

    res.json({ success: true, data: result });
  } catch (error) {
    console.error("Error updating question:", error);
    res.status(500).json({ error: "Server Error", details: error.message });
  }
};

// Delete Question
exports.deleteQuestion = async (req, res) => {
  try {
    const questionId = req.params.questionId;

    // Get question to find partition key
    const questionIdStr = String(questionId);
    const questionIdNum = isNaN(parseInt(questionId)) ? null : parseInt(questionId);
    
    let questions = await cosmosService.query('questions', {
      query: 'SELECT * FROM c WHERE c.questionid = @questionId OR c.id = @questionId',
      parameters: [{ name: '@questionId', value: questionIdStr }]
    });
    
    // If not found, try numeric format
    if (questions.length === 0 && questionIdNum !== null) {
      questions = await cosmosService.query('questions', {
        query: 'SELECT * FROM c WHERE c.questionid = @questionId OR c.id = @questionId',
        parameters: [{ name: '@questionId', value: questionIdNum }]
      });
    }

    if (questions.length === 0) {
      return res.status(404).json({ error: "Question not found" });
    }

    const question = questions[0];
    const actualQuestionId = String(question.questionid || question.id || questionIdStr);
    const partitionKey = String(question.sessionid || actualQuestionId);

    await cosmosService.deleteItem('questions', actualQuestionId, partitionKey);

    res.json({ success: true, message: "Question deleted successfully" });
  } catch (error) {
    console.error("Error deleting question:", error);
    res.status(500).json({ error: "Server Error", details: error.message });
  }
};
