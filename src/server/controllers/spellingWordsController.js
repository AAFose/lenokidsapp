// controllers/spellingWordsController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');

const getAllSpellingWords = async (req, res) => {
  try {
    const { difficulty_level, category, grade_level, is_active = 'true', limit = 50, offset = 0 } = req.query;

    let query = 'SELECT * FROM c WHERE 1=1';
    const parameters = [];

    if (difficulty_level) {
      query += ' AND c.difficulty_level = @difficulty_level';
      parameters.push({ name: '@difficulty_level', value: difficulty_level });
    }
    if (category) {
      query += ' AND c.category = @category';
      parameters.push({ name: '@category', value: category });
    }
    if (grade_level) {
      query += ' AND c.grade_level = @grade_level';
      parameters.push({ name: '@grade_level', value: parseInt(grade_level) });
    }
    if (is_active !== 'all') {
      query += ' AND c.is_active = @is_active';
      parameters.push({ name: '@is_active', value: is_active === 'true' });
    }

    query += ' ORDER BY c.word ASC';

    const words = await cosmosService.query('spellingWords', { query, parameters });
    const total = words.length;
    const paginated = words.slice(parseInt(offset), parseInt(offset) + parseInt(limit));

    res.json({
      success: true,
      data: paginated,
      total,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    console.error('Error fetching spelling words:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const getSpellingWordById = async (req, res) => {
  try {
    const { id } = req.params;
    const word = await cosmosService.getItem('spellingWords', id, 'default');
    
    if (!word) {
      return res.status(404).json({ success: false, message: 'Word not found' });
    }
    
    res.json({ success: true, data: word });
  } catch (error) {
    console.error('Error fetching spelling word:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const getRandomWords = async (req, res) => {
  try {
    const { count = 10, difficulty_level, category, grade_level } = req.query;
    const words = await getAllSpellingWords(req, res);
    // Shuffle and return random words
    const shuffled = words.data.sort(() => 0.5 - Math.random());
    res.json({ success: true, data: shuffled.slice(0, parseInt(count)) });
  } catch (error) {
    console.error('Error fetching random words:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const createSpellingWord = async (req, res) => {
  try {
    const word = {
      id: `word_${Date.now()}`,
      ...req.body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const created = await cosmosService.createItem('spellingWords', word);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating spelling word:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const updateSpellingWord = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updatedAt: new Date().toISOString() };
    const updated = await cosmosService.updateItem('spellingWords', id, 'default', updates);
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating spelling word:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const deleteSpellingWord = async (req, res) => {
  try {
    const { id } = req.params;
    await cosmosService.deleteItem('spellingWords', id, 'default');
    res.json({ success: true, message: 'Word deleted successfully' });
  } catch (error) {
    console.error('Error deleting spelling word:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const getCategories = async (req, res) => {
  try {
    const words = await cosmosService.query('spellingWords', {
      query: 'SELECT DISTINCT c.category FROM c WHERE c.category != null'
    });
    const categories = [...new Set(words.map(w => w.category))];
    res.json({ success: true, data: categories });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const getStatistics = async (req, res) => {
  try {
    const words = await cosmosService.query('spellingWords', {
      query: 'SELECT * FROM c'
    });
    res.json({
      success: true,
      data: {
        total: words.length,
        byDifficulty: {},
        byCategory: {},
        byGrade: {}
      }
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

module.exports = {
  getAllSpellingWords,
  getSpellingWordById,
  getRandomWords,
  createSpellingWord,
  updateSpellingWord,
  deleteSpellingWord,
  getCategories,
  getStatistics
};

