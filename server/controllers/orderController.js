// controllers/orderController.js - COMPLETE UPDATED VERSION WITH COMMENTS
import pool from '../config/db.js';

const BACKEND_URL = 'http://192.168.0.100:3000';

// Helper function to format order item image URLs
function formatOrderItemImageUrl(imageUrl) {
  if (!imageUrl) return `${BACKEND_URL}/placeholder.jpg`;
  if (imageUrl.startsWith('http')) return imageUrl;

  const cleanPath = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`;
  return `${BACKEND_URL}${cleanPath}`;
}

export async function createOrder(req, res) {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const { items, total, customerInfo, orderNote } = req.body; // Added orderNote

    console.log('📦 Creating order for user:', userId);
    console.log('🛒 Items:', items);
    console.log('👤 Customer info:', customerInfo);
    console.log('💬 Order note:', orderNote);

    if (!items || !items.length) return res.status(400).json({ message: 'No items' });

    await client.query('BEGIN');

    // 1. First check stock for all items
    for (const item of items) {
      const stockCheck = await client.query(
        'SELECT stock, title FROM posters WHERE id = $1',
        [item.poster_id || item.id]
      );

      if (stockCheck.rows.length === 0) {
        throw new Error(`Poster not found`);
      }

      const currentStock = stockCheck.rows[0].stock;
      const posterTitle = stockCheck.rows[0].title;

      if (currentStock < item.quantity) {
        throw new Error(`Not enough stock for "${posterTitle}". Available: ${currentStock}, requested: ${item.quantity}`);
      }
    }

    // 2. Update stock for all items
    for (const item of items) {
      await client.query(
        'UPDATE posters SET stock = stock - $1 WHERE id = $2',
        [item.quantity, item.poster_id || item.id]
      );
    }

    // 3. Create order with customer information
    const orderRes = await client.query(
      `INSERT INTO orders (user_id, total, status, customer_name, customer_phone, customer_address, customer_governorate, customer_city, customer_email)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        userId,
        total,
        'processing',
        customerInfo?.name || 'Not provided',
        customerInfo?.phone || 'Not provided',
        customerInfo?.address || 'Not provided',
        customerInfo?.governorate || 'Not provided',
        customerInfo?.city || 'Not provided',
        customerInfo?.email || 'Not provided'
      ]
    );
    const order = orderRes.rows[0];

    // 4. Create order items with frame style and size
    const insertPromises = items.map(it => {
      return client.query(
        'INSERT INTO order_items (order_id, poster_id, quantity, price, frame_style, frame_size) VALUES ($1,$2,$3,$4,$5,$6)',
        [order.id, it.poster_id || it.id, it.quantity, it.price, it.frameStyle, it.frameSize]
      );
    });
    await Promise.all(insertPromises);

    // 5. Save order comment if provided
    if (orderNote && orderNote.trim()) {
      console.log('💾 Saving order comment:', orderNote);
      await client.query(
        'INSERT INTO order_comments (order_id, comment) VALUES ($1, $2)',
        [order.id, orderNote.trim()]
      );
    }

    // 6. Create notification
    const message = `User ${req.user.username || req.user.email} made a purchase (order ${order.id})`;
    await client.query('INSERT INTO notifications (user_id, message) VALUES ($1,$2)', [null, message]);

    await client.query('COMMIT');

    console.log('✅ Order created successfully:', order.id);
    res.json({
      orderId: order.id,
      success: true,
      message: 'Order created successfully',
      hasComment: !!(orderNote && orderNote.trim())
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Order creation error:', err);
    res.status(500).json({
      message: err.message || 'Server error during order creation',
      success: false
    });
  } finally {
    client.release();
  }
}

export async function getMyOrders(req, res) {
  try {
    const userId = req.user.id;
    const orders = await pool.query(
      'SELECT * FROM orders WHERE user_id=$1 ORDER BY created_at DESC',
      [userId]
    );
    res.json(orders.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

export async function adminGetOrders(req, res) {
  try {
    const orders = await pool.query(
      `SELECT o.*, u.username, u.email,
       (SELECT comment FROM order_comments WHERE order_id = o.id) as customer_comment
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       ORDER BY o.created_at DESC`
    );

    // Format the orders to include comment information
    const formattedOrders = orders.rows.map(order => ({
      ...order,
      has_comment: !!order.customer_comment,
      customer_comment: order.customer_comment || null
    }));

    console.log(`📊 Admin: Found ${formattedOrders.length} orders, ${formattedOrders.filter(o => o.has_comment).length} with comments`);
    res.json(formattedOrders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

export async function adminUpdateOrderStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const result = await pool.query(
      'UPDATE orders SET status=$1 WHERE id=$2 RETURNING *',
      [status, id]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

export async function getOrderItems(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const orderCheck = await pool.query(
      'SELECT * FROM orders WHERE id = $1 AND (user_id = $2 OR $3 = true)',
      [id, userId, req.user.role === 'admin']
    );

    if (orderCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const result = await pool.query(
      `SELECT oi.*, p.title as poster_title, p.image_url, oi.frame_style, oi.frame_size
       FROM order_items oi
       LEFT JOIN posters p ON oi.poster_id = p.id
       WHERE oi.order_id = $1`,
      [id]
    );

    // FIXED: Format image URLs before sending response
    const formattedItems = result.rows.map(item => ({
      ...item,
      image_url: formatOrderItemImageUrl(item.image_url)
    }));

    console.log(`✅ Order ${id} items with formatted URLs:`, formattedItems.length);
    res.json(formattedItems);
  } catch (err) {
    console.error('❌ Error fetching order items:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

// NEW: Get order comment for a specific order
export async function getOrderComment(req, res) {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;

    console.log(`💬 Fetching comment for order ${orderId}`);

    // Verify the user has access to this order
    const orderCheck = await pool.query(
      'SELECT * FROM orders WHERE id = $1 AND (user_id = $2 OR $3 = true)',
      [orderId, userId, req.user.role === 'admin']
    );

    if (orderCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const result = await pool.query(
      'SELECT comment FROM order_comments WHERE order_id = $1',
      [orderId]
    );

    if (result.rows.length > 0) {
      console.log(`✅ Found comment for order ${orderId}`);
      res.json({
        success: true,
        comment: result.rows[0].comment
      });
    } else {
      console.log(`ℹ️ No comment found for order ${orderId}`);
      res.json({
        success: true,
        comment: null
      });
    }
  } catch (error) {
    console.error('❌ Error fetching order comment:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching order comment'
    });
  }
}

// NEW: Get order with full details including comment (for admin)
export async function getOrderWithDetails(req, res) {
  try {
    const { id } = req.params;

    // Get order basic info
    const orderResult = await pool.query(
      `SELECT o.*, u.username, u.email,
       (SELECT comment FROM order_comments WHERE order_id = o.id) as customer_comment
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       WHERE o.id = $1`,
      [id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const order = orderResult.rows[0];

    // Get order items
    const itemsResult = await pool.query(
      `SELECT oi.*, p.title as poster_title, p.image_url, oi.frame_style, oi.frame_size
       FROM order_items oi
       LEFT JOIN posters p ON oi.poster_id = p.id
       WHERE oi.order_id = $1`,
      [id]
    );

    // Format items with image URLs
    const formattedItems = itemsResult.rows.map(item => ({
      ...item,
      image_url: formatOrderItemImageUrl(item.image_url)
    }));

    // Combine all data
    const orderWithDetails = {
      ...order,
      has_comment: !!order.customer_comment,
      customer_comment: order.customer_comment || null,
      items: formattedItems
    };

    console.log(`📋 Order ${id} details loaded, comment: ${orderWithDetails.has_comment ? 'YES' : 'NO'}`);
    res.json(orderWithDetails);
  } catch (error) {
    console.error('❌ Error fetching order details:', error);
    res.status(500).json({ message: 'Server error' });
  }
}