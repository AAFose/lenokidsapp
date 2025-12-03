const pool = require("../config/database");

// Save user answer + check correctness
exports.submitAnswer = async (req, res) => {
  const { userId, questionId, selectionIndex } = req.body;

  try {
    // 1. Get correct answer from DB
    const questionResult = await pool.query(
      "SELECT correctindex FROM questions WHERE questionid = $1",
      [questionId]
    );

    if (questionResult.rows.length === 0) {
      return res.status(404).json({ error: "Question not found" });
    }

    const correctIndex = questionResult.rows[0].correctindex;

    // 2. Compare
    const isCorrect = selectionIndex === correctIndex;

    // 3. Insert into answers table
    const insertResult = await pool.query(
      `INSERT INTO answers (userid, questionid, selectionindex, iscorrect, timestamp)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING *`,
      [userId, questionId, selectionIndex, isCorrect]
    );

    // 4. Return result to frontend
    res.json({
      message: "Answer saved",
      correct: isCorrect,
      answer: insertResult.rows[0]
    });

  } catch (error) {
    console.error("Error submitting answer:", error);
    res.status(500).json({ error: "Server error" });
  }
};
