import { DeviceConfig } from '../types/device';

export const DEFAULT_DEVICE_CONFIG: DeviceConfig = {
  wsUrl: 'ws://192.168.1.100:81',
  httpUrl: 'http://192.168.1.100',
  reconnectIntervalMs: 4000,
  timeoutMs: 3000,
  autoConnect: false,
  demoMode: false,
  voiceFeedback: true, // Browser speech synthesis response
};

export const STORAGE_KEYS = {
  FAVORITES: 'voicewave_favorites',
  RECENTLY_PLAYED: 'voicewave_recent',
  LAST_STATION: 'voicewave_last_station',
  VOLUME: 'voicewave_volume',
  MUTED: 'voicewave_muted',
  DEVICE_CONFIG: 'voicewave_device_config',
  COMMAND_HISTORY: 'voicewave_command_history',
  CUSTOM_STATIONS: 'voicewave_custom_stations',
  SETTINGS: 'voicewave_user_settings',
} as const;
