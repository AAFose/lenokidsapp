// controllers/answersController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');

exports.submitAnswer = async (req, res) => {
  const { userId, questionId, selectionIndex } = req.body;

  try {
    const question = await cosmosService.query('questions', {
      query: 'SELECT * FROM c WHERE c.questionid = @questionId',
      parameters: [{ name: '@questionId', value: questionId }]
    });

    if (question.length === 0) {
      return res.status(404).json({ error: "Question not found" });
    }

    const correctIndex = question[0].correctindex;
    const isCorrect = selectionIndex === correctIndex;

    const answer = {
      id: `${userId}_${questionId}_${Date.now()}`,
      userid: userId,
      questionid: questionId,
      selectionindex: selectionIndex,
      iscorrect: isCorrect,
      timestamp: new Date().toISOString()
    };

    const created = await cosmosService.createItem('answers', answer);

    res.json({
      message: "Answer saved",
      correct: isCorrect,
      answer: created
    });
  } catch (error) {
    console.error("Error submitting answer:", error);
    res.status(500).json({ error: "Server error" });
  }
};

