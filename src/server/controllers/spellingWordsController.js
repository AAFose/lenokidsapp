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
    const { count = 10, difficulty_level, category, grade_level, is_active = 'true' } = req.query;
    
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
    
    const words = await cosmosService.query('spellingWords', { query, parameters });
    
    // Shuffle and return random words
    const shuffled = [...words].sort(() => 0.5 - Math.random());
    res.json({ success: true, data: shuffled.slice(0, parseInt(count)) });
  } catch (error) {
    console.error('Error fetching random words:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const getWordByText = async (req, res) => {
  try {
    // Support both 'word' and 'wordText' param names for backward compatibility
    const wordText = req.params.wordText || req.params.word;
    if (!wordText) {
      return res.status(400).json({ success: false, error: 'Word text is required' });
    }
    const query = 'SELECT * FROM c WHERE LOWER(c.word) = LOWER(@word) AND c.is_active = true';
    const parameters = [{ name: '@word', value: wordText }];
    
    const words = await cosmosService.query('spellingWords', { query, parameters });
    
    if (words.length === 0) {
      return res.status(404).json({ success: false, message: 'Word not found' });
    }
    
    res.json({ success: true, data: words[0] });
  } catch (error) {
    console.error('Error fetching word by text:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const getWordOfTheDay = async (req, res) => {
  try {
    const query = 'SELECT * FROM c WHERE c.is_active = true';
    const words = await cosmosService.query('spellingWords', { query });
    
    if (!words || words.length === 0) {
      return res.status(404).json({ success: false, message: 'No active words found' });
    }
    
    // Get random word
    const randomWord = words[Math.floor(Math.random() * words.length)];
    res.json({ success: true, data: randomWord });
  } catch (error) {
    console.error('Error fetching word of the day:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const createSpellingWord = async (req, res) => {
  try {
    const { word, partOfSpeech, definition, example, synonyms, syllables, difficulty_level, category, grade_level, is_active } = req.body;
    
    // Validate required fields
    if (!word || !definition || !example) {
      return res.status(400).json({ success: false, error: 'Missing required fields: word, definition, example' });
    }
    
    // Convert synonyms and syllables from strings to arrays if needed
    let synonymsArray = synonyms;
    if (typeof synonyms === 'string') {
      synonymsArray = synonyms.split(',').map(s => s.trim()).filter(s => s.length > 0);
    }
    if (!Array.isArray(synonymsArray)) {
      synonymsArray = [];
    }
    
    let syllablesArray = syllables;
    if (typeof syllables === 'string') {
      syllablesArray = syllables.split(',').map(s => s.trim()).filter(s => s.length > 0);
    }
    if (!Array.isArray(syllablesArray)) {
      syllablesArray = [];
    }
    
    const wordData = {
      id: `word_${Date.now()}`,
      word: word.trim(),
      partOfSpeech: partOfSpeech || null,
      definition: definition.trim(),
      example: example.trim(),
      synonyms: synonymsArray,
      syllables: syllablesArray,
      difficulty_level: difficulty_level || 'medium',
      category: category || 'general',
      grade_level: grade_level || 2,
      is_active: is_active !== undefined ? is_active : true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    const created = await cosmosService.createItem('spellingWords', wordData);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating spelling word:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const updateSpellingWord = async (req, res) => {
  try {
    const { id } = req.params;
    const { synonyms, syllables, ...otherUpdates } = req.body;
    
    // Convert synonyms and syllables from strings to arrays if needed
    let updates = { ...otherUpdates };
    
    if (synonyms !== undefined) {
      if (typeof synonyms === 'string') {
        updates.synonyms = synonyms.split(',').map(s => s.trim()).filter(s => s.length > 0);
      } else if (Array.isArray(synonyms)) {
        updates.synonyms = synonyms;
      }
    }
    
    if (syllables !== undefined) {
      if (typeof syllables === 'string') {
        updates.syllables = syllables.split(',').map(s => s.trim()).filter(s => s.length > 0);
      } else if (Array.isArray(syllables)) {
        updates.syllables = syllables;
      }
    }
    
    updates.updatedAt = new Date().toISOString();
    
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
  getWordByText,
  getWordOfTheDay,
  createSpellingWord,
  updateSpellingWord,
  deleteSpellingWord,
  getCategories,
  getStatistics
};

