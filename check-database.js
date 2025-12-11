// Database Diagnostic Script
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'lenokids',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

async function checkDatabase() {
  console.log('🔍 Checking database connection...\n');
  console.log('Configuration:');
  console.log(`  Host: ${process.env.DB_HOST || 'localhost'}`);
  console.log(`  Port: ${process.env.DB_PORT || 5432}`);
  console.log(`  Database: ${process.env.DB_NAME || 'lenokids'}`);
  console.log(`  User: ${process.env.DB_USER || 'postgres'}`);
  console.log(`  Password: ${process.env.DB_PASSWORD ? '***' : '(empty)'}\n`);

  try {
    // Test connection
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Database connection successful!');
    console.log(`   Server time: ${result.rows[0].now}\n`);

    // Check if tables exist
    console.log('📊 Checking for required tables...\n');
    
    const tables = ['levels', 'sessions', 'questions', 'answers', 'users', 'child', 'progress'];
    
    for (const table of tables) {
      try {
        const tableCheck = await pool.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = $1
          )
        `, [table]);
        
        if (tableCheck.rows[0].exists) {
          // Get row count
          const countResult = await pool.query(`SELECT COUNT(*) as count FROM ${table}`);
          const count = countResult.rows[0].count;
          console.log(`  ✅ ${table}: EXISTS (${count} rows)`);
        } else {
          console.log(`  ❌ ${table}: DOES NOT EXIST`);
        }
      } catch (err) {
        console.log(`  ⚠️  ${table}: ERROR - ${err.message}`);
      }
    }

    // Check levels table structure
    console.log('\n📋 Checking levels table structure...');
    try {
      const levelsCheck = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = 'levels'
        ORDER BY ordinal_position
      `);
      
      if (levelsCheck.rows.length > 0) {
        console.log('  Columns:');
        levelsCheck.rows.forEach(col => {
          console.log(`    - ${col.column_name} (${col.data_type}, ${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
        });
      } else {
        console.log('  ❌ Levels table does not exist');
      }
    } catch (err) {
      console.log(`  ⚠️  Error checking levels structure: ${err.message}`);
    }

    // Check if there are any levels
    console.log('\n📦 Checking for existing levels...');
    try {
      const levelsResult = await pool.query('SELECT levelid, name, level_order FROM levels ORDER BY level_order ASC LIMIT 10');
      if (levelsResult.rows.length > 0) {
        console.log(`  Found ${levelsResult.rows.length} level(s):`);
        levelsResult.rows.forEach(level => {
          console.log(`    - LevelID: ${level.levelid}, Name: ${level.name || '(no name)'}, Order: ${level.level_order || 0}`);
        });
      } else {
        console.log('  ⚠️  No levels found in database');
      }
    } catch (err) {
      console.log(`  ⚠️  Error checking levels: ${err.message}`);
    }

    // Check sessions
    console.log('\n📦 Checking for existing sessions...');
    try {
      const sessionsResult = await pool.query('SELECT sessionid, levelid, name FROM sessions ORDER BY session_order ASC LIMIT 10');
      if (sessionsResult.rows.length > 0) {
        console.log(`  Found ${sessionsResult.rows.length} session(s):`);
        sessionsResult.rows.forEach(session => {
          console.log(`    - SessionID: ${session.sessionid}, LevelID: ${session.levelid}, Name: ${session.name || '(no name)'}`);
        });
      } else {
        console.log('  ⚠️  No sessions found in database');
      }
    } catch (err) {
      console.log(`  ⚠️  Error checking sessions: ${err.message}`);
    }

    console.log('\n✅ Database check complete!');
    
  } catch (error) {
    console.error('\n❌ Database connection failed!');
    console.error(`   Error: ${error.message}`);
    console.error(`   Code: ${error.code}`);
    
    if (error.code === '3D000') {
      console.error('\n💡 The database does not exist. Please create it:');
      console.error(`   CREATE DATABASE "${process.env.DB_NAME || 'lenokids'}";`);
    } else if (error.code === '28P01') {
      console.error('\n💡 Authentication failed. Please check your DB_USER and DB_PASSWORD in .env');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('\n💡 Cannot connect to database. Please check:');
      console.error('   1. PostgreSQL is running');
      console.error('   2. DB_HOST and DB_PORT are correct');
    } else if (error.code === '42P01') {
      console.error('\n💡 Table does not exist. You may need to run database migrations.');
    }
  } finally {
    await pool.end();
  }
}

checkDatabase();

