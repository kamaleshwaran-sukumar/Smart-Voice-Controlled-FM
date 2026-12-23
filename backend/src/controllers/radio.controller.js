import { radioService } from '../services/radio.service.js';
import { commandService } from '../services/command.service.js';
import { config } from '../config/config.js';

export function getRadioState(req, res, next) {
  try {
    const state = radioService.getState();
    return res.status(200).json({
      success: true,
      ...state,
    });
  } catch (error) {
    next(error);
  }
}

export async function handleRadioCommand(req, res, next) {
  try {
    const { command, value, payload = {}, queue_for_device = false, device_id, is_sync = false, playback_status } = req.body;

    if (!command && !playback_status) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: command or playback_status',
      });
    }

    // Direct state sync from active web player - do not echo back voice events
    if (is_sync) {
      const targetStatus = playback_status || (command === 'play' ? 'playing' : command === 'pause' ? 'paused' : 'idle');
      const updated = radioService.updateState({
        playback_status: targetStatus,
        volume: value !== undefined ? value : payload.volume,
        is_muted: payload.is_muted,
        station_id: payload.station_id,
      });
      return res.status(200).json({
        success: true,
        sync: true,
        ...updated,
      });
    }

    const commandPayload = { ...payload };
    if (value !== undefined) {
      commandPayload.value = value;
      if (command && command.includes('volume')) {
        commandPayload.volume = value;
        commandPayload.step = value;
      }
      if (command && command.includes('station')) {
        commandPayload.station = value;
      }
    }

    // Execute on radio service
    const result = await commandService.processVoiceCommand({
      deviceId: device_id || 'web-client',
      rawCommand: command,
      commandId: `web-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      payload: commandPayload,
    });

    // Optionally queue for physical ESP32
    if (queue_for_device) {
      const targetDevice = device_id || config.deviceId;
      commandService.queuePendingCommand(targetDevice, {
        command,
        payload: commandPayload,
      });
    }

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export function streamRadioEvents(req, res) {
  // Setup SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
  });

  res.write('\n');
  radioService.addSseClient(res);

  // Keep alive comment every 20 seconds
  const keepAlive = setInterval(() => {
    res.write(': keep-alive\n\n');
  }, 20000);

  req.on('close', () => {
    clearInterval(keepAlive);
    radioService.removeSseClient(res);
  });
}
