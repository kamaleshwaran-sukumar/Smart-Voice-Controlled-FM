import { commandService } from '../services/command.service.js';
import { deviceService } from '../services/device.service.js';

export async function handleVoiceCommand(req, res, next) {
  try {
    const { device_id, command, command_id, payload, telemetry } = req.body;

    if (!device_id) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: device_id',
        code: 'DEVICE_ID_REQUIRED',
      });
    }

    if (!command) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: command',
        code: 'COMMAND_REQUIRED',
      });
    }

    // Auto-generate command_id if not supplied by ESP32
    const finalCommandId =
      command_id || `cmd-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

    // Record device activity & telemetry
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    deviceService.recordActivity(device_id, clientIp, telemetry);

    // Process the command
    const result = await commandService.processVoiceCommand({
      deviceId: device_id,
      rawCommand: command,
      commandId: finalCommandId,
      payload,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export function getPendingCommands(req, res, next) {
  try {
    const deviceId = req.deviceId || req.query.device_id;
    if (!deviceId) {
      return res.status(400).json({
        success: false,
        error: 'device_id parameter is required',
      });
    }

    const commands = commandService.getPendingCommands(deviceId);
    return res.status(200).json({
      success: true,
      device_id: deviceId,
      count: commands.length,
      commands,
    });
  } catch (error) {
    next(error);
  }
}

export function acknowledgeCommand(req, res, next) {
  try {
    const { device_id, command_id, status = 'success' } = req.body;

    if (!device_id || !command_id) {
      return res.status(400).json({
        success: false,
        error: 'Both device_id and command_id are required',
      });
    }

    const acknowledged = commandService.acknowledgeCommand(device_id, command_id, status);
    deviceService.recordAck(device_id);

    return res.status(200).json({
      success: true,
      command_id,
      acknowledged,
      message: acknowledged ? 'Command acknowledged and removed from queue' : 'Command was not in queue',
    });
  } catch (error) {
    next(error);
  }
}

export function getDeviceStatus(req, res, next) {
  try {
    const deviceId = req.query.device_id;
    if (deviceId) {
      const status = deviceService.getDeviceStatus(deviceId);
      return res.status(200).json({ success: true, device: status });
    }

    const allDevices = deviceService.getAllDevices();
    return res.status(200).json({ success: true, devices: allDevices });
  } catch (error) {
    next(error);
  }
}

export function updateDeviceStatus(req, res, next) {
  try {
    const { device_id, status, connected, voice_module, port_info, telemetry } = req.body;
    const deviceId = device_id || req.deviceId || 'esp32-radio-01';

    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const updated = deviceService.updateStatus(deviceId, {
      status,
      connected,
      voice_module,
      port_info,
      ip: clientIp,
      telemetry,
    });

    return res.status(200).json({
      success: true,
      message: 'Device status updated',
      device: updated,
    });
  } catch (error) {
    next(error);
  }
}

