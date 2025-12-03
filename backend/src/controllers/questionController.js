const pool = require("../config/database");

// Create Question
exports.createQuestion = async (req, res) => {
  try {
    const { sessionId, questionText, options, correctIndex, explanation } = req.body;

    const result = await pool.query(
      `INSERT INTO questions (sessionid, questiontext, options, correctindex, explanation)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [sessionId, questionText, options, correctIndex, explanation]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server Error" });
  }
};

// Get Questions by Session
exports.getQuestionsBySession = async (req, res) => {
  try {
    const sessionId = req.params.sessionId;

    const result = await pool.query(
      `SELECT * FROM questions WHERE sessionid = $1`,
      [sessionId]
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server Error" });
  }
};

// Get Single Question
exports.getQuestionById = async (req, res) => {
  try {
    const questionId = req.params.questionId;

    const result = await pool.query(
      `SELECT * FROM questions WHERE questionid = $1`,
      [questionId]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server Error" });
  }
};

// Update Question
exports.updateQuestion = async (req, res) => {
  try {
    const questionId = req.params.questionId;
    const { questionText, options, correctIndex, explanation } = req.body;

    const result = await pool.query(
      `UPDATE questions
       SET questiontext = $1, options = $2, correctindex = $3, explanation = $4
       WHERE questionid = $5
       RETURNING *`,
      [questionText, options, correctIndex, explanation, questionId]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server Error" });
  }
};

// Delete Question
exports.deleteQuestion = async (req, res) => {
  try {
    const questionId = req.params.questionId;

    await pool.query(`DELETE FROM questions WHERE questionid = $1`, [questionId]);

    res.json({ success: true, message: "Question deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server Error" });
  }
};
