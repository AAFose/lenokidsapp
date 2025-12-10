const express = require('express');
const router = express.Router();
const {
  getAllSpellingWords,
  getSpellingWordById,
  getRandomWords,
  createSpellingWord,
  updateSpellingWord,
  deleteSpellingWord,
  getCategories,
  getStatistics
} = require('../controllers/spellingWordsController');

router.get('/', getAllSpellingWords);
router.get('/random', getRandomWords);
router.get('/statistics', getStatistics);
router.get('/categories', getCategories);
router.get('/:id', getSpellingWordById);
router.post('/', createSpellingWord);
router.put('/:id', updateSpellingWord);
router.delete('/:id', deleteSpellingWord);

module.exports = router;

