// controllers/posterController.js - UPDATED WITH DISCOUNT PRICING
import pool from '../config/db.js';

const BACKEND_URL = 'http://192.168.0.100:3000';

// Helper: Return full URL WITHOUT cache busting (frontend will handle it)
function formatImageUrl(imageUrl) {
  if (!imageUrl) return `${BACKEND_URL}/placeholder.jpg`;
  if (imageUrl.startsWith('http')) return imageUrl;

  const cleanPath = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`;
  return `${BACKEND_URL}${cleanPath}`;
}

// Helper: Calculate discount percentage
function calculateDiscountPercentage(originalPrice, discountPrice) {
  if (!discountPrice || discountPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - discountPrice) / originalPrice) * 100);
}

export async function searchPosters(req, res) {
  try {
    const { query } = req.params;
    console.log('🔍 Backend: Searching posters for:', query);

    if (!query || query.trim() === '') {
      return res.status(400).json({
        message: 'Search query is required',
        success: false
      });
    }

    const searchTerm = `%${query.trim().toLowerCase()}%`;
    const q = `
      SELECT p.*, c.name as category_name
      FROM posters p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE
        LOWER(p.title) LIKE $1 OR
        LOWER(p.description) LIKE $1 OR
        LOWER(c.name) LIKE $1 OR
        p.price::TEXT LIKE $1 OR
        p.discount_price::TEXT LIKE $1
      ORDER BY
        CASE
          WHEN LOWER(p.title) LIKE $1 THEN 1
          WHEN LOWER(p.description) LIKE $1 THEN 2
          ELSE 3
        END,
        p.title
      LIMIT 20
    `;

    const { rows } = await pool.query(q, [searchTerm]);
    console.log(`✅ Backend: Found ${rows.length} posters for search: "${query}"`);

    const posters = rows.map(p => ({
      ...p,
      image_url: formatImageUrl(p.image_url),
      discount_percentage: p.discount_price ? calculateDiscountPercentage(p.price, p.discount_price) : 0,
      has_discount: p.discount_price !== null && p.discount_price < p.price
    }));

    res.json({
      success: true,
      results: posters,
      count: posters.length,
      query: query
    });
  } catch (err) {
    console.error('❌ Backend Error - searchPosters:', err);
    res.status(500).json({
      message: 'Server error during search',
      error: err.message,
      success: false
    });
  }
}

export async function getAllPosters(req, res) {
  try {
    console.log('📋 Backend: Fetching all posters');
    const limit = parseInt(req.query.limit) || 12;
    const offset = parseInt(req.query.offset) || 0;

    const q = `
      SELECT p.*, c.name as category_name
      FROM posters p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY
        CASE
          WHEN p.discount_price IS NOT NULL AND p.discount_price < p.price THEN 0
          ELSE 1
        END,
        p.created_at DESC
      LIMIT $1 OFFSET $2
    `;

    const { rows } = await pool.query(q, [limit, offset]);
    console.log(`✅ Backend: Found ${rows.length} posters`);

    const posters = rows.map(p => ({
      ...p,
      image_url: formatImageUrl(p.image_url),
      discount_percentage: p.discount_price ? calculateDiscountPercentage(p.price, p.discount_price) : 0,
      has_discount: p.discount_price !== null && p.discount_price < p.price,
      final_price: p.discount_price && p.discount_price < p.price ? p.discount_price : p.price
    }));

    res.json(posters);
  } catch (err) {
    console.error('❌ Backend Error - getAllPosters:', err);
    res.status(500).json({
      message: 'Server error fetching posters',
      error: err.message
    });
  }
}

export async function getPosterById(req, res) {
  try {
    const { id } = req.params;
    console.log('🔍 Backend: Fetching poster ID:', id);
    console.log('📊 ID type:', typeof id);

    // FIXED: Better ID validation that allows numeric strings
    const posterId = parseInt(id);
    if (isNaN(posterId) || posterId <= 0) {
      console.error('❌ Backend: Invalid poster ID:', id);
      return res.status(400).json({
        message: 'Invalid poster ID. Must be a positive number.',
        receivedId: id
      });
    }

    console.log('📝 Backend: Executing query with ID:', posterId);
    const q = `
      SELECT p.*, c.name as category_name
      FROM posters p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = $1
    `;

    const { rows } = await pool.query(q, [posterId]);
    console.log('📊 Backend: Found rows:', rows.length);

    if (!rows.length) {
      console.log('❌ Backend: Poster not found for ID:', posterId);
      return res.status(404).json({
        message: 'Poster not found',
        posterId: posterId
      });
    }

    const poster = rows[0];
    const posterData = {
      ...poster,
      image_url: formatImageUrl(poster.image_url),
      discount_percentage: poster.discount_price ? calculateDiscountPercentage(poster.price, poster.discount_price) : 0,
      has_discount: poster.discount_price !== null && poster.discount_price < poster.price,
      final_price: poster.discount_price && poster.discount_price < poster.price ? poster.discount_price : poster.price,
      savings: poster.discount_price && poster.discount_price < poster.price ? (poster.price - poster.discount_price) : 0
    };

    console.log('✅ Backend: Sending poster data for ID:', posterId);
    console.log('💰 Price info:', {
      original: poster.price,
      discount: poster.discount_price,
      final: posterData.final_price,
      savings: posterData.savings,
      percentage: posterData.discount_percentage
    });

    res.json(posterData);
  } catch (err) {
    console.error('❌ Backend Error - getPosterById:', err);
    res.status(500).json({
      message: 'Server error fetching poster',
      error: err.message,
      posterId: req.params.id
    });
  }
}

export async function getPostersByCategory(req, res) {
  try {
    const { categoryId } = req.params;
    console.log('🔍 Backend: Fetching posters for category:', categoryId);

    const q = `
      SELECT p.*, c.name as category_name
      FROM posters p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.category_id = $1
      ORDER BY
        CASE
          WHEN p.discount_price IS NOT NULL AND p.discount_price < p.price THEN 0
          ELSE 1
        END,
        p.created_at DESC
    `;
    const { rows } = await pool.query(q, [categoryId]);

    const posters = rows.map(p => ({
      ...p,
      image_url: formatImageUrl(p.image_url),
      discount_percentage: p.discount_price ? calculateDiscountPercentage(p.price, p.discount_price) : 0,
      has_discount: p.discount_price !== null && p.discount_price < p.price,
      final_price: p.discount_price && p.discount_price < p.price ? p.discount_price : p.price
    }));

    console.log(`✅ Backend: Found ${posters.length} posters for category ${categoryId}`);
    res.json(posters);
  } catch (err) {
    console.error('❌ Backend Error - getPostersByCategory:', err);
    res.status(500).json({
      message: 'Server error fetching category posters',
      error: err.message
    });
  }
}

// NEW: Get discounted posters (for featured/sale section)
export async function getDiscountedPosters(req, res) {
  try {
    console.log('🎯 Backend: Fetching discounted posters');
    const limit = parseInt(req.query.limit) || 8;

    const q = `
      SELECT p.*, c.name as category_name
      FROM posters p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.discount_price IS NOT NULL
        AND p.discount_price < p.price
        AND p.stock > 0
      ORDER BY
        (p.price - p.discount_price) DESC,
        p.created_at DESC
      LIMIT $1
    `;

    const { rows } = await pool.query(q, [limit]);
    console.log(`✅ Backend: Found ${rows.length} discounted posters`);

    const posters = rows.map(p => ({
      ...p,
      image_url: formatImageUrl(p.image_url),
      discount_percentage: calculateDiscountPercentage(p.price, p.discount_price),
      has_discount: true,
      final_price: p.discount_price,
      savings: p.price - p.discount_price
    }));

    res.json(posters);
  } catch (err) {
    console.error('❌ Backend Error - getDiscountedPosters:', err);
    res.status(500).json({
      message: 'Server error fetching discounted posters',
      error: err.message
    });
  }
}

// NEW: Get best-selling posters (can be used for recommendations)
export async function getBestSellingPosters(req, res) {
  try {
    console.log('🏆 Backend: Fetching best-selling posters');
    const limit = parseInt(req.query.limit) || 8;

    const q = `
      SELECT p.*, c.name as category_name,
             COUNT(oi.id) as sales_count
      FROM posters p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN order_items oi ON p.id = oi.poster_id
      WHERE p.stock > 0
      GROUP BY p.id, c.name
      ORDER BY
        sales_count DESC,
        p.created_at DESC
      LIMIT $1
    `;

    const { rows } = await pool.query(q, [limit]);
    console.log(`✅ Backend: Found ${rows.length} best-selling posters`);

    const posters = rows.map(p => ({
      ...p,
      image_url: formatImageUrl(p.image_url),
      discount_percentage: p.discount_price ? calculateDiscountPercentage(p.price, p.discount_price) : 0,
      has_discount: p.discount_price !== null && p.discount_price < p.price,
      final_price: p.discount_price && p.discount_price < p.price ? p.discount_price : p.price,
      sales_count: parseInt(p.sales_count) || 0
    }));

    res.json(posters);
  } catch (err) {
    console.error('❌ Backend Error - getBestSellingPosters:', err);
    res.status(500).json({
      message: 'Server error fetching best-selling posters',
      error: err.message
    });
  }
}