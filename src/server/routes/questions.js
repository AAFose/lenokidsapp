const express = require("express");
const router = express.Router();
const questionsController = require("../controllers/questionController");

router.post("/", questionsController.createQuestion);
router.get("/session/:sessionId", questionsController.getQuestionsBySession);
router.get("/:questionId", questionsController.getQuestionById);
router.put("/:questionId", questionsController.updateQuestion);
router.delete("/:questionId", questionsController.deleteQuestion);

module.exports = router;

