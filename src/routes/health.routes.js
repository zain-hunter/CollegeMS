import { Router } from 'express';
import mongoose from 'mongoose';

export const healthRoutes = Router();

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Get service health
 *     tags:
 *       - System
 *     responses:
 *       200:
 *         description: Database and API are healthy
 *       503:
 *         description: Database is unavailable
 */
healthRoutes.get('/', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected ? 'Service is healthy' : 'Database unavailable',
    data: {
      status: databaseConnected ? 'healthy' : 'degraded',
      database: databaseConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    },
  });
});
