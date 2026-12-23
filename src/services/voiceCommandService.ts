import { ID_TO_DEFINITION } from '../config/voiceCommands';
import { STORAGE_KEYS } from '../config/deviceConfig';
import { CommandLogItem, VoiceCommandId, VoiceCommandMessage } from '../types/voiceCommand';
import { audioService } from './audioService';
import { deviceConnectionService } from './deviceConnectionService';
import { stationService } from './stationService';

type CommandToastListener = (toast: { title: string; subtitle: string; icon?: string; type: 'voice' | 'info' | 'error' }) => void;
type HistoryListener = (history: CommandLogItem[]) => void;

class VoiceCommandService {
  private static instance: VoiceCommandService;
  private commandHistory: CommandLogItem[] = [];
  private lastExecutedTimestamp: number = 0;
  private lastExecutedCommand: string = '';
  private toastListeners: Set<CommandToastListener> = new Set();
  private historyListeners: Set<HistoryListener> = new Set();

  private constructor() {
    this.loadHistory();
    // Listen for incoming commands from ESP32 / VC-02
    deviceConnectionService.onCommand((msg) => {
      this.executeCommandMessage(msg);
    });
  }

  public static getInstance(): VoiceCommandService {
    if (!VoiceCommandService.instance) {
      VoiceCommandService.instance = new VoiceCommandService();
    }
    return VoiceCommandService.instance;
  }

  private loadHistory(): void {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.COMMAND_HISTORY);
      if (data) {
        this.commandHistory = JSON.parse(data).slice(0, 30);
      }
    } catch {
      this.commandHistory = [];
    }
  }

  private saveHistory(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.COMMAND_HISTORY, JSON.stringify(this.commandHistory));
    } catch {}
    this.notifyHistory();
  }

  public getHistory(): CommandLogItem[] {
    return this.commandHistory;
  }

  public clearHistory(): void {
    this.commandHistory = [];
    this.saveHistory();
  }

  public async executeCommandMessage(message: VoiceCommandMessage): Promise<boolean> {
    const now = Date.now();
    // Prevent debounce fluttering within 400ms for exact same command
    if (this.lastExecutedCommand === message.command && now - this.lastExecutedTimestamp < 400) {
      console.log('Debouncing duplicate voice command:', message.command);
      return false;
    }

    this.lastExecutedCommand = message.command;
    this.lastExecutedTimestamp = now;

    const def = ID_TO_DEFINITION[message.command];
    const label = def ? def.label : message.command;

    let success = true;
    let feedbackText = '';

    try {
      switch (message.command) {
        case 'PLAY':
        case 'RADIO_ON': {
          const audioState = audioService.getState();
          if (audioState.status === 'paused' && audioState.currentStation) {
            audioService.resume();
            feedbackText = `Radio playing: ${audioState.currentStation.name}`;
          } else if (audioState.currentStation) {
            await audioService.playStation(audioState.currentStation);
            feedbackText = `Radio playing: ${audioState.currentStation.name}`;
          } else {
            const first = stationService.getStations()[0];
            if (first) {
              await audioService.playStation(first);
              feedbackText = `Radio playing: ${first.name}`;
            } else {
              feedbackText = 'No radio stations available to play';
              success = false;
            }
          }
          break;
        }

        case 'PAUSE': {
          audioService.pause();
          feedbackText = 'Radio paused';
          break;
        }

        case 'RESUME': {
          audioService.resume();
          const curr = audioService.getState().currentStation;
          feedbackText = curr ? `Radio resumed: ${curr.name}` : 'Radio resumed';
          break;
        }

        case 'STOP':
        case 'RADIO_OFF': {
          audioService.stop();
          feedbackText = 'Radio stopped';
          break;
        }

        case 'NEXT_STATION':
        case 'CHANGE_CHANNEL': {
          const curr = audioService.getState().currentStation;
          const next = stationService.findNextStation(curr?.id);
          if (next) {
            await audioService.playStation(next);
            stationService.addRecentlyPlayed(next.id);
            feedbackText = `Next: ${next.name}`;
          }
          break;
        }

        case 'PREVIOUS_STATION': {
          const curr = audioService.getState().currentStation;
          const prev = stationService.findPreviousStation(curr?.id);
          if (prev) {
            await audioService.playStation(prev);
            stationService.addRecentlyPlayed(prev.id);
            feedbackText = `Previous: ${prev.name}`;
          }
          break;
        }

        case 'PLAY_TAMIL': {
          const station = stationService.findFirstStationByCategory('Tamil');
          if (station) {
            await audioService.playStation(station);
            stationService.addRecentlyPlayed(station.id);
            feedbackText = `Playing Tamil Radio: ${station.name}`;
          } else {
            feedbackText = 'Tamil station not found';
            success = false;
          }
          break;
        }

        case 'PLAY_HINDI': {
          const station = stationService.findFirstStationByCategory('Hindi');
          if (station) {
            await audioService.playStation(station);
            stationService.addRecentlyPlayed(station.id);
            feedbackText = `Playing Hindi Radio: ${station.name}`;
          } else {
            feedbackText = 'Hindi station not found';
            success = false;
          }
          break;
        }

        case 'PLAY_ENGLISH': {
          const station = stationService.findFirstStationByCategory('Electronic') || stationService.findFirstStationByCategory('News');
          if (station) {
            await audioService.playStation(station);
            stationService.addRecentlyPlayed(station.id);
            feedbackText = `Playing English Radio: ${station.name}`;
          }
          break;
        }

        case 'VOLUME_UP':
        case 'WARMER': {
          const newVol = audioService.adjustVolume(10);
          feedbackText = `Volume increased to ${newVol}%`;
          break;
        }

        case 'VOLUME_DOWN':
        case 'COLDER': {
          const newVol = audioService.adjustVolume(-10);
          feedbackText = `Volume lowered to ${newVol}%`;
          break;
        }

        case 'VOLUME_MAX': {
          audioService.setVolume(100);
          feedbackText = 'Volume at 100% maximum';
          break;
        }

        case 'VOLUME_MIN': {
          audioService.setVolume(0);
          feedbackText = 'Volume muted to 0%';
          break;
        }

        case 'MUTE': {
          audioService.mute();
          feedbackText = 'Audio muted';
          break;
        }

        case 'UNMUTE': {
          audioService.unmute();
          feedbackText = `Unmuted at ${audioService.getState().volume}%`;
          break;
        }

        case 'SET_VOLUME_50': {
          audioService.setVolume(50);
          feedbackText = 'Volume set to 50%';
          break;
        }

        case 'FAVORITE': {
          const curr = audioService.getState().currentStation;
          if (curr) {
            stationService.toggleFavorite(curr.id);
            feedbackText = `Added ${curr.name} to favorites`;
          }
          break;
        }

        case 'REMOVE_FAVORITE': {
          const curr = audioService.getState().currentStation;
          if (curr) {
            if (stationService.isFavorite(curr.id)) {
              stationService.toggleFavorite(curr.id);
              feedbackText = `Removed ${curr.name} from favorites`;
            }
          }
          break;
        }

        case 'PLAY_FAVORITES': {
          const favs = stationService.getFavorites();
          if (favs.length > 0) {
            await audioService.playStation(favs[0]);
            stationService.addRecentlyPlayed(favs[0].id);
            feedbackText = `Playing Favorite: ${favs[0].name}`;
          } else {
            feedbackText = 'No favorites saved yet';
          }
          break;
        }

        case 'CURRENT_STATION': {
          const curr = audioService.getState().currentStation;
          feedbackText = curr ? `Now Playing: ${curr.name} (${curr.category})` : 'No station playing';
          break;
        }

        case 'CURRENT_VOLUME': {
          const vol = audioService.getState().volume;
          const muted = audioService.getState().isMuted;
          feedbackText = muted ? 'Audio is currently muted' : `Volume is ${vol}%`;
          break;
        }

        case 'DEVICE_STATUS': {
          const devState = deviceConnectionService.getState();
          feedbackText = `ESP32 is ${devState.status}, VC-02 voice module is ${devState.vc02State}`;
          break;
        }

        default:
          feedbackText = `Command ${message.command} received`;
      }
    } catch (err: any) {
      success = false;
      feedbackText = `Failed: ${err.message || 'Error executing action'}`;
    }

    // Add to history
    const logItem: CommandLogItem = {
      id: `cmd-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      command: message.command,
      label,
      source: message.source,
      timestamp: Date.now(),
      rawCode: message.rawCode,
      success,
      message: feedbackText,
    };

    this.commandHistory.unshift(logItem);
    this.commandHistory = this.commandHistory.slice(0, 30);
    this.saveHistory();

    // Trigger visual toast
    this.notifyToast({
      title: `🎙️ ${label}`,
      subtitle: feedbackText,
      icon: success ? 'CheckCircle' : 'AlertCircle',
      type: success ? 'voice' : 'error',
    });

    // Optional TTS speech feedback
    this.speakFeedback(feedbackText);

    // Notify ESP32 of current station name so ESP32 OLED can update
    const current = audioService.getState().currentStation;
    if (current) {
      deviceConnectionService.send({
        type: 'current_station_update',
        stationName: current.name,
        category: current.category,
        isPlaying: audioService.getState().status === 'playing',
        volume: audioService.getState().volume,
      });
    }

    return success;
  }

  private speakFeedback(text: string): void {
    const config = deviceConnectionService.getState().config;
    if (!config.voiceFeedback) return;

    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel(); // cancel previous speech
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.05;
        utterance.pitch = 1.0;
        utterance.volume = 0.8;
        window.speechSynthesis.speak(utterance);
      }
    } catch (e) {
      console.warn('TTS speech feedback unavailable:', e);
    }
  }

  public onToast(listener: CommandToastListener): () => void {
    this.toastListeners.add(listener);
    return () => {
      this.toastListeners.delete(listener);
    };
  }

  public subscribeHistory(listener: HistoryListener): () => void {
    this.historyListeners.add(listener);
    listener(this.commandHistory);
    return () => {
      this.historyListeners.delete(listener);
    };
  }

  private notifyToast(toast: { title: string; subtitle: string; icon?: string; type: 'voice' | 'info' | 'error' }): void {
    this.toastListeners.forEach((fn) => fn(toast));
  }

  private notifyHistory(): void {
    this.historyListeners.forEach((fn) => fn(this.commandHistory));
  }
}

export const voiceCommandService = VoiceCommandService.getInstance();
