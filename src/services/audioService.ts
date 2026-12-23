import { PlaybackStatus, Station, StreamError } from '../types/station';

type AudioEventListener = (state: AudioPlayerState) => void;

export interface AudioPlayerState {
  status: PlaybackStatus;
  currentStation: Station | null;
  volume: number; // 0 to 100
  isMuted: boolean;
  error: StreamError | null;
  analyser: AnalyserNode | null;
  isWebAudioConnected: boolean;
}

class AudioService {
  private static instance: AudioService;
  private audio: HTMLAudioElement;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private isWebAudioConnected: boolean = false;

  private currentStation: Station | null = null;
  private status: PlaybackStatus = 'idle';
  private volume: number = 75; // default 75%
  private previousVolume: number = 75;
  private isMuted: boolean = false;
  private error: StreamError | null = null;
  private retryCount: number = 0;
  private retryTimer: any = null;

  private listeners: Set<AudioEventListener> = new Set();

  private constructor() {
    this.audio = new Audio();
    this.audio.preload = 'none';

    // Load saved volume
    const savedVol = localStorage.getItem('voicewave_volume');
    if (savedVol !== null) {
      const parsed = parseInt(savedVol, 10);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 100) {
        this.volume = parsed;
      }
    }
    const savedMuted = localStorage.getItem('voicewave_muted');
    if (savedMuted === 'true') {
      this.isMuted = true;
      this.audio.muted = true;
    } else {
      this.audio.volume = this.volume / 100;
    }

    this.setupAudioListeners();
  }

  public static getInstance(): AudioService {
    if (!AudioService.instance) {
      AudioService.instance = new AudioService();
    }
    return AudioService.instance;
  }

  private setupAudioListeners(): void {
    this.audio.addEventListener('loadstart', () => {
      this.setStatus('loading');
    });

    this.audio.addEventListener('waiting', () => {
      this.setStatus('loading');
    });

    this.audio.addEventListener('playing', () => {
      this.setStatus('playing');
      this.retryCount = 0;
      this.error = null;
    });

    this.audio.addEventListener('pause', () => {
      // If paused not by error
      if (this.status !== 'error') {
        this.setStatus('paused');
      }
    });

    this.audio.addEventListener('error', (e) => {
      console.warn('Audio stream error event:', e);
      this.handleStreamError('Stream connection failed or interrupted');
    });

    this.audio.addEventListener('stalled', () => {
      if (this.status === 'playing') {
        console.warn('Audio stream stalled, waiting for buffer...');
      }
    });
  }

  private initWebAudio(): void {
    if (this.isWebAudioConnected) return;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      if (!this.audioCtx) {
        this.audioCtx = new AudioContextClass();
      }

      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }

      if (!this.analyser) {
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 128; // 64 frequency bins
        this.analyser.smoothingTimeConstant = 0.8;
      }

      // We intentionally do not connect createMediaElementSource(this.audio) to the destination,
      // because browser Web Audio security silences any cross-origin stream without explicit CORS headers.
      // Native HTMLAudioElement playback allows ALL legitimate internet radio streams to play freely.
      this.isWebAudioConnected = false;
    } catch (err) {
      console.info('AudioContext initialization note:', err);
      this.isWebAudioConnected = false;
    }
  }

  public async playStation(station: Station): Promise<void> {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }

    const isSameStation = this.currentStation?.id === station.id;

    if (isSameStation && this.status === 'playing') {
      return;
    }

    this.currentStation = station;
    this.error = null;
    this.setStatus('loading');

    // Make sure AudioContext resumes on user interaction
    this.initWebAudio();

    try {
      // Add cache buster to bypass stale icecast stream cache
      const streamSrc = station.streamUrl;
      this.audio.src = streamSrc;
      this.audio.load();

      const playPromise = this.audio.play();
      if (playPromise !== undefined) {
        await playPromise;
        this.setStatus('playing');
        this.retryCount = 0;
      }
    } catch (err: any) {
      console.error('Playback trigger error:', err);
      // Try backup stream if available
      if (station.backupStreamUrl && this.retryCount === 0) {
        console.log('Attempting backup stream URL:', station.backupStreamUrl);
        this.retryCount++;
        this.audio.src = station.backupStreamUrl;
        this.audio.load();
        try {
          await this.audio.play();
          this.setStatus('playing');
          return;
        } catch (backupErr: any) {
          this.handleStreamError(backupErr?.message || 'Failed to start audio playback');
        }
      } else {
        this.handleStreamError(err?.message || 'Autoplay blocked or stream unreachable');
      }
    }
  }

  public async togglePlay(): Promise<void> {
    if (!this.currentStation) return;

    if (this.status === 'playing') {
      this.pause();
    } else if (this.status === 'paused') {
      this.resume();
    } else {
      await this.playStation(this.currentStation);
    }
  }

  public pause(): void {
    if (this.audio) {
      this.audio.pause();
      this.setStatus('paused');
    }
  }

  public resume(): void {
    if (this.currentStation && this.status === 'paused' && this.audio.src) {
      this.initWebAudio();
      this.audio.play().then(() => {
        this.setStatus('playing');
      }).catch((_e) => {
        // If resuming cached connection failed, restart stream cleanly
        if (this.currentStation) {
          this.playStation(this.currentStation);
        }
      });
    } else if (this.currentStation) {
      this.playStation(this.currentStation);
    }
  }

  public stop(): void {
    this.audio.pause();
    this.audio.src = '';
    this.setStatus('idle');
  }

  public setVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    this.volume = clamped;
    localStorage.setItem('voicewave_volume', clamped.toString());

    if (this.isMuted) {
      this.isMuted = false;
      this.audio.muted = false;
      localStorage.setItem('voicewave_muted', 'false');
    }

    this.audio.volume = clamped / 100;
    this.notify();
  }

  public adjustVolume(delta: number): number {
    const nextVol = Math.max(0, Math.min(100, this.volume + delta));
    this.setVolume(nextVol);
    return nextVol;
  }

  public toggleMute(): boolean {
    if (this.isMuted) {
      this.unmute();
      return false;
    } else {
      this.mute();
      return true;
    }
  }

  public mute(): void {
    this.previousVolume = this.volume > 0 ? this.volume : 50;
    this.isMuted = true;
    this.audio.muted = true;
    localStorage.setItem('voicewave_muted', 'true');
    this.notify();
  }

  public unmute(): void {
    this.isMuted = false;
    this.audio.muted = false;
    localStorage.setItem('voicewave_muted', 'false');
    if (this.volume === 0) {
      this.setVolume(this.previousVolume || 50);
    } else {
      this.audio.volume = this.volume / 100;
      this.notify();
    }
  }

  private handleStreamError(message: string): void {
    // If backup stream URL exists and hasn't been tried yet, try backup immediately
    if (this.currentStation?.backupStreamUrl && this.retryCount === 0) {
      this.retryCount++;
      console.log('Stream error on primary. Trying backup stream:', this.currentStation.backupStreamUrl);
      this.audio.src = this.currentStation.backupStreamUrl;
      this.audio.load();
      this.audio.play().then(() => {
        this.setStatus('playing');
        this.error = null;
      }).catch((backupErr) => {
        console.warn('Backup stream also failed:', backupErr);
        this.error = {
          message: 'Stream connection failed. Retrying or choose another station.',
          timestamp: Date.now(),
          retryCount: this.retryCount,
        };
        this.setStatus('error');
      });
      return;
    }

    this.error = {
      message: message || 'Stream connection failed or interrupted',
      timestamp: Date.now(),
      retryCount: this.retryCount,
    };
    this.setStatus('error');

    // Auto-reconnect attempt after 3s (up to 2 times)
    if (this.retryCount < 2 && this.currentStation) {
      this.retryCount++;
      console.log(`Retrying stream connection (${this.retryCount}/2) in 3s...`);
      this.retryTimer = setTimeout(() => {
        if (this.currentStation) {
          this.playStation(this.currentStation);
        }
      }, 3000);
    }
  }

  public retryCurrentStream(): void {
    if (this.currentStation) {
      this.retryCount = 0;
      this.playStation(this.currentStation);
    }
  }

  private setStatus(newStatus: PlaybackStatus): void {
    this.status = newStatus;
    this.notify();
  }

  public getState(): AudioPlayerState {
    return {
      status: this.status,
      currentStation: this.currentStation,
      volume: this.volume,
      isMuted: this.isMuted,
      error: this.error,
      analyser: this.analyser,
      isWebAudioConnected: this.isWebAudioConnected,
    };
  }

  public subscribe(listener: AudioEventListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const state = this.getState();
    this.listeners.forEach((listener) => listener(state));
  }
}

export const audioService = AudioService.getInstance();
