import { config } from '../config/config.js';

/**
 * Authentication middleware for ESP32 hardware device endpoints.
 * Validates device token via:
 * 1. Header: 'x-device-token'
 * 2. Header: 'x-api-key'
 * 3. Header: 'Authorization: Bearer <token>'
 * 4. Body: 'token' or 'auth_token'
 */
export function authenticateDevice(req, res, next) {
  const token =
    req.headers['x-device-token'] ||
    req.headers['x-api-key'] ||
    (req.headers['authorization'] && req.headers['authorization'].replace(/^Bearer\s+/i, '')) ||
    (req.body && (req.body.token || req.body.auth_token));

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Missing device authentication token',
      code: 'AUTH_TOKEN_MISSING',
    });
  }

  if (token !== config.deviceAuthToken) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Invalid device authentication token',
      code: 'AUTH_TOKEN_INVALID',
    });
  }

  // Validate device_id presence on POST requests
  const deviceId = req.body?.device_id || req.headers['x-device-id'] || req.query?.device_id;
  if (!deviceId) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request: device_id is required',
      code: 'DEVICE_ID_REQUIRED',
    });
  }

  req.deviceId = deviceId;
  next();
}
