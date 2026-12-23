import { Router } from 'express';
import {
  handleVoiceCommand,
  getPendingCommands,
  acknowledgeCommand,
  getDeviceStatus,
  updateDeviceStatus,
} from '../controllers/device.controller.js';
import { authenticateDevice } from '../middleware/auth.middleware.js';

const router = Router();

// Device voice command receiver (Authenticated)
router.post('/voice-command', authenticateDevice, handleVoiceCommand);

// Retrieve pending commands for ESP32 (Authenticated)
router.get('/commands', authenticateDevice, getPendingCommands);

// Acknowledge executed command from ESP32 (Authenticated)
router.post('/command-ack', authenticateDevice, acknowledgeCommand);

// Device connectivity & telemetry status (Public / Local bridge)
router.get('/status', getDeviceStatus);
router.post('/status', updateDeviceStatus);

export default router;
