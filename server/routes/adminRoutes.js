// routes/adminRoutes.js - FIXED VERSION
import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import {
    addPoster,
    editPoster,
    deletePoster,
    addCategory,
    deleteCategory,
    createUserByAdmin
} from '../controllers/adminController.js';
import { authenticateToken, requireAdmin } from '../middlewares/authMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = path.join(__dirname, '../uploads');
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'poster-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'), false);
        }
    },
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    }
});

// Apply admin middleware to all routes
router.use(authenticateToken, requireAdmin);

// Poster management routes
router.post('/posters', upload.single('image'), addPoster);
router.put('/posters/:id', editPoster);
router.delete('/posters/:id', deletePoster);

// Category management routes
router.post('/category', addCategory);
router.delete('/category/:id', deleteCategory);

// User management routes
router.post('/users', createUserByAdmin);

export default router;