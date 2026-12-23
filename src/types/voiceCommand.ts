export type VoiceCommandId =
  | 'PLAY'
  | 'STOP'
  | 'RADIO_ON'
  | 'RADIO_OFF'
  | 'PAUSE'
  | 'RESUME'
  | 'NEXT_STATION'
  | 'PREVIOUS_STATION'
  | 'CHANGE_CHANNEL'
  | 'PLAY_TAMIL'
  | 'PLAY_HINDI'
  | 'PLAY_ENGLISH'
  | 'PLAY_STATION'
  | 'VOLUME_UP'
  | 'VOLUME_DOWN'
  | 'WARMER'
  | 'COLDER'
  | 'VOLUME_MAX'
  | 'VOLUME_MIN'
  | 'MUTE'
  | 'UNMUTE'
  | 'SET_VOLUME_50'
  | 'FAVORITE'
  | 'REMOVE_FAVORITE'
  | 'PLAY_FAVORITES'
  | 'CURRENT_STATION'
  | 'CURRENT_VOLUME'
  | 'DEVICE_STATUS';

export interface VoiceCommandMessage {
  type: 'voice_command' | 'status_request' | 'device_telemetry';
  command: VoiceCommandId;
  source: 'VC02' | 'ESP32' | 'DEMO' | 'WEB_SPEECH';
  deviceId: string;
  timestamp: number;
  rawCode?: string | number;
  payload?: any;
}

export interface VoiceCommandDefinition {
  id: VoiceCommandId;
  label: string;
  spokenPhrases: string[];
  description: string;
  defaultUartHex: string; // e.g. "0x01" for VC-02 mapping
  category: 'playback' | 'navigation' | 'volume' | 'favorites' | 'status';
}

export interface CommandLogItem {
  id: string;
  command: VoiceCommandId;
  label: string;
  source: 'VC02' | 'ESP32' | 'DEMO' | 'WEB_SPEECH';
  timestamp: number;
  rawCode?: string | number;
  success: boolean;
  message: string;
}
