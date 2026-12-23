export type RadioCategory =
  | 'Tamil'
  | 'Hindi'
  | 'English'
  | 'Indian'
  | 'International'
  | 'Classical'
  | 'News'
  | 'Electronic'
  | 'Pop'
  | 'Rock'
  | 'Jazz'
  | 'Devotional';

export interface Station {
  id: string;
  name: string;
  category: RadioCategory;
  language: string;
  country: string;
  artwork: string;
  streamUrl: string;
  backupStreamUrl?: string;
  website?: string;
  description: string;
  bitrate?: string;
  codec?: string;
  isFeatured?: boolean;
  isFavorite?: boolean;
  isCustom?: boolean;
}

export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export interface StreamError {
  message: string;
  code?: number;
  timestamp: number;
  retryCount: number;
}
