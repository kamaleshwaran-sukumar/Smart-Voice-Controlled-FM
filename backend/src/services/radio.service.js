import { config } from '../config/config.js';

class RadioService {
  constructor() {
    this.stations = [...config.stations];
    this.stationIndex = 0;
    this.currentStation = this.stations[0] || null;
    this.playbackStatus = 'idle'; // 'idle' | 'playing' | 'paused' | 'loading' | 'error'
    this.volume = 75;
    this.previousVolume = 75;
    this.isMuted = false;
    this.lastUpdated = Date.now();
    this.lastCommand = null;

    // Server-Sent Events (SSE) clients for real-time push to frontend
    this.sseClients = new Set();
  }

  getState() {
    return {
      current_station: this.currentStation,
      station_index: this.stationIndex,
      station_name: this.currentStation ? this.currentStation.name : 'No Station',
      playback_status: this.playbackStatus,
      volume: this.volume,
      is_muted: this.isMuted,
      last_updated: this.lastUpdated,
      last_command: this.lastCommand,
    };
  }

  updateState(updates = {}) {
    if (updates.playback_status !== undefined) {
      this.playbackStatus = updates.playback_status;
    }
    if (updates.volume !== undefined) {
      this.volume = Math.max(0, Math.min(100, Math.round(updates.volume)));
    }
    if (updates.is_muted !== undefined) {
      this.isMuted = Boolean(updates.is_muted);
    }
    if (updates.station_index !== undefined && this.stations[updates.station_index]) {
      this.stationIndex = updates.station_index;
      this.currentStation = this.stations[this.stationIndex];
    }
    if (updates.station_id) {
      const idx = this.stations.findIndex((s) => s.id === updates.station_id);
      if (idx !== -1) {
        this.stationIndex = idx;
        this.currentStation = this.stations[idx];
      }
    }
    this.lastUpdated = Date.now();
    this.broadcastStateChange();
    return this.getState();
  }

  play() {
    this.playbackStatus = 'playing';
    this.lastUpdated = Date.now();
    this.broadcastStateChange();
    return this.getState();
  }

  pause() {
    this.playbackStatus = 'paused';
    this.lastUpdated = Date.now();
    this.broadcastStateChange();
    return this.getState();
  }

  stop() {
    this.playbackStatus = 'idle';
    this.lastUpdated = Date.now();
    this.broadcastStateChange();
    return this.getState();
  }

  resume() {
    this.playbackStatus = 'playing';
    this.lastUpdated = Date.now();
    this.broadcastStateChange();
    return this.getState();
  }

  nextStation() {
    if (this.stations.length === 0) return this.getState();
    this.stationIndex = (this.stationIndex + 1) % this.stations.length;
    this.currentStation = this.stations[this.stationIndex];
    this.playbackStatus = 'playing';
    this.lastUpdated = Date.now();
    this.broadcastStateChange();
    return this.getState();
  }

  previousStation() {
    if (this.stations.length === 0) return this.getState();
    this.stationIndex = (this.stationIndex - 1 + this.stations.length) % this.stations.length;
    this.currentStation = this.stations[this.stationIndex];
    this.playbackStatus = 'playing';
    this.lastUpdated = Date.now();
    this.broadcastStateChange();
    return this.getState();
  }

  selectStation(identifier) {
    if (typeof identifier === 'number') {
      if (identifier >= 0 && identifier < this.stations.length) {
        this.stationIndex = identifier;
        this.currentStation = this.stations[this.stationIndex];
        this.playbackStatus = 'playing';
        this.lastUpdated = Date.now();
        this.broadcastStateChange();
        return this.getState();
      }
    }

    if (typeof identifier === 'string') {
      const q = identifier.toLowerCase().trim();
      const foundIdx = this.stations.findIndex(
        (s) =>
          s.id.toLowerCase() === q ||
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase() === q
      );
      if (foundIdx !== -1) {
        this.stationIndex = foundIdx;
        this.currentStation = this.stations[this.stationIndex];
        this.playbackStatus = 'playing';
        this.lastUpdated = Date.now();
        this.broadcastStateChange();
        return this.getState();
      }
    }

    return this.getState();
  }

  setVolume(vol) {
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    this.volume = clamped;
    if (this.isMuted && clamped > 0) {
      this.isMuted = false;
    }
    this.lastUpdated = Date.now();
    this.broadcastStateChange();
    return this.getState();
  }

  volumeUp(step = 10) {
    return this.setVolume(this.volume + step);
  }

  volumeDown(step = 10) {
    return this.setVolume(this.volume - step);
  }

  mute() {
    this.previousVolume = this.volume > 0 ? this.volume : 50;
    this.isMuted = true;
    this.lastUpdated = Date.now();
    this.broadcastStateChange();
    return this.getState();
  }

  unmute() {
    this.isMuted = false;
    if (this.volume === 0) {
      this.volume = this.previousVolume || 50;
    }
    this.lastUpdated = Date.now();
    this.broadcastStateChange();
    return this.getState();
  }

  // SSE Client Management for real-time web player syncing
  addSseClient(res) {
    this.sseClients.add(res);
    // Send immediate state snapshot
    res.write(`data: ${JSON.stringify({ type: 'state', state: this.getState() })}\n\n`);
  }

  removeSseClient(res) {
    this.sseClients.delete(res);
  }

  broadcastStateChange() {
    const payload = JSON.stringify({ type: 'state', state: this.getState() });
    for (const client of this.sseClients) {
      try {
        client.write(`data: ${payload}\n\n`);
      } catch {
        this.sseClients.delete(client);
      }
    }
  }

  broadcastVoiceEvent(eventData) {
    const payload = JSON.stringify({ type: 'voice_command', data: eventData });
    for (const client of this.sseClients) {
      try {
        client.write(`data: ${payload}\n\n`);
      } catch {
        this.sseClients.delete(client);
      }
    }
  }
}

export const radioService = new RadioService();
