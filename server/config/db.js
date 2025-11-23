// config/db.js
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { Pool } from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// LOAD .env FROM server/.env (SAME FOLDER AS server.js)
dotenv.config({ path: path.join(__dirname, '../.env') });

console.log('DB ENV LOADED:', {
  DB_HOST: process.env.DB_HOST,
  DB_USER: process.env.DB_USER,
  DB_PASSWORD: process.env.DB_PASSWORD ? 'YES' : 'NO',
  TYPEOF_PASSWORD: typeof process.env.DB_PASSWORD
});

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'poster_shop',
  user: process.env.DB_USER || 'postgres',
  password: String(process.env.DB_PASSWORD || '').trim(), // ← FORCE STRING
});

console.log('DB POOL CREATED:', {
  host: pool.options.host,
  database: pool.options.database,
  user: pool.options.user,
  password: typeof pool.options.password === 'string' ? 'STRING' : 'ERROR!'
});

pool.on('connect', () => console.log('PostgreSQL CONNECTED'));
pool.on('error', (err) => console.error('DB ERROR:', err.message));

export default pool;