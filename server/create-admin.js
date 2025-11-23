// create-admin.js
import bcrypt from 'bcrypt';
import pool from './config/db.js';

async function createAdmin() {
  try {
    const username = 'admin1234';
    const email = 'admin1234@gmail.com';
    const password = '1234';
    const role = 'admin';

    // Delete if exists
    await pool.query('DELETE FROM users WHERE email = $1', [email]);

    // Hash password properly
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    console.log('Generated hash:', passwordHash);

    // Insert admin
    const result = await pool.query(
      'INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, username, email, role',
      [username, email, passwordHash, role]
    );

    console.log('✅ Admin created successfully!');
    console.log('Email: admin1234@gmail.com');
    console.log('Password: 1234');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    pool.end();
  }
}

createAdmin();