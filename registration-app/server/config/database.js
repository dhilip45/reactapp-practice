const mysql = require('mysql2/promise');

const dbConfig = {
  host: process.env.DB_HOST || 'mysql',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'registration_user',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'registration_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
};

const pool = mysql.createPool(dbConfig);

const CREATE_REGISTRATIONS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS registrations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    gender VARCHAR(20),
    course VARCHAR(100),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Waits for MySQL to accept connections and ensures the schema exists.
 */
async function initDatabase({ maxRetries = 15, retryDelayMs = 3000 } = {}) {
  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      await pool.query('SELECT 1');
      await pool.query(CREATE_REGISTRATIONS_TABLE_SQL);
      console.log(
        `Connected to MySQL (${dbConfig.host}:${dbConfig.port}/${dbConfig.database}) and verified registrations table.`
      );
      return;
    } catch (error) {
      console.warn(
        `MySQL connection attempt ${attempt}/${maxRetries} failed: ${error.message}`
      );
      if (attempt === maxRetries) {
        throw new Error(
          `Could not connect to MySQL after ${maxRetries} attempts: ${error.message}`
        );
      }
      await sleep(retryDelayMs);
    }
  }
}

/**
 * Runs a lightweight query to verify database connectivity.
 */
async function checkDatabaseHealth() {
  await pool.query('SELECT 1');
}

module.exports = {
  pool,
  initDatabase,
  checkDatabaseHealth,
};
