const express = require("express");
const router = express.Router();
const {
  updateProgress,
  getUserProgress
} = require("../controllers/progressController");

// Update session progress
router.post("/update", updateProgress);

// Get user progress
router.get("/user/:userId", getUserProgress);

module.exports = router;
