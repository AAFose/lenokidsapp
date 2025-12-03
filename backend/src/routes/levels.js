const express = require('express');
const router = express.Router();
const levelsController = require('../controllers/levelsController');

router.get('/', levelsController.getAllLevels);
router.get('/:levelId', levelsController.getLevelById); // changed :id → :levelId

module.exports = router;
