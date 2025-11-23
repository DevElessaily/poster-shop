// routes/framePricingRoutes.js
import express from 'express';
import { authenticateToken, requireAdmin } from '../middlewares/authMiddleware.js';
import {
    getFramePricing,
    updateFramePricing
} from '../controllers/framePricingController.js';

const router = express.Router();

// Public route (for product pages)
router.get('/frame-pricing', getFramePricing);

// Admin routes
router.use(authenticateToken, requireAdmin);
router.post('/admin/frame-pricing', updateFramePricing);

export default router;