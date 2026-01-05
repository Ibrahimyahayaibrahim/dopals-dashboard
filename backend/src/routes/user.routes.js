import express from 'express';
import multer from 'multer';
import path from 'path';
import { updatePassword } from '../controllers/user.controller.js';
// 1. IMPORT ALL CONTROLLER FUNCTIONS
import { 
  uploadProfilePicture, 
  updateUserProfile, 
  createStaff, 
  getAllStaff, 
  deleteUser,
  toggleUserStatus // <--- IMPORT THIS NEW FUNCTION
} from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// --- MULTER CONFIG (Accepts Images) ---
const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename(req, file, cb) {
    cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({ 
  storage,
  fileFilter: function (req, file, cb) {
    if (!file.originalname.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
        return cb(new Error('Only image files are allowed!'), false);
    }
    cb(null, true);
  }
});

// --- DEFINED ROUTES ---

// Profile Management
router.post('/profile-image', protect, upload.single('image'), uploadProfilePicture);
router.put('/profile', protect, updateUserProfile);
router.put('/password', protect, updatePassword);

// --- STAFF MANAGEMENT ROUTES ---
router.post('/', protect, createStaff);       // Create new staff
router.get('/', protect, getAllStaff);        // Get list of all staff
router.delete('/:id', protect, deleteUser);   // Delete a staff member

// --- NEW STATUS ROUTE (Fixes "Action Failed") ---
router.put('/:id/status', protect, toggleUserStatus); 

export default router;