// server.js - UPDATED WITH CORRECT IP 192.168.0.100
import { config } from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';

// Import Routes
import posterRoutes from './routes/posterRoutes.js';
import authRoutes from './routes/authRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import deliveryPricingRoutes from './routes/deliveryPricingRoutes.js';
import framePricingRoutes from './routes/framePricingRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

config({ path: path.join(__dirname, '.env') });

console.log('ENV LOADED:', {
  DB_PASSWORD: process.env.DB_PASSWORD ? 'YES' : 'NO',
  PORT: process.env.PORT
});

const app = express();

// === CONFIGURATION ===
const SERVER_IP = process.env.SERVER_IP || '192.168.0.100';
const PORT = process.env.PORT || 3000;

// === MIDDLEWARE ===
app.use(cors({
    origin: [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:5173',
        `http://${SERVER_IP}:3000`,    // ← CORRECT IP 192.168.0.100
        `http://${SERVER_IP}:3001`,    // ← CORRECT IP 192.168.0.100
        `http://${SERVER_IP}:5173`     // ← CORRECT IP 192.168.0.100
    ],
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/images', express.static(path.join(__dirname, 'public/images')));

// === ROUTES ===
app.use('/api/posters', posterRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api', deliveryPricingRoutes);
app.use('/api', framePricingRoutes);

// === PUBLIC POSTERS ENDPOINT ===
app.get('/api/public/posters', async (req, res) => {
  try {
    console.log('📋 Public posters endpoint called');
    const { default: pool } = await import('./config/db.js');

    const result = await pool.query(`
      SELECT p.*, c.name as category_name
      FROM posters p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.stock > 0
      ORDER BY
        CASE
          WHEN p.discount_price IS NOT NULL AND p.discount_price < p.price THEN 0
          ELSE 1
        END,
        p.created_at DESC
      LIMIT 50
    `);

    console.log(`✅ Public posters: Found ${result.rows.length} posters`);

    // Format image URLs with correct IP
    const posters = result.rows.map(poster => ({
      ...poster,
      image_url: poster.image_url ?
        (poster.image_url.startsWith('http') ? poster.image_url : `http://${SERVER_IP}:${PORT}${poster.image_url.startsWith('/') ? poster.image_url : '/' + poster.image_url}`)
        : null,
      discount_percentage: poster.discount_price ?
        Math.round(((poster.price - poster.discount_price) / poster.price) * 100) : 0,
      has_discount: poster.discount_price !== null && poster.discount_price < poster.price,
      final_price: poster.discount_price && poster.discount_price < poster.price ?
        poster.discount_price : poster.price
    }));

    res.json(posters);

  } catch (err) {
    console.error('❌ Public posters error:', err);
    res.status(500).json({
      error: 'Failed to fetch posters',
      message: err.message
    });
  }
});

// === TEST ROUTES ===
app.get('/api/test', (req, res) => {
  res.json({ message: 'API test route is working!' });
});

// Debug route
app.get('/api/debug/posters', async (req, res) => {
  try {
    const { default: pool } = await import('./config/db.js');
    const result = await pool.query('SELECT id, title, price, image_url FROM posters LIMIT 5');

    // Format image URLs with correct IP
    const posters = result.rows.map(poster => ({
      ...poster,
      image_url: poster.image_url ?
        (poster.image_url.startsWith('http') ? poster.image_url : `http://${SERVER_IP}:${PORT}${poster.image_url.startsWith('/') ? poster.image_url : '/' + poster.image_url}`)
        : null
    }));

    res.json({
      message: 'Posters debug endpoint - PUBLIC ACCESS',
      count: result.rows.length,
      posters: posters,
      server_ip: SERVER_IP,
      port: PORT
    });
  } catch (err) {
    console.error('Debug endpoint error:', err);
    res.status(500).json({ error: err.message });
  }
});

// === DATABASE DEBUG ENDPOINT ===
app.get('/api/debug/database', async (req, res) => {
  try {
    const { default: pool } = await import('./config/db.js');

    // Check posters table
    const postersResult = await pool.query('SELECT COUNT(*) as count FROM posters');
    const categoriesResult = await pool.query('SELECT COUNT(*) as count FROM categories');

    // Get sample posters with image URLs
    const samplePosters = await pool.query('SELECT id, title, image_url FROM posters LIMIT 3');

    res.json({
      database: 'Connected',
      server_ip: SERVER_IP,
      port: PORT,
      posters_count: parseInt(postersResult.rows[0].count),
      categories_count: parseInt(categoriesResult.rows[0].count),
      sample_posters: samplePosters.rows,
      image_urls: samplePosters.rows.map(p => ({
        id: p.id,
        title: p.title,
        image_url: p.image_url,
        full_url: p.image_url ? `http://${SERVER_IP}:${PORT}${p.image_url.startsWith('/') ? p.image_url : '/' + p.image_url}` : 'No image'
      }))
    });

  } catch (err) {
    console.error('Database debug error:', err);
    res.status(500).json({ error: err.message });
  }
});

// === HEALTH CHECK ===
app.get('/api/health', async (req, res) => {
  try {
    const { default: pool } = await import('./config/db.js');
    await pool.query('SELECT 1');
    res.json({
      status: 'ok',
      message: 'Server & DB connected!',
      server_ip: SERVER_IP,
      port: PORT,
      timestamp: new Date().toISOString(),
      access_urls: {
        local: `http://localhost:${PORT}`,
        network: `http://${SERVER_IP}:${PORT}`,
        health: `http://${SERVER_IP}:${PORT}/api/health`,
        posters: `http://${SERVER_IP}:${PORT}/api/public/posters`
      }
    });
  } catch (err) {
    console.error('Health check failed:', err.message);
    res.status(500).json({
      status: 'error',
      message: 'DB connection failed: ' + err.message
    });
  }
});

// === AUTH TEST ROUTES ===
app.get('/api/auth-test/public', (req, res) => {
  res.json({
    message: 'Public route - no auth required',
    timestamp: new Date().toISOString(),
    server_ip: SERVER_IP
  });
});

app.get('/api/auth-test/protected', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Missing or invalid token',
      help: 'Include Authorization: Bearer <token> header'
    });
  }

  const token = authHeader.split(' ')[1];
  res.json({
    message: 'Protected route - auth successful',
    tokenPresent: !!token,
    server_ip: SERVER_IP,
    timestamp: new Date().toISOString()
  });
});

// === CATCH-ALL 404 HANDLER ===
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api/')) {
    console.log('❌ 404 - API route not found:', req.originalUrl);
    res.status(404).json({
      error: 'Not Found',
      message: `API endpoint ${req.method} ${req.originalUrl} does not exist`,
      server_ip: SERVER_IP,
      availableEndpoints: [
        'GET /api/health',
        'GET /api/posters',
        'GET /api/public/posters',
        'GET /api/posters/:id',
        'GET /api/categories',
        'GET /api/debug/posters',
        'GET /api/debug/database',
        'GET /api/delivery-pricing',
        'GET /api/auth-test/public',
        'GET /api/auth-test/protected',
        'POST /api/admin/delivery-pricing'
      ]
    });
  } else {
    res.status(404).json({
      error: 'Not Found',
      message: `Route ${req.method} ${req.originalUrl} does not exist`
    });
  }
});

// === GLOBAL ERROR HANDLER ===
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message,
    server_ip: SERVER_IP
  });
});

// === START SERVER ===
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📱 Accessible on network: http://${SERVER_IP}:${PORT}`);
  console.log(`🌐 Mobile access URL: http://${SERVER_IP}:${PORT}/api/public/posters`);
  console.log(`✅ Health Check: http://localhost:${PORT}/api/health`);
  console.log(`📚 Posters API: http://localhost:${PORT}/api/posters`);
  console.log(`🎯 Public Posters: http://localhost:${PORT}/api/public/posters`);
  console.log(`🐛 Debug Endpoint: http://localhost:${PORT}/api/debug/posters`);
  console.log(`🗃️ Database Debug: http://localhost:${PORT}/api/debug/database`);
  console.log(`🚚 Delivery Pricing: http://localhost:${PORT}/api/delivery-pricing`);
  console.log(`🔐 Auth Test: http://localhost:${PORT}/api/auth-test/public`);
  console.log(`📍 Server IP: ${SERVER_IP}`);
  console.log(`🌐 CORS enabled for mobile access`);
});