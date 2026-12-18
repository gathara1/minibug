
'use strict';

const { Pool } = require('pg');

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error(
        'DATABASE_URL is missing. Configure it in Heroku Config Vars.'
    );
}

const isProduction = process.env.NODE_ENV === 'production';

const pool = new Pool({
    connectionString: databaseUrl,

    ssl: isProduction
        ? { rejectUnauthorized: false }
        : false,

    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
});

pool.on('error', error => {
    console.error(
        '[LYCIFER DATABASE] Unexpected PostgreSQL error:',
        error.message
    );
});

async function query(text, params = []) {
    return pool.query(text, params);
}

async function testConnection() {
    const result = await query(
        'SELECT NOW() AS database_time'
    );

    return result.rows[0];
}

async function closeDatabase() {
    await pool.end();
}

module.exports = {
    pool,
    query,
    testConnection,
    closeDatabase
};
