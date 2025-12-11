// Seed script for handwriting feature initial data
require('dotenv').config();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Create pool for seeding
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'lenokids',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

async function seedHandwritingData() {
  try {
    console.log('🌱 Starting handwriting data seeding...\n');

    // Read and execute SQL schema
    const schemaPath = path.join(__dirname, 'create_handwriting_tables.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(schemaSQL);
    console.log('✅ Database tables created/verified\n');

    // Check if data already exists
    const existingLevels = await pool.query('SELECT COUNT(*) as count FROM handwriting_levels');
    if (parseInt(existingLevels.rows[0].count) > 0) {
      console.log('⚠️  Handwriting data already exists. Skipping seed.');
      console.log('   To reseed, delete existing data first.\n');
      return;
    }

    // Insert levels
    console.log('📝 Inserting levels...');
    const levels = [
      { name: 'Alphabets', order: 1, description: 'Practice writing individual letters' },
      { name: 'Words', order: 2, description: 'Practice writing simple words' },
      { name: 'Phrases', order: 3, description: 'Practice writing short phrases' }
    ];

    const levelIds = [];
    for (const level of levels) {
      const result = await pool.query(
        `INSERT INTO handwriting_levels (level_name, level_order, description)
         VALUES ($1, $2, $3)
         RETURNING level_id`,
        [level.name, level.order, level.description]
      );
      levelIds.push(result.rows[0].level_id);
      console.log(`   ✓ Created level: ${level.name} (ID: ${result.rows[0].level_id})`);
    }

    // Insert sessions for Level 1: Alphabets
    console.log('\n📝 Inserting sessions for Level 1: Alphabets...');
    const alphabetSessions = ['A', 'B', 'C', 'D', 'E'];
    for (let i = 0; i < alphabetSessions.length; i++) {
      await pool.query(
        `INSERT INTO handwriting_sessions (level_id, expected_text, session_order, difficulty)
         VALUES ($1, $2, $3, $4)`,
        [levelIds[0], alphabetSessions[i], i + 1, 'easy']
      );
      console.log(`   ✓ Created session ${i + 1}: "${alphabetSessions[i]}"`);
    }

    // Insert sessions for Level 2: Words
    console.log('\n📝 Inserting sessions for Level 2: Words...');
    const wordSessions = ['cat', 'dog', 'sun', 'moon', 'star'];
    for (let i = 0; i < wordSessions.length; i++) {
      await pool.query(
        `INSERT INTO handwriting_sessions (level_id, expected_text, session_order, difficulty)
         VALUES ($1, $2, $3, $4)`,
        [levelIds[1], wordSessions[i], i + 1, 'medium']
      );
      console.log(`   ✓ Created session ${i + 1}: "${wordSessions[i]}"`);
    }

    // Insert sessions for Level 3: Phrases
    console.log('\n📝 Inserting sessions for Level 3: Phrases...');
    const phraseSessions = [
      'I am happy',
      'The sun shines',
      'I love you',
      'Good morning',
      'Thank you'
    ];
    for (let i = 0; i < phraseSessions.length; i++) {
      await pool.query(
        `INSERT INTO handwriting_sessions (level_id, expected_text, session_order, difficulty)
         VALUES ($1, $2, $3, $4)`,
        [levelIds[2], phraseSessions[i], i + 1, 'hard']
      );
      console.log(`   ✓ Created session ${i + 1}: "${phraseSessions[i]}"`);
    }

    console.log('\n✅ Handwriting data seeding completed successfully!');
    console.log(`   - ${levels.length} levels created`);
    console.log(`   - ${alphabetSessions.length + wordSessions.length + phraseSessions.length} sessions created\n`);
  } catch (error) {
    console.error('❌ Error seeding handwriting data:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run if called directly
if (require.main === module) {
  seedHandwritingData()
    .then(() => {
      console.log('✨ Seeding complete!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedHandwritingData };

