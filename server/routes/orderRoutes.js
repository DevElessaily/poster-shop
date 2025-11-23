// routes/orderRoutes.js - UPDATED WITH COMMENT ROUTES
import express from 'express';
import { authenticateToken, requireAdmin } from '../middlewares/authMiddleware.js';
import {
  createOrder,
  getMyOrders,
  adminGetOrders,
  adminUpdateOrderStatus,
  getOrderItems,
  getOrderComment,
  getOrderWithDetails
} from '../controllers/orderController.js';

const router = express.Router();

// User routes
router.post('/', authenticateToken, createOrder);
router.get('/my', authenticateToken, getMyOrders);
router.get('/:id/items', authenticateToken, getOrderItems);
router.get('/:orderId/comment', authenticateToken, getOrderComment); // NEW: Get order comment

// Admin routes
router.get('/', authenticateToken, requireAdmin, adminGetOrders);
router.put('/:id', authenticateToken, requireAdmin, adminUpdateOrderStatus);
router.get('/:id/details', authenticateToken, requireAdmin, getOrderWithDetails); // NEW: Get full order details

export default router;