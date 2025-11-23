// routes/deliveryPricingRoutes.js - FIXED VERSION
import express from 'express';
import { authenticateToken, requireAdmin } from '../middlewares/authMiddleware.js';
import {
    getDeliveryPricing,
    updateDeliveryPricing
} from '../controllers/deliveryPricingController.js';

const router = express.Router();

// Public route (for checkout) - will be /api/delivery-pricing
router.get('/delivery-pricing', getDeliveryPricing);

// Admin route - will be /api/admin/delivery-pricing
router.post('/admin/delivery-pricing', authenticateToken, requireAdmin, updateDeliveryPricing);

export default router;