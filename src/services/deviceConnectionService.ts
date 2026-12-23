import { DEFAULT_DEVICE_CONFIG, STORAGE_KEYS } from '../config/deviceConfig';
import { HEX_TO_COMMAND } from '../config/voiceCommands';
import { DeviceConfig, DeviceTelemetry, Esp32ConnectionStatus, Vc02RecognitionState } from '../types/device';
import { VoiceCommandId, VoiceCommandMessage } from '../types/voiceCommand';

type DeviceStateListener = (state: DeviceConnectionState) => void;
type CommandReceivedListener = (message: VoiceCommandMessage) => void;

export interface DeviceConnectionState {
  status: Esp32ConnectionStatus;
  vc02State: Vc02RecognitionState;
  config: DeviceConfig;
  telemetry: DeviceTelemetry;
  latencyMs: number | null;
  lastCommand: VoiceCommandMessage | null;
  errorMessage: string | null;
}

class DeviceConnectionService {
  private static instance: DeviceConnectionService;
  private ws: WebSocket | null = null;
  private config: DeviceConfig;
  private status: Esp32ConnectionStatus = 'disconnected';
  private vc02State: Vc02RecognitionState = 'offline';
  private telemetry: DeviceTelemetry = {};
  private latencyMs: number | null = null;
  private lastCommand: VoiceCommandMessage | null = null;
  private errorMessage: string | null = null;

  private reconnectTimer: any = null;
  private pingTimer: any = null;
  private pingStartTime: number = 0;
  private demoTimer: any = null;

  private stateListeners: Set<DeviceStateListener> = new Set();
  private commandListeners: Set<CommandReceivedListener> = new Set();

  private constructor() {
    this.config = this.loadConfig();
    if (this.config.autoConnect && !this.config.demoMode) {
      this.connect();
    }
  }

  public static getInstance(): DeviceConnectionService {
    if (!DeviceConnectionService.instance) {
      DeviceConnectionService.instance = new DeviceConnectionService();
    }
    return DeviceConnectionService.instance;
  }

  private loadConfig(): DeviceConfig {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DEVICE_CONFIG);
      if (saved) {
        return { ...DEFAULT_DEVICE_CONFIG, ...JSON.parse(saved) };
      }
    } catch {}
    return { ...DEFAULT_DEVICE_CONFIG };
  }

  public saveConfig(newConfig: Partial<DeviceConfig>): void {
    this.config = { ...this.config, ...newConfig };
    try {
      localStorage.setItem(STORAGE_KEYS.DEVICE_CONFIG, JSON.stringify(this.config));
    } catch {}
    this.notifyState();
  }

  public connect(): void {
    if (this.config.demoMode) {
      this.startDemoMode();
      return;
    }

    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.setStatus('connecting');
    this.errorMessage = null;

    try {
      const url = this.config.wsUrl.trim();
      this.ws = new WebSocket(url);

      const connectionTimeout = setTimeout(() => {
        if (this.ws && this.ws.readyState !== WebSocket.OPEN) {
          this.ws.close();
          this.setStatus('error');
          this.errorMessage = `Connection timed out to ${url}. Verify ESP32 is powered and on same Wi-Fi.`;
          this.vc02State = 'offline';
          this.scheduleReconnect();
        }
      }, this.config.timeoutMs || 4000);

      this.ws.onopen = () => {
        clearTimeout(connectionTimeout);
        this.setStatus('connected');
        this.vc02State = 'listening';
        this.errorMessage = null;
        this.startHeartbeat();

        // Request initial device status from ESP32
        this.send({ type: 'status_request', action: 'get_telemetry' });
      };

      this.ws.onmessage = (event) => {
        this.handleIncomingRawMessage(event.data);
      };

      this.ws.onclose = (event) => {
        clearTimeout(connectionTimeout);
        this.stopHeartbeat();
        const wasConnected = this.status === 'connected';
        this.setStatus('disconnected');
        this.vc02State = 'offline';

        if (wasConnected && !event.wasClean) {
          this.scheduleReconnect();
        }
      };

      this.ws.onerror = (err) => {
        console.warn('ESP32 WebSocket error:', err);
        this.setStatus('error');
        this.errorMessage = `Cannot reach ESP32 at ${this.config.wsUrl}. Check IP address.`;
        this.vc02State = 'offline';
      };
    } catch (e: any) {
      this.setStatus('error');
      this.errorMessage = e?.message || 'WebSocket initialization failed';
      this.vc02State = 'offline';
      this.scheduleReconnect();
    }
  }

  public disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopHeartbeat();
    this.stopDemoMode();

    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }

    this.setStatus('disconnected');
    this.vc02State = 'offline';
    this.latencyMs = null;
    this.notifyState();
  }

  private scheduleReconnect(): void {
    if (this.config.demoMode) return;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);

    this.setStatus('reconnecting');
    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, this.config.reconnectIntervalMs || 4000);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.pingStartTime = performance.now();
        this.send({ type: 'ping', timestamp: Date.now() });
      }
    }, 5000);
  }

  private stopHeartbeat(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  public send(payload: any): boolean {
    if (this.config.demoMode) {
      console.log('[Demo Mode] Emulated outbound payload to ESP32:', payload);
      return true;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        const msg = typeof payload === 'string' ? payload : JSON.stringify(payload);
        this.ws.send(msg);
        return true;
      } catch (e) {
        console.error('Failed to send payload to ESP32:', e);
        return false;
      }
    }
    return false;
  }

  private handleIncomingRawMessage(rawData: string): void {
    if (!rawData) return;

    // Check for pong heartbeat
    if (rawData.includes('"type":"pong"') || rawData === 'pong') {
      if (this.pingStartTime > 0) {
        this.latencyMs = Math.round(performance.now() - this.pingStartTime);
        this.notifyState();
      }
      return;
    }

    try {
      const parsed = JSON.parse(rawData);

      // ESP32 telemetry packet
      if (parsed.type === 'device_telemetry') {
        this.telemetry = {
          uptimeSeconds: parsed.uptime,
          freeHeapBytes: parsed.freeHeap,
          wifiRssi: parsed.rssi,
          ipAddress: parsed.ip,
          firmwareVersion: parsed.firmwareVersion || 'v1.0.0-ESP32',
          baudRate: parsed.baudRate || 9600,
          uartRxCount: parsed.uartRxCount,
        };
        this.notifyState();
        return;
      }

      // Voice command packet
      if (parsed.type === 'voice_command') {
        this.handleStandardVoiceCommand({
          type: 'voice_command',
          command: parsed.command as VoiceCommandId,
          source: (parsed.source || 'VC02') as any,
          deviceId: parsed.deviceId || 'esp32-radio',
          timestamp: parsed.timestamp || Date.now(),
          rawCode: parsed.rawCode,
          payload: parsed.payload,
        });
        return;
      }

      // VC-02 state change packet
      if (parsed.type === 'vc02_state') {
        this.vc02State = parsed.state || 'listening';
        this.notifyState();
        return;
      }
    } catch {
      // Not JSON: check if it is raw UART string like "CMD:0x05" or "NEXT_STATION"
      this.handleRawUartString(rawData.trim());
    }
  }

  private handleRawUartString(raw: string): void {
    const cleaned = raw.toUpperCase().replace(/^(CMD:|VC02:|UART:)/i, '').trim();

    // Check hex lookup
    const lower = cleaned.toLowerCase();
    const hexKey = lower.startsWith('0x') ? lower : `0x${lower.padStart(2, '0')}`;
    let commandId: VoiceCommandId | undefined = HEX_TO_COMMAND[hexKey];

    if (!commandId) {
      // Check if text is direct command name
      commandId = cleaned as VoiceCommandId;
    }

    if (commandId) {
      this.handleStandardVoiceCommand({
        type: 'voice_command',
        command: commandId,
        source: 'VC02',
        deviceId: 'esp32-radio',
        timestamp: Date.now(),
        rawCode: raw,
      });
    } else {
      console.warn('Unrecognized raw VC-02 UART command:', raw);
    }
  }

  private handleStandardVoiceCommand(message: VoiceCommandMessage): void {
    this.lastCommand = message;
    this.vc02State = 'command_executed';
    this.notifyState();

    // Dispatch to registered voice command handlers
    this.commandListeners.forEach((fn) => fn(message));

    // Return VC-02 back to listening state after brief glow
    setTimeout(() => {
      if (this.status === 'connected') {
        this.vc02State = 'listening';
        this.notifyState();
      }
    }, 1200);
  }

  // DEMO MODE SIMULATOR: Allows full hands-on testing of VC-02 voice commands without physical ESP32
  public setDemoMode(enabled: boolean): void {
    this.config.demoMode = enabled;
    this.saveConfig({ demoMode: enabled });

    if (enabled) {
      this.disconnect();
      this.startDemoMode();
    } else {
      this.stopDemoMode();
      this.connect();
    }
  }

  private startDemoMode(): void {
    this.stopDemoMode();
    this.setStatus('connected');
    this.vc02State = 'listening';
    this.latencyMs = 8;
    this.telemetry = {
      uptimeSeconds: 1420,
      freeHeapBytes: 284160,
      wifiRssi: -52,
      ipAddress: '192.168.1.150 (Demo Emulated)',
      firmwareVersion: 'v1.0.0-DEMO',
      baudRate: 9600,
      uartRxCount: 14,
    };
    this.errorMessage = null;
    this.notifyState();
  }

  private stopDemoMode(): void {
    if (this.demoTimer) {
      clearTimeout(this.demoTimer);
      this.demoTimer = null;
    }
  }

  public simulateVoiceCommand(cmdId: VoiceCommandId, rawCode?: string): void {
    this.vc02State = 'recognizing';
    this.notifyState();

    setTimeout(() => {
      this.handleStandardVoiceCommand({
        type: 'voice_command',
        command: cmdId,
        source: 'DEMO',
        deviceId: 'esp32-demo-sim',
        timestamp: Date.now(),
        rawCode: rawCode || '0x??',
      });
    }, 300);
  }

  private setStatus(newStatus: Esp32ConnectionStatus): void {
    this.status = newStatus;
    this.notifyState();
  }

  public getState(): DeviceConnectionState {
    return {
      status: this.status,
      vc02State: this.vc02State,
      config: this.config,
      telemetry: this.telemetry,
      latencyMs: this.latencyMs,
      lastCommand: this.lastCommand,
      errorMessage: this.errorMessage,
    };
  }

  public subscribeState(listener: DeviceStateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.getState());
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public onCommand(listener: CommandReceivedListener): () => void {
    this.commandListeners.add(listener);
    return () => {
      this.commandListeners.delete(listener);
    };
  }

  private notifyState(): void {
    const s = this.getState();
    this.stateListeners.forEach((fn) => fn(s));
  }
}

export const deviceConnectionService = DeviceConnectionService.getInstance();
