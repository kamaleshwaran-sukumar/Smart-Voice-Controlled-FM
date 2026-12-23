import { audioService } from './audioService';
import { stationService } from './stationService';
import { voiceCommandService } from './voiceCommandService';
import { VoiceCommandId } from '../types/voiceCommand';

type BackendConnectionListener = (connected: boolean, deviceStatus: any) => void;

class BackendRadioService {
  private static instance: BackendRadioService;
  private backendBaseUrl: string = 'http://localhost:5000';
  private eventSource: EventSource | null = null;
  private isConnected: boolean = false;
  private deviceStatus: any = null;
  private statusPollTimer: any = null;
  private listeners: Set<BackendConnectionListener> = new Set();
  private isSyncingFromBackend: boolean = false;

  private constructor() {
    const savedUrl = localStorage.getItem('voicewave_backend_url');
    if (savedUrl) {
      this.backendBaseUrl = savedUrl;
    }
    this.connect();
    this.startDeviceStatusPolling();
    this.listenToAudioService();
  }

  public static getInstance(): BackendRadioService {
    if (!BackendRadioService.instance) {
      BackendRadioService.instance = new BackendRadioService();
    }
    return BackendRadioService.instance;
  }

  public setBackendUrl(url: string): void {
    this.backendBaseUrl = url.replace(/\/+$/, '');
    localStorage.setItem('voicewave_backend_url', this.backendBaseUrl);
    this.reconnect();
  }

  public getBackendUrl(): string {
    return this.backendBaseUrl;
  }

  public isBackendOnline(): boolean {
    return this.isConnected;
  }

  public getLatestDeviceStatus(): any {
    return this.deviceStatus;
  }

  public reconnect(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.connect();
  }

  private connect(): void {
    try {
      const sseUrl = `${this.backendBaseUrl}/api/radio/events`;
      this.eventSource = new EventSource(sseUrl);

      this.eventSource.onopen = () => {
        this.isConnected = true;
        this.notify();
        this.fetchCurrentState();
      };

      this.eventSource.onmessage = (event) => {
        try {
          if (!event.data) return;
          const payload = JSON.parse(event.data);

          if (payload.type === 'voice_command') {
            this.handleVoiceCommandFromBackend(payload.data);
          } else if (payload.type === 'state') {
            this.handleStateUpdateFromBackend(payload.state);
          }
        } catch (e) {
          console.warn('Failed to parse SSE payload:', e);
        }
      };

      this.eventSource.onerror = () => {
        this.isConnected = false;
        this.notify();
      };
    } catch (e) {
      this.isConnected = false;
      this.notify();
    }
  }

  private async fetchCurrentState(): Promise<void> {
    try {
      const res = await fetch(`${this.backendBaseUrl}/api/radio/state`);
      if (res.ok) {
        const data = await res.json();
        this.handleStateUpdateFromBackend(data);
      }
    } catch {}
  }

  private handleVoiceCommandFromBackend(data: any): void {
    if (!data || !data.command) return;

    // Convert normalized lowercase command (e.g. "play", "stop", "pause", "next_station") to VoiceCommandId format
    let cmd = data.command.toUpperCase().replace(/[\s-]+/g, '_');
    if (cmd === 'START' || cmd === 'TURN_ON' || cmd === 'RESUME_RADIO' || cmd === 'START_RADIO') cmd = 'PLAY';
    if (cmd === 'TURN_OFF' || cmd === 'OFF' || cmd === 'STOP_RADIO') cmd = 'STOP';
    if (cmd === 'PAUSE_RADIO') cmd = 'PAUSE';
    if (cmd === 'WARMER' || cmd === 'WARM' || cmd === 'MAKE_IT_WARMER' || cmd === 'ACTMPINC') cmd = 'WARMER';
    if (cmd === 'COLDER' || cmd === 'COLD' || cmd === 'COOLER' || cmd === 'MAKE_IT_COLDER' || cmd === 'ACTMPDEC') cmd = 'COLDER';

    voiceCommandService.executeCommandMessage({
      type: 'voice_command',
      command: cmd as VoiceCommandId,
      source: 'ESP32',
      deviceId: data.device_id || 'esp32-radio-01',
      timestamp: data.timestamp || Date.now(),
      rawCode: data.command_id,
    });
  }

  private handleStateUpdateFromBackend(state: any): void {
    if (!state) return;

    this.isSyncingFromBackend = true;

    // Sync volume if different
    if (state.volume !== undefined) {
      const currentVol = audioService.getState().volume;
      if (Math.abs(currentVol - state.volume) >= 5) {
        audioService.setVolume(state.volume);
      }
    }

    // Sync mute if different
    if (state.is_muted !== undefined) {
      const isMuted = audioService.getState().isMuted;
      if (isMuted !== state.is_muted) {
        if (state.is_muted) audioService.mute();
        else audioService.unmute();
      }
    }

    // Sync station if needed
    if (state.current_station && state.current_station.id) {
      const currentLocal = audioService.getState().currentStation;
      if (!currentLocal || currentLocal.id !== state.current_station.id) {
        const localMatch = stationService.getStationById(state.current_station.id);
        if (localMatch) {
          if (state.playback_status === 'playing') {
            audioService.playStation(localMatch);
          }
        }
      }
    }

    setTimeout(() => {
      this.isSyncingFromBackend = false;
    }, 200);
  }

  // Listen to local website controls to update backend REST state
  private listenToAudioService(): void {
    audioService.subscribe((state) => {
      if (this.isSyncingFromBackend || !this.isConnected) return;

      // DO NOT send state sync during loading to prevent premature stop
      if (state.status === 'loading') return;

      const syncCmd = state.status === 'playing' ? 'play' : state.status === 'paused' ? 'pause' : 'stop';

      // Send state update to backend with is_sync: true so backend doesn't broadcast an echo voice command back
      fetch(`${this.backendBaseUrl}/api/radio/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          is_sync: true,
          command: syncCmd,
          playback_status: state.status,
          value: state.volume,
          payload: {
            station_id: state.currentStation?.id,
            volume: state.volume,
            is_muted: state.isMuted,
          },
        }),
      }).catch(() => {});
    });
  }

  // Poll device connection status every 6 seconds
  private startDeviceStatusPolling(): void {
    const poll = async () => {
      try {
        const res = await fetch(`${this.backendBaseUrl}/api/device/status`);
        if (res.ok) {
          const json = await res.json();
          if (json.devices && json.devices.length > 0) {
            this.deviceStatus = json.devices[0];
          } else if (json.device) {
            this.deviceStatus = json.device;
          }
          this.notify();
        }
      } catch {}
    };

    poll();
    this.statusPollTimer = setInterval(poll, 6000);
  }

  public async sendDeviceVoiceCommand(cmd: string, commandId?: string): Promise<any> {
    const res = await fetch(`${this.backendBaseUrl}/api/device/voice-command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-device-token': 'voicewave_esp32_secret_key_2026',
      },
      body: JSON.stringify({
        device_id: 'esp32-radio-01',
        command: cmd,
        command_id: commandId || `sim-${Date.now()}`,
      }),
    });
    return await res.json();
  }

  public subscribe(listener: BackendConnectionListener): () => void {
    this.listeners.add(listener);
    listener(this.isConnected, this.deviceStatus);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn(this.isConnected, this.deviceStatus));
  }
}

export const backendRadioService = BackendRadioService.getInstance();
