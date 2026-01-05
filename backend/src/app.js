import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';


// Import Routes
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import departmentRoutes from './routes/department.routes.js'; // Assuming you have this
import programRoutes from './routes/program.routes.js';       // <--- NEW
import dashboardRoutes from './routes/dashboard.routes.js';

const app = express();

// --- MIDDLEWARE ---
app.use(cors()); // Allow frontend to talk to backend
app.use(express.json()); // Allow JSON data in requests
app.use('/api/dashboard', dashboardRoutes);

// --- STATIC FOLDER FOR IMAGES ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// This allows the frontend to view images at http://localhost:5000/uploads/...
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// --- MOUNT ROUTES ---
app.use('/api/auth', authRoutes);         // Login endpoint
app.use('/api/users', userRoutes);        // Staff & Profile
app.use('/api/departments', departmentRoutes);
app.use('/api/programs', programRoutes);  // <--- NEW

export default app;