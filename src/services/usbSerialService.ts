import { backendRadioService } from './backendRadioService';
import { voiceCommandService } from './voiceCommandService';
import { VoiceCommandId } from '../types/voiceCommand';

export type UsbSerialStatus = 'unsupported' | 'disconnected' | 'connecting' | 'connected' | 'error';

export interface SerialLogEntry {
  id: string;
  timestamp: number;
  direction: 'rx' | 'tx' | 'info' | 'error';
  text: string;
}

export interface UsbDeviceInfo {
  name: string;
  deviceId: string;
  voiceModule: 'connected' | 'unknown' | 'error';
  portInfo: string;
  baudRate: number;
  lastCommand: string | null;
  lastCommandTime: number | null;
}

type UsbStatusListener = (status: UsbSerialStatus, info: UsbDeviceInfo, logs: SerialLogEntry[]) => void;

class UsbSerialService {
  private static instance: UsbSerialService;
  private port: any = null;
  private reader: any = null;
  private writer: any = null;
  private isReading: boolean = false;
  private keepReading: boolean = false;
  private status: UsbSerialStatus = 'disconnected';
  private logs: SerialLogEntry[] = [];
  private listeners: Set<UsbStatusListener> = new Set();

  private deviceInfo: UsbDeviceInfo = {
    name: 'ESP32-WROOM-32',
    deviceId: 'esp32-radio-01',
    voiceModule: 'unknown',
    portInfo: '',
    baudRate: 115200,
    lastCommand: null,
    lastCommandTime: null,
  };

  private constructor() {
    this.checkSupport();
    this.setupDisconnectListener();
  }

  public static getInstance(): UsbSerialService {
    if (!UsbSerialService.instance) {
      UsbSerialService.instance = new UsbSerialService();
    }
    return UsbSerialService.instance;
  }

  public isSupported(): boolean {
    return 'serial' in navigator;
  }

  private checkSupport(): void {
    if (!this.isSupported()) {
      this.status = 'unsupported';
      this.addLog('error', 'Web Serial API is not supported in this browser. Please use desktop Chrome, Edge, or Opera.');
    }
  }

  private setupDisconnectListener(): void {
    if (this.isSupported()) {
      (navigator as any).serial.addEventListener('disconnect', (event: any) => {
        this.addLog('info', 'ESP32 USB cable physically disconnected');
        if (this.port && event.target === this.port) {
          this.disconnect();
        }
      });
    }
  }

  private addLog(direction: 'rx' | 'tx' | 'info' | 'error', text: string): void {
    const entry: SerialLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: Date.now(),
      direction,
      text,
    };
    this.logs.unshift(entry);
    if (this.logs.length > 100) {
      this.logs.pop();
    }
    this.notify();
  }

  public getLogs(): SerialLogEntry[] {
    return this.logs;
  }

  public clearLogs(): void {
    this.logs = [];
    this.notify();
  }

  public getStatus(): UsbSerialStatus {
    return this.status;
  }

  public getDeviceInfo(): UsbDeviceInfo {
    return this.deviceInfo;
  }

  /**
   * Request serial port and open connection at 115200 baud
   */
  public async connect(): Promise<boolean> {
    if (!this.isSupported()) {
      this.status = 'unsupported';
      this.notify();
      return false;
    }

    if (this.status === 'connected' || this.status === 'connecting') {
      return true;
    }

    try {
      this.status = 'connecting';
      this.notify();
      this.addLog('info', 'Requesting USB Serial port permission...');

      // Prompt user to select ESP32 COM port
      this.port = await (navigator as any).serial.requestPort();

      const portInfo = this.port.getInfo ? this.port.getInfo() : {};
      const vid = portInfo.usbVendorId ? `VID: 0x${portInfo.usbVendorId.toString(16).toUpperCase()}` : '';
      const pid = portInfo.usbProductId ? `PID: 0x${portInfo.usbProductId.toString(16).toUpperCase()}` : '';
      this.deviceInfo.portInfo = [vid, pid].filter(Boolean).join(', ') || 'USB Serial Port';

      this.addLog('info', `Opening port (${this.deviceInfo.portInfo}) at 115200 baud...`);
      await this.port.open({ baudRate: 115200 });

      this.status = 'connected';
      this.keepReading = true;
      this.addLog('info', 'USB Serial Connected! Starting stream reader...');
      this.notify();

      // Notify backend of USB connection
      backendRadioService.sendDeviceVoiceCommand('device_status_update', `usb-status-${Date.now()}`).catch(() => {});

      // Handshake: ask ESP32 for status
      this.sendDeviceCommand('get_status');

      // Start background read loop
      this.startReading();
      return true;
    } catch (err: any) {
      console.warn('USB Serial connection failed:', err);
      this.status = 'error';
      this.addLog('error', err.message || 'Failed to open serial port (cancelled or busy)');
      this.notify();
      return false;
    }
  }

  /**
   * Cleanly disconnect and release locks
   */
  public async disconnect(): Promise<void> {
    this.keepReading = false;

    if (this.reader) {
      try {
        await this.reader.cancel();
      } catch {}
      try {
        this.reader.releaseLock();
      } catch {}
      this.reader = null;
    }

    if (this.port) {
      try {
        await this.port.close();
      } catch {}
      this.port = null;
    }

    this.status = 'disconnected';
    this.deviceInfo.voiceModule = 'unknown';
    this.addLog('info', 'USB Serial Disconnected.');
    this.notify();
  }

  /**
   * Continuous read loop with newline buffer framing
   */
  private async startReading(): Promise<void> {
    if (this.isReading || !this.port || !this.port.readable) return;
    this.isReading = true;

    const textDecoder = new TextDecoder();
    let buffer = '';

    try {
      while (this.port.readable && this.keepReading) {
        this.reader = this.port.readable.getReader();

        try {
          while (true) {
            const { value, done } = await this.reader.read();
            if (done) break;

            if (value) {
              const textChunk = textDecoder.decode(value, { stream: true });
              buffer += textChunk;

              // Extract complete lines delimited by \n
              let newlineIndex: number;
              while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
                const line = buffer.slice(0, newlineIndex).trim();
                buffer = buffer.slice(newlineIndex + 1);

                if (line) {
                  this.handleIncomingLine(line);
                }
              }
            }
          }
        } catch (readErr: any) {
          if (this.keepReading) {
            this.addLog('error', `Serial read error: ${readErr.message}`);
          }
        } finally {
          this.reader.releaseLock();
          this.reader = null;
        }
      }
    } catch (outerErr: any) {
      this.addLog('error', `Port closed or stream terminated: ${outerErr.message}`);
    } finally {
      this.isReading = false;
      if (this.status === 'connected') {
        this.status = 'disconnected';
        this.notify();
      }
    }
  }

  /**
   * Parse incoming newline-delimited JSON messages from ESP32
   */
  private handleIncomingLine(rawLine: string): void {
    this.addLog('rx', rawLine);

    try {
      const msg = JSON.parse(rawLine);

      // 1. Device Info Handshake
      if (msg.type === 'device_info') {
        if (msg.device) this.deviceInfo.name = msg.device;
        if (msg.device_id) this.deviceInfo.deviceId = msg.device_id;
        this.notify();
        return;
      }

      // 2. Status message
      if (msg.type === 'status') {
        if (msg.voice_module) {
          this.deviceInfo.voiceModule = msg.voice_module;
        }
        this.notify();
        return;
      }

      // 3. Command Acknowledgement
      if (msg.type === 'command_ack') {
        this.addLog('info', `ESP32 ACK received: command=${msg.command}, success=${msg.success}`);
        return;
      }

      // 4. Voice Command from VC-02
      if (msg.type === 'voice_command') {
        this.handleVoiceCommandMessage(msg);
        return;
      }
    } catch {
      // If ESP32 emitted plain debug text
      if (rawLine.startsWith('[DEBUG]') || rawLine.startsWith('[VC-02]')) {
        this.addLog('info', rawLine);
      } else {
        this.addLog('info', `Non-JSON serial: ${rawLine}`);
      }
    }
  }

  /**
   * Route voice command to Backend REST API & update local FM Radio player
   */
  private async handleVoiceCommandMessage(msg: any): Promise<void> {
    const rawCmd = (msg.command || '').trim();
    if (!rawCmd) return;

    this.deviceInfo.lastCommand = rawCmd;
    this.deviceInfo.lastCommandTime = Date.now();
    this.deviceInfo.voiceModule = 'connected';
    this.notify();

    const uniqueId = msg.command_id || `usb-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const devId = msg.device_id || this.deviceInfo.deviceId;

    this.addLog('info', `🎙️ Recognized Voice Command: "${rawCmd}" -> Sending to Backend REST API...`);

    // Helper to resolve mapped command string to VoiceCommandId
    const resolveCommandId = (cmd: string): VoiceCommandId => {
      let cmdUpper = cmd.toUpperCase().replace(/[\s-]+/g, '_');
      if (cmdUpper === 'START' || cmdUpper === 'TURN_ON' || cmdUpper === 'START_RADIO' || cmdUpper === 'RESUME_RADIO') return 'PLAY';
      if (cmdUpper === 'STOP_RADIO' || cmdUpper === 'TURN_OFF' || cmdUpper === 'OFF') return 'STOP';
      if (cmdUpper === 'PAUSE_RADIO') return 'PAUSE';
      if (cmdUpper === 'WARMER' || cmdUpper === 'WARM' || cmdUpper === 'MAKE_IT_WARMER' || cmdUpper === 'ACTMPINC') return 'WARMER';
      if (cmdUpper === 'COLDER' || cmdUpper === 'COLD' || cmdUpper === 'COOLER' || cmdUpper === 'MAKE_IT_COLDER' || cmdUpper === 'ACTMPDEC') return 'COLDER';
      return cmdUpper as VoiceCommandId;
    };

    try {
      // 1. Forward to Backend REST API (POST /api/device/voice-command)
      const backendRes = await backendRadioService.sendDeviceVoiceCommand(rawCmd, uniqueId);

      if (backendRes && backendRes.success) {
        this.addLog('info', `✅ Backend executed command: ${backendRes.message}`);

        // 2. Map command to local UI/player action
        const mappedCmd = resolveCommandId(rawCmd);

        await voiceCommandService.executeCommandMessage({
          type: 'voice_command',
          command: mappedCmd,
          source: 'VC02',
          deviceId: devId,
          timestamp: Date.now(),
          rawCode: uniqueId,
        });

        // 3. Acknowledge back to ESP32 over USB Serial
        this.sendDeviceCommand('command_ack', {
          command: rawCmd,
          success: true,
          station_name: backendRes.radio_state?.station_name,
        });
      } else {
        this.addLog('error', `❌ Backend rejected command: ${backendRes?.error || 'Unknown error'}. Falling back to local execution.`);
        await voiceCommandService.executeCommandMessage({
          type: 'voice_command',
          command: resolveCommandId(rawCmd),
          source: 'VC02',
          deviceId: devId,
          timestamp: Date.now(),
          rawCode: uniqueId,
        });
      }
    } catch (err: any) {
      this.addLog('error', `Failed to deliver command to backend (${err.message}). Executing directly in browser player.`);
      await voiceCommandService.executeCommandMessage({
        type: 'voice_command',
        command: resolveCommandId(rawCmd),
        source: 'VC02',
        deviceId: devId,
        timestamp: Date.now(),
        rawCode: uniqueId,
      });
    }
  }

  /**
   * Send JSON command to ESP32 through USB Serial
   */
  public async sendDeviceCommand(command: string, payload: any = {}): Promise<boolean> {
    if (!this.port || !this.port.writable || this.status !== 'connected') {
      this.addLog('error', 'Cannot send USB command: Serial port is not connected.');
      return false;
    }

    try {
      const messageObj = {
        type: 'device_command',
        command,
        timestamp: Date.now(),
        ...payload,
      };

      const jsonString = JSON.stringify(messageObj) + '\n';
      this.addLog('tx', jsonString.trim());

      const textEncoder = new TextEncoder();
      const writer = this.port.writable.getWriter();
      await writer.write(textEncoder.encode(jsonString));
      writer.releaseLock();
      return true;
    } catch (err: any) {
      this.addLog('error', `Failed to write to USB serial: ${err.message}`);
      return false;
    }
  }

  public subscribe(listener: UsbStatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status, this.deviceInfo, this.logs);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn(this.status, this.deviceInfo, this.logs));
  }
}

export const usbSerialService = UsbSerialService.getInstance();
