import { Router } from 'express';
import {
  getRadioState,
  handleRadioCommand,
  streamRadioEvents,
} from '../controllers/radio.controller.js';

const router = Router();

// Current radio player state
router.get('/state', getRadioState);

// Receive command from website controls
router.post('/command', handleRadioCommand);

// Real-time Server-Sent Events (SSE) stream for web frontend
router.get('/events', streamRadioEvents);

export default router;
