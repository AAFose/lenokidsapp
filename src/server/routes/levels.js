const express = require('express');
const router = express.Router();
const levelsController = require('../controllers/levelsController');

router.get('/', levelsController.getAllLevels);
router.get('/next/:levelId', levelsController.getNextLevel);
router.get('/:levelId', levelsController.getLevelById);
router.post('/', levelsController.createLevel);
router.put('/:levelId', levelsController.updateLevel);
router.delete('/:levelId', levelsController.deleteLevel);

module.exports = router;

