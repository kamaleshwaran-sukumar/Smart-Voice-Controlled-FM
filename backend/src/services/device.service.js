import { config } from '../config/config.js';

class DeviceService {
  constructor() {
    this.devices = new Map();
    // Initialize default expected device
    this.devices.set(config.deviceId, {
      device_id: config.deviceId,
      name: 'ESP32-WROOM-32 Voice Radio',
      last_seen: null,
      ip: null,
      status: 'offline',
      telemetry: {},
      command_count: 0,
      ack_count: 0,
    });
  }

  recordActivity(deviceId, ip, telemetry = {}) {
    const existing = this.devices.get(deviceId) || {
      device_id: deviceId,
      name: 'ESP32 Device',
      command_count: 0,
      ack_count: 0,
    };

    const updated = {
      ...existing,
      last_seen: Date.now(),
      ip: ip || existing.ip,
      status: 'online',
      telemetry: { ...existing.telemetry, ...telemetry },
      command_count: existing.command_count + 1,
    };

    this.devices.set(deviceId, updated);
    return updated;
  }

  recordAck(deviceId) {
    const existing = this.devices.get(deviceId);
    if (existing) {
      existing.ack_count += 1;
      existing.last_seen = Date.now();
    }
  }

  updateStatus(deviceId, statusData = {}) {
    const existing = this.devices.get(deviceId) || {
      device_id: deviceId,
      name: 'ESP32 Device',
      command_count: 0,
      ack_count: 0,
    };

    const updated = {
      ...existing,
      ...statusData,
      last_seen: Date.now(),
      status: statusData.status || (statusData.connected ? 'online' : 'offline'),
      connection_method: statusData.connection_method || 'usb_serial',
      voice_module: statusData.voice_module || existing.voice_module || 'connected',
      port_info: statusData.port_info || existing.port_info,
    };

    this.devices.set(deviceId, updated);
    return this.getDeviceStatus(deviceId);
  }

  getDeviceStatus(deviceId = config.deviceId) {
    const dev = this.devices.get(deviceId);
    if (!dev) {
      return {
        device_id: deviceId,
        status: 'unknown',
        is_online: false,
        last_seen: null,
      };
    }

    const now = Date.now();
    const isOnline = dev.last_seen && now - dev.last_seen < config.deviceOfflineThresholdMs;

    return {
      device_id: dev.device_id,
      name: dev.name,
      status: isOnline ? 'online' : 'offline',
      is_online: isOnline,
      last_seen: dev.last_seen,
      last_seen_iso: dev.last_seen ? new Date(dev.last_seen).toISOString() : null,
      ip: dev.ip,
      telemetry: dev.telemetry,
      command_count: dev.command_count,
      ack_count: dev.ack_count,
    };
  }

  getAllDevices() {
    return Array.from(this.devices.values()).map((d) => this.getDeviceStatus(d.device_id));
  }
}

export const deviceService = new DeviceService();
