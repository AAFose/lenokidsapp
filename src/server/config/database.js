// PostgreSQL Database Configuration
const { Pool } = require('pg');
require('dotenv').config();

// Create PostgreSQL connection pool
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'lenokids',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000, // Increased timeout for local testing
});

// Test the connection
pool.on('connect', () => {
  console.log('✅ PostgreSQL connection established');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected error on idle PostgreSQL client', err);
  // Don't exit - allow server to continue running even if DB connection fails
  // This allows frontend testing when database isn't available
  console.warn('⚠️  Server will continue running. Database operations may fail.');
});

// Initialize database connection
async function initializeDatabase() {
  try {
    // Test connection with timeout
    const result = await pool.query('SELECT NOW()');
    console.log('✅ PostgreSQL database connected:', result.rows[0].now);
    return true;
  } catch (error) {
    console.error('❌ Error connecting to PostgreSQL:', error.message);
    console.warn('⚠️  Server will start but database operations may fail. Please check your database configuration.');
    // Don't throw - allow server to start even if DB isn't connected
    // This allows testing the frontend
    return false;
  }
}

module.exports = {
  pool,
  initializeDatabase
};

