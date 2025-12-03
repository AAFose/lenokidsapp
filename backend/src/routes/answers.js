const express = require("express");
const router = express.Router();
const { submitAnswer } = require("../controllers/answersController");

// POST save answer
router.post("/submit", submitAnswer);

module.exports = router;
