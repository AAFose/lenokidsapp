const express = require("express");
const router = express.Router();
const { submitAnswer } = require("../controllers/answersController");

router.post("/submit", submitAnswer);

module.exports = router;

