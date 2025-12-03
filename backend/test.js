const pool = require('./src/config/database');

async function testConnection() {
  try {
    const res = await pool.query('SELECT NOW()');
    console.log('PostgreSQL time:', res.rows[0]);
  } catch (err) {
    console.error(err);
  }
}

testConnection();
