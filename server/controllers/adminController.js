// controllers/adminController.js - UPDATED WITH DISCOUNT PRICING
import pool from '../config/db.js';
import fs from 'fs';
import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

console.log('Cloudinary configured:', process.env.CLOUDINARY_CLOUD_NAME ? 'YES' : 'NO');

export async function addCategory(req, res) {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'Category name required' });
    const result = await pool.query('INSERT INTO categories (name) VALUES ($1) RETURNING *', [name]);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Add category error:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

export async function addPoster(req, res) {
  try {
    const { title, description, price, discount_price, category_id, stock } = req.body;

    if (!req.file) return res.status(400).json({ message: 'Image file required' });

    let image_url;

    // === TRY CLOUDINARY ===
    try {
      const uploadRes = await cloudinary.uploader.upload(req.file.path, {
        folder: 'posters',
        resource_type: 'image',
        quality: 'auto',
        fetch_format: 'auto'
      });
      image_url = uploadRes.secure_url;

      // DELETE LOCAL FILE ONLY IF CLOUDINARY SUCCEEDS
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Failed to delete temp file:', err);
      });
      console.log('Uploaded to Cloudinary:', image_url);
    } catch (uploadError) {
      console.error('Cloudinary upload failed, using local:', uploadError.message);
      // === FALLBACK TO LOCAL ===
      image_url = `/uploads/${req.file.filename}`;
      console.log('Using local image:', image_url);
      // DO NOT DELETE LOCAL FILE
    }

    // Validate discount price
    let finalDiscountPrice = null;
    if (discount_price && discount_price !== '') {
      const discount = parseFloat(discount_price);
      const original = parseFloat(price);

      if (discount >= original) {
        return res.status(400).json({
          message: 'Discount price must be less than original price'
        });
      }
      if (discount < 0) {
        return res.status(400).json({
          message: 'Discount price cannot be negative'
        });
      }
      finalDiscountPrice = discount;
    }

    console.log('📦 Creating poster with data:', {
      title,
      price: parseFloat(price),
      discount_price: finalDiscountPrice,
      category_id,
      stock: parseInt(stock)
    });

    const result = await pool.query(
      'INSERT INTO posters (title, description, price, discount_price, image_url, category_id, stock) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
      [
        title,
        description,
        parseFloat(price),
        finalDiscountPrice,
        image_url,
        category_id || null,
        parseInt(stock) || 0
      ]
    );

    console.log('✅ Poster created successfully:', result.rows[0]);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Poster creation error:', err);
    res.status(500).json({ message: 'Server error during poster creation' });
  }
}

export async function editPoster(req, res) {
  try {
    const { id } = req.params;
    const { title, description, price, discount_price, category_id, stock } = req.body;

    console.log('📝 Editing poster with data:', {
      id,
      title,
      price,
      discount_price,
      category_id,
      stock
    });

    // Validate discount price
    let finalDiscountPrice = null;
    if (discount_price && discount_price !== '') {
      const discount = parseFloat(discount_price);
      const original = parseFloat(price);

      if (discount >= original) {
        return res.status(400).json({
          message: 'Discount price must be less than original price'
        });
      }
      if (discount < 0) {
        return res.status(400).json({
          message: 'Discount price cannot be negative'
        });
      }
      finalDiscountPrice = discount;
    }

    const q = `UPDATE posters SET
      title = COALESCE($1, title),
      description = COALESCE($2, description),
      price = COALESCE($3, price),
      discount_price = COALESCE($4, discount_price),
      category_id = COALESCE($5, category_id),
      stock = COALESCE($6, stock)
      WHERE id = $7 RETURNING *`;

    const result = await pool.query(q, [
      title,
      description,
      price ? parseFloat(price) : null,
      finalDiscountPrice,
      category_id,
      stock ? parseInt(stock) : null,
      id
    ]);

    if (!result.rows.length) return res.status(404).json({ message: 'Poster not found' });

    console.log('✅ Poster updated successfully:', result.rows[0]);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Edit poster error:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

export async function deletePoster(req, res) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;
    await client.query('DELETE FROM order_items WHERE poster_id = $1', [id]);
    const result = await pool.query('DELETE FROM posters WHERE id = $1 RETURNING *', [id]);
    if (!result.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Poster not found' });
    }
    await client.query('COMMIT');
    res.json({ message: 'Poster deleted', poster: result.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Delete poster error:', err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    client.release();
  }
}

export async function deleteCategory(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM categories WHERE id=$1 RETURNING *', [id]);
    if (!result.rows.length) return res.status(404).json({ message: 'Category not found' });
    res.json({ message: 'Category deleted', category: result.rows[0] });
  } catch (err) {
    console.error('Delete category error:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

export async function createUserByAdmin(req, res) {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) return res.status(400).json({ message: 'Missing fields' });

    const existing = await pool.query('SELECT id FROM users WHERE email=$1', [email]);
    if (existing.rows.length) return res.status(400).json({ message: 'Email already used' });

    const bcrypt = await import('bcrypt');
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (username, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING id, username, email, role',
      [username, email, hash, 'user']
    );
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('Create user error:', err);
    res.status(500).json({ message: 'Server error' });
  }
}