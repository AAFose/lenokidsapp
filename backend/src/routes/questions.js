const express = require("express");
const router = express.Router();
const questionsController = require("../controllers/questionController");

// Add a new question
router.post("/", questionsController.createQuestion);

// Get all questions for a session
router.get("/session/:sessionId", questionsController.getQuestionsBySession);

// Get one question (optional)
router.get("/:questionId", questionsController.getQuestionById);

// Update question
router.put("/:questionId", questionsController.updateQuestion);

// Delete question
router.delete("/:questionId", questionsController.deleteQuestion);

module.exports = router;
