export type Esp32ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export type Vc02RecognitionState =
  | 'standby'
  | 'listening'
  | 'recognizing'
  | 'command_executed'
  | 'offline';

export interface DeviceTelemetry {
  uptimeSeconds?: number;
  freeHeapBytes?: number;
  wifiRssi?: number;
  ipAddress?: string;
  firmwareVersion?: string;
  baudRate?: number;
  uartRxCount?: number;
  lastPingMs?: number;
}

export interface DeviceConfig {
  wsUrl: string; // e.g. "ws://192.168.1.100:81"
  httpUrl: string; // e.g. "http://192.168.1.100"
  reconnectIntervalMs: number;
  timeoutMs: number;
  autoConnect: boolean;
  demoMode: boolean;
  voiceFeedback: boolean; // Text-to-Speech confirmation
}
