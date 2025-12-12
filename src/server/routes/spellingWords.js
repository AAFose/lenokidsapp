const express = require('express');
const router = express.Router();
const {
  getAllSpellingWords,
  getSpellingWordById,
  getRandomWords,
  getWordByText,
  getWordOfTheDay,
  createSpellingWord,
  updateSpellingWord,
  deleteSpellingWord,
  getCategories,
  getStatistics
} = require('../controllers/spellingWordsController');

router.get('/word-of-the-day', getWordOfTheDay);
router.get('/random', getRandomWords);
router.get('/statistics', getStatistics);
router.get('/categories', getCategories);
router.get('/by-text/:wordText', getWordByText);
router.get('/lookup/:word', getWordByText);
router.get('/:id', getSpellingWordById);
router.get('/', getAllSpellingWords);
router.post('/', createSpellingWord);
router.put('/:id', updateSpellingWord);
router.delete('/:id', deleteSpellingWord);

module.exports = router;

