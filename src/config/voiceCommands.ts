import { VoiceCommandDefinition, VoiceCommandId } from '../types/voiceCommand';

export const VOICE_COMMAND_DEFINITIONS: VoiceCommandDefinition[] = [
  // PLAYBACK
  {
    id: 'PLAY',
    label: 'Play Radio',
    spokenPhrases: ['play', 'play radio', 'start radio', 'resume radio', 'radio play'],
    description: 'Start or resume playback of the radio station.',
    defaultUartHex: '0x04',
    category: 'playback',
  },
  {
    id: 'PAUSE',
    label: 'Pause Radio',
    spokenPhrases: ['pause radio', 'pause music', 'pause stream', 'pause'],
    description: 'Pause the live radio stream.',
    defaultUartHex: '0x03',
    category: 'playback',
  },
  {
    id: 'STOP',
    label: 'Stop Radio',
    spokenPhrases: ['stop', 'stop radio', 'turn off radio', 'halt radio'],
    description: 'Halt stream playback and reset audio player.',
    defaultUartHex: '0x02',
    category: 'playback',
  },
  {
    id: 'RESUME',
    label: 'Resume Radio',
    spokenPhrases: ['resume radio', 'continue radio', 'unpause', 'resume'],
    description: 'Resume paused radio stream.',
    defaultUartHex: '0x04',
    category: 'playback',
  },
  {
    id: 'RADIO_ON',
    label: 'Radio On',
    spokenPhrases: ['radio on', 'turn on radio', 'start radio'],
    description: 'Start playback of the currently selected radio station.',
    defaultUartHex: '0x01',
    category: 'playback',
  },
  {
    id: 'RADIO_OFF',
    label: 'Radio Off',
    spokenPhrases: ['radio off', 'turn off radio'],
    description: 'Stop radio stream playback.',
    defaultUartHex: '0x02',
    category: 'playback',
  },

  // STATION NAVIGATION
  {
    id: 'NEXT_STATION',
    label: 'Next Station',
    spokenPhrases: ['next station', 'next channel', 'next radio', 'next track'],
    description: 'Switch to the next station in the playlist.',
    defaultUartHex: '0x05',
    category: 'navigation',
  },
  {
    id: 'PREVIOUS_STATION',
    label: 'Previous Station',
    spokenPhrases: ['previous station', 'prev station', 'last station', 'back'],
    description: 'Switch to the previous radio station.',
    defaultUartHex: '0x06',
    category: 'navigation',
  },
  {
    id: 'CHANGE_CHANNEL',
    label: 'Change Channel',
    spokenPhrases: ['change channel', 'switch station', 'change station'],
    description: 'Cycle to the next available station.',
    defaultUartHex: '0x07',
    category: 'navigation',
  },
  {
    id: 'PLAY_TAMIL',
    label: 'Play Tamil Radio',
    spokenPhrases: ['play tamil radio', 'tamil radio', 'tamil songs', 'play tamil'],
    description: 'Tune into a premier Tamil radio station.',
    defaultUartHex: '0x08',
    category: 'navigation',
  },
  {
    id: 'PLAY_HINDI',
    label: 'Play Hindi Radio',
    spokenPhrases: ['play hindi radio', 'hindi radio', 'bollywood radio', 'play hindi'],
    description: 'Tune into a premier Hindi / Bollywood radio station.',
    defaultUartHex: '0x09',
    category: 'navigation',
  },
  {
    id: 'PLAY_ENGLISH',
    label: 'Play English Radio',
    spokenPhrases: ['play english radio', 'english radio', 'international radio'],
    description: 'Tune into an English / International station.',
    defaultUartHex: '0x0A',
    category: 'navigation',
  },

  // VOLUME CONTROL
  {
    id: 'VOLUME_UP',
    label: 'Volume Up',
    spokenPhrases: ['volume up', 'increase volume', 'louder', 'sound up', 'warmer', 'make it warmer', 'warm'],
    description: 'Increase audio playback volume by 10%.',
    defaultUartHex: '0x0B',
    category: 'volume',
  },
  {
    id: 'VOLUME_DOWN',
    label: 'Volume Down',
    spokenPhrases: ['volume down', 'decrease volume', 'lower', 'softer', 'colder', 'cooler', 'make it colder', 'cold'],
    description: 'Decrease audio playback volume by 10%.',
    defaultUartHex: '0x0C',
    category: 'volume',
  },
  {
    id: 'WARMER',
    label: 'Warmer (Volume Up)',
    spokenPhrases: ['warmer', 'make it warmer', 'warm', 'temperature up'],
    description: 'VC-02 factory command to increase audio playback volume by 10%.',
    defaultUartHex: '0x20',
    category: 'volume',
  },
  {
    id: 'COLDER',
    label: 'Colder (Volume Down)',
    spokenPhrases: ['colder', 'cooler', 'make it colder', 'cold', 'temperature down'],
    description: 'VC-02 factory command to decrease audio playback volume by 10%.',
    defaultUartHex: '0x21',
    category: 'volume',
  },
  {
    id: 'VOLUME_MAX',
    label: 'Volume Maximum',
    spokenPhrases: ['volume maximum', 'max volume', 'full volume', 'loudest'],
    description: 'Set playback volume to 100%.',
    defaultUartHex: '0x0D',
    category: 'volume',
  },
  {
    id: 'VOLUME_MIN',
    label: 'Volume Minimum',
    spokenPhrases: ['volume minimum', 'min volume', 'lowest volume'],
    description: 'Set playback volume to minimum (0%).',
    defaultUartHex: '0x0E',
    category: 'volume',
  },
  {
    id: 'MUTE',
    label: 'Mute',
    spokenPhrases: ['mute', 'silence', 'mute audio', 'quiet'],
    description: 'Mute audio playback without stopping the stream.',
    defaultUartHex: '0x0F',
    category: 'volume',
  },
  {
    id: 'UNMUTE',
    label: 'Unmute',
    spokenPhrases: ['unmute', 'restore audio', 'sound on'],
    description: 'Restore audio volume to previous level.',
    defaultUartHex: '0x10',
    category: 'volume',
  },
  {
    id: 'SET_VOLUME_50',
    label: 'Set Volume 50',
    spokenPhrases: ['set volume 50', 'volume fifty', 'half volume', 'medium volume'],
    description: 'Set playback volume directly to 50%.',
    defaultUartHex: '0x11',
    category: 'volume',
  },

  // FAVORITES
  {
    id: 'FAVORITE',
    label: 'Add Favorite',
    spokenPhrases: ['add favorite', 'favorite this', 'like station', 'bookmark'],
    description: 'Add the current station to your favorites list.',
    defaultUartHex: '0x12',
    category: 'favorites',
  },
  {
    id: 'REMOVE_FAVORITE',
    label: 'Remove Favorite',
    spokenPhrases: ['remove favorite', 'unlike', 'unfavorite'],
    description: 'Remove current station from favorites.',
    defaultUartHex: '0x13',
    category: 'favorites',
  },
  {
    id: 'PLAY_FAVORITES',
    label: 'Play Favorites',
    spokenPhrases: ['play favorites', 'my favorites', 'play starred'],
    description: 'Start streaming your saved favorite stations.',
    defaultUartHex: '0x14',
    category: 'favorites',
  },

  // STATUS INQUIRIES
  {
    id: 'CURRENT_STATION',
    label: 'Current Station',
    spokenPhrases: ['current station', 'what station', 'which radio', 'what is playing'],
    description: 'Announce and display current playing station name and info.',
    defaultUartHex: '0x15',
    category: 'status',
  },
  {
    id: 'CURRENT_VOLUME',
    label: 'Current Volume',
    spokenPhrases: ['current volume', 'what volume', 'check volume'],
    description: 'Announce and display current playback volume level.',
    defaultUartHex: '0x16',
    category: 'status',
  },
  {
    id: 'DEVICE_STATUS',
    label: 'Device Status',
    spokenPhrases: ['device status', 'check device', 'esp status', 'hardware status'],
    description: 'Report ESP32 connectivity and VC-02 voice module health.',
    defaultUartHex: '0x17',
    category: 'status',
  },
];

// Fast lookup maps
export const HEX_TO_COMMAND: Record<string, VoiceCommandId> = {};
export const ID_TO_DEFINITION: Record<VoiceCommandId, VoiceCommandDefinition> = {} as any;

VOICE_COMMAND_DEFINITIONS.forEach(def => {
  HEX_TO_COMMAND[def.defaultUartHex.toLowerCase()] = def.id;
  ID_TO_DEFINITION[def.id] = def;
});
