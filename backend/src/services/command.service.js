import { config } from '../config/config.js';
import { radioService } from './radio.service.js';

// VC-02 Hex Code to Normalized Command String Map
const HEX_CODE_MAP = {
  '0x01': 'play',
  '0x02': 'stop',
  '0x03': 'pause',
  '0x04': 'play',
  '0x05': 'next_station',
  '0x06': 'previous_station',
  '0x07': 'next_station', // change channel
  '0x08': 'play_tamil',
  '0x09': 'play_hindi',
  '0x0a': 'play_english',
  '0x0b': 'volume_up',
  '0x0c': 'volume_down',
  '0x0d': 'set_volume_max',
  '0x0e': 'set_volume_min',
  '0x0f': 'mute',
  '0x10': 'unmute',
  '0x11': 'set_volume_50',
  '0x20': 'volume_up',   // VC-02 factory ACTmpInc (Warmer)
  '0x21': 'volume_down', // VC-02 factory ACTmpDec (Colder / Cooler)
  '0x29': 'play',        // VC-02 factory ColdOn
  '0x2a': 'stop',        // VC-02 factory ColdOff
  '0x2b': 'play',        // VC-02 factory WarmOn
  '0x2c': 'stop',        // VC-02 factory WarmOff
};

// Aliases
const COMMAND_ALIASES = {
  play: 'play',
  play_radio: 'play',
  start: 'play',
  start_radio: 'play',
  resume: 'play',
  resume_radio: 'play',
  radio_on: 'play',
  turn_on: 'play',
  turn_on_radio: 'play',
  pause: 'pause',
  pause_radio: 'pause',
  pause_music: 'pause',
  stop: 'stop',
  stop_radio: 'stop',
  radio_off: 'stop',
  turn_off: 'stop',
  turn_off_radio: 'stop',
  forward: 'next_station',
  backward: 'previous_station',
  prev_station: 'previous_station',
  next: 'next_station',
  previous: 'previous_station',
  vol_up: 'volume_up',
  vol_down: 'volume_down',
  louder: 'volume_up',
  softer: 'volume_down',
  warmer: 'volume_up',
  warm: 'volume_up',
  make_it_warmer: 'volume_up',
  actmpinc: 'volume_up',
  temp_up: 'volume_up',
  temperature_up: 'volume_up',
  colder: 'volume_down',
  cold: 'volume_down',
  cooler: 'volume_down',
  make_it_colder: 'volume_down',
  actmpdec: 'volume_down',
  temp_down: 'volume_down',
  temperature_down: 'volume_down',
  silence: 'mute',
};

class CommandService {
  constructor() {
    // Map of commandId -> { timestamp, command, result }
    this.processedCommands = new Map();
    // Queue of pending commands for ESP32: deviceId -> Array of commands
    this.pendingCommands = new Map();

    // Clean up processed commands older than deduplication window every 30s
    setInterval(() => this.cleanupProcessedCommands(), 30000);
  }

  normalizeCommand(rawCommand) {
    if (!rawCommand || typeof rawCommand !== 'string') return null;

    const trimmed = rawCommand.trim().toLowerCase();

    // Check if it's a VC-02 hex code
    if (HEX_CODE_MAP[trimmed]) {
      return HEX_CODE_MAP[trimmed];
    }
    const hexPrefixed = trimmed.startsWith('0x') ? trimmed : `0x${trimmed}`;
    if (HEX_CODE_MAP[hexPrefixed]) {
      return HEX_CODE_MAP[hexPrefixed];
    }

    // Replace spaces/dashes with underscores (e.g. "next station" -> "next_station")
    const underscored = trimmed.replace(/[\s-]+/g, '_');

    // Check aliases
    if (COMMAND_ALIASES[underscored]) {
      return COMMAND_ALIASES[underscored];
    }

    return underscored;
  }

  isDuplicate(commandId) {
    if (!commandId) return false;
    const existing = this.processedCommands.get(commandId);
    if (!existing) return false;

    const elapsed = Date.now() - existing.timestamp;
    return elapsed < config.commandDeduplicationWindowMs;
  }

  recordProcessed(commandId, command, result) {
    if (commandId) {
      this.processedCommands.set(commandId, {
        timestamp: Date.now(),
        command,
        result,
      });
    }
  }

  cleanupProcessedCommands() {
    const now = Date.now();
    for (const [id, entry] of this.processedCommands.entries()) {
      if (now - entry.timestamp > config.commandDeduplicationWindowMs * 2) {
        this.processedCommands.delete(id);
      }
    }
  }

  /**
   * Process a voice command received from ESP32 / VC-02
   */
  async processVoiceCommand({ deviceId, rawCommand, commandId, payload = {} }) {
    const command = this.normalizeCommand(rawCommand);

    if (!command) {
      throw new Error(`Unrecognized or invalid command: "${rawCommand}"`);
    }

    // Check deduplication
    if (commandId && this.isDuplicate(commandId)) {
      console.log(`[DEDUPLICATION] Ignoring duplicate command_id: ${commandId}`);
      return {
        executed: false,
        duplicate: true,
        command,
        command_id: commandId,
        message: 'Duplicate command ignored within debounce window',
        radio_state: radioService.getState(),
      };
    }

    let resultState;
    let message = '';

    switch (command) {
      case 'play':
      case 'radio_on':
      case 'resume': {
        resultState = radioService.play();
        message = 'Radio playback started';
        break;
      }

      case 'radio_off':
      case 'stop': {
        resultState = radioService.stop();
        message = 'Radio playback stopped';
        break;
      }

      case 'pause': {
        resultState = radioService.pause();
        message = 'Radio playback paused';
        break;
      }

      case 'next_station': {
        resultState = radioService.nextStation();
        message = `Switched to next station: ${resultState.station_name}`;
        break;
      }

      case 'previous_station': {
        resultState = radioService.previousStation();
        message = `Switched to previous station: ${resultState.station_name}`;
        break;
      }

      case 'volume_up': {
        const step = payload.step || 10;
        resultState = radioService.volumeUp(step);
        message = `Volume increased to ${resultState.volume}%`;
        break;
      }

      case 'volume_down': {
        const step = payload.step || 10;
        resultState = radioService.volumeDown(step);
        message = `Volume decreased to ${resultState.volume}%`;
        break;
      }

      case 'set_volume': {
        const vol = payload.volume !== undefined ? payload.volume : 50;
        resultState = radioService.setVolume(vol);
        message = `Volume set to ${resultState.volume}%`;
        break;
      }

      case 'set_volume_50': {
        resultState = radioService.setVolume(50);
        message = 'Volume set to 50%';
        break;
      }

      case 'set_volume_max': {
        resultState = radioService.setVolume(100);
        message = 'Volume set to maximum (100%)';
        break;
      }

      case 'set_volume_min': {
        resultState = radioService.setVolume(0);
        message = 'Volume set to minimum (0%)';
        break;
      }

      case 'mute': {
        resultState = radioService.mute();
        message = 'Radio audio muted';
        break;
      }

      case 'unmute': {
        resultState = radioService.unmute();
        message = `Radio audio unmuted (${resultState.volume}%)`;
        break;
      }

      case 'select_station': {
        const identifier = payload.station || payload.index || payload.name;
        resultState = radioService.selectStation(identifier);
        message = `Selected station: ${resultState.station_name}`;
        break;
      }

      case 'play_tamil': {
        resultState = radioService.selectStation('tamil');
        message = `Tuned into Tamil radio: ${resultState.station_name}`;
        break;
      }

      case 'play_hindi': {
        resultState = radioService.selectStation('hindi');
        message = `Tuned into Hindi radio: ${resultState.station_name}`;
        break;
      }

      case 'play_english': {
        resultState = radioService.selectStation('english');
        message = `Tuned into English radio: ${resultState.station_name}`;
        break;
      }

      default: {
        throw new Error(`Command "${command}" is not supported`);
      }
    }

    // Record for deduplication
    this.recordProcessed(commandId, command, resultState);

    // Broadcast voice event to frontend SSE listeners
    radioService.broadcastVoiceEvent({
      command,
      command_id: commandId,
      device_id: deviceId,
      message,
      timestamp: Date.now(),
      state: resultState,
    });

    return {
      executed: true,
      duplicate: false,
      command,
      command_id: commandId,
      message,
      radio_state: resultState,
    };
  }

  // Pending commands queue for ESP32 device retrieval
  queuePendingCommand(deviceId, commandData) {
    if (!this.pendingCommands.has(deviceId)) {
      this.pendingCommands.set(deviceId, []);
    }
    const queue = this.pendingCommands.get(deviceId);
    const item = {
      command_id: commandData.command_id || `cmd-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      command: commandData.command,
      payload: commandData.payload || {},
      created_at: Date.now(),
    };
    queue.push(item);
    return item;
  }

  getPendingCommands(deviceId) {
    const queue = this.pendingCommands.get(deviceId) || [];
    return queue;
  }

  acknowledgeCommand(deviceId, commandId, status = 'success') {
    const queue = this.pendingCommands.get(deviceId);
    if (!queue) return false;

    const initialLength = queue.length;
    const filtered = queue.filter((c) => c.command_id !== commandId);
    this.pendingCommands.set(deviceId, filtered);

    return filtered.length < initialLength;
  }
}

export const commandService = new CommandService();
