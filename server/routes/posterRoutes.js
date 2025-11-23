// routes/posterRoutes.js - UPDATED WITH PUBLIC ENDPOINT
import express from 'express';
import {
  getAllPosters,
  getPosterById,
  getPostersByCategory,
  searchPosters,
  getDiscountedPosters,
  getBestSellingPosters
} from '../controllers/posterController.js';

const router = express.Router();

// PUBLIC ROUTES - Add this line
router.get('/', getAllPosters); // This should be public

router.get('/:id', getPosterById);
router.get('/categories/:categoryId/posters', getPostersByCategory);
router.get('/search/:query', searchPosters);

// ADD NEW ROUTES
router.get('/featured/discounted', getDiscountedPosters);
router.get('/featured/best-selling', getBestSellingPosters);

// ADD THIS ROUTE - Fixes the 404 error
router.get('/category/:categoryId', getPostersByCategory);

export default router;