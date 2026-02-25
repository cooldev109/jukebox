import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { generalLimiter } from './middleware/rateLimiter.js';

// Route imports
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import songsRoutes from './modules/songs/songs.routes.js';
import venuesRoutes from './modules/venues/venues.routes.js';
import machinesRoutes from './modules/machines/machines.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import queueRoutes from './modules/queue/queue.routes.js';
import affiliatesRoutes from './modules/affiliates/affiliates.routes.js';

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: env.CORS_ORIGIN.split(','),
  credentials: true,
}));
app.use(generalLimiter);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/songs', songsRoutes);
app.use('/api/venues', venuesRoutes);
app.use('/api/machines', machinesRoutes);
app.use('/api/wallet', paymentsRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/affiliates', affiliatesRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Global error handler
app.use(errorHandler);

export default app;
