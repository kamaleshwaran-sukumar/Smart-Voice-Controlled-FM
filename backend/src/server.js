import express from 'express';
import cors from 'cors';
import { config } from './config/config.js';
import deviceRoutes from './routes/device.routes.js';
import radioRoutes from './routes/radio.routes.js';
import { requestLogger } from './middleware/logger.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';

const app = express();

// CORS configuration supporting frontend dev server and local network devices
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, ESP32 HTTP client)
      if (!origin) return callback(null, true);
      // Allow localhost on any port (e.g. 5173, 3000, 4173) and local network IP addresses
      if (
        origin.includes('localhost') ||
        origin.includes('127.0.0.1') ||
        origin.startsWith('http://192.168.') ||
        origin.startsWith('http://10.')
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-device-token', 'x-device-id', 'x-api-key'],
    credentials: true,
  })
);

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use(requestLogger);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    service: 'voicewave-backend',
    version: '1.0.0',
  });
});

// Mount Routes
app.use('/api/device', deviceRoutes);
app.use('/api/radio', radioRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Endpoint not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
  });
});

// Centralized Error Handling
app.use(errorHandler);

// Start Server
const server = app.listen(config.port, '0.0.0.0', () => {
  console.log('====================================================');
  console.log(`  VOICEWAVE BACKEND REST API SERVER RUNNING`);
  console.log(`  Local URL:    http://localhost:${config.port}`);
  console.log(`  Health Check: http://localhost:${config.port}/api/health`);
  console.log(`  Radio State:  http://localhost:${config.port}/api/radio/state`);
  console.log(`  Device API:   http://localhost:${config.port}/api/device/voice-command`);
  console.log(`  Device Token: ${config.deviceAuthToken}`);
  console.log('====================================================');
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down server gracefully...');
  server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down server gracefully...');
  server.close(() => process.exit(0));
});

export default app;
