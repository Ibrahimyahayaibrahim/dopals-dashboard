import dotenv from 'dotenv';
dotenv.config(); // <--- This runs ONCE at the very top. Perfect.

import express from 'express';
// Removed duplicate 'import dotenv' here
import cors from 'cors';
import path from 'path';
import connectDB from './src/config/db.js';
import { startCronJobs } from './src/services/cron.service.js';

// Import Routes
import authRoutes from './src/routes/auth.routes.js';
import departmentRoutes from './src/routes/department.routes.js';
import userRoutes from './src/routes/user.routes.js';
import dashboardRoutes from './src/routes/dashboard.routes.js';
import programRoutes from './src/routes/program.routes.js';
import uploadRoutes from './src/routes/upload.routes.js';
import broadcastRoutes from './src/routes/broadcast.routes.js';
import publicRoutes from './src/routes/public.routes.js';
import analyticsRoutes from './src/routes/analytics.routes.js';

// Removed duplicate 'dotenv.config()' here

connectDB();
startCronJobs();
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use('/api/public', publicRoutes);
app.use('/api/analytics', analyticsRoutes);

// --- MAKE UPLOADS FOLDER PUBLIC ---
const __dirname = path.resolve();
app.use('/uploads', express.static(path.join(__dirname, '/uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/programs', programRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/broadcast', broadcastRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));