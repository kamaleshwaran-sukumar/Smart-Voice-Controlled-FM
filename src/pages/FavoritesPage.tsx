import React from 'react';
import { Heart, Play, Radio, Sparkles } from 'lucide-react';
import { Station } from '../types/station';
import { StationGrid } from '../components/StationGrid';

interface FavoritesPageProps {
  favorites: Station[];
  currentStation: Station | null;
  isPlaying: boolean;
  isLoading: boolean;
  onPlayStation: (station: Station) => void;
  onToggleFavorite: (stationId: string) => void;
}

export const FavoritesPage: React.FC<FavoritesPageProps> = ({
  favorites,
  currentStation,
  isPlaying,
  isLoading,
  onPlayStation,
  onToggleFavorite,
}) => {
  return (
    <div className="flex flex-col gap-6 pb-32">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl glass-card border border-white/10">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-500/20 text-brand-500 border border-brand-500/30 flex items-center justify-center shadow-lg shadow-brand-500/20">
            <Heart className="w-7 h-7 fill-current" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">My Favorite Stations</h1>
            <p className="text-xs md:text-sm text-slate-400 mt-0.5">
              {favorites.length} saved station{favorites.length === 1 ? '' : 's'} ready for instant playback
            </p>
          </div>
        </div>

        {favorites.length > 0 && (
          <button
            type="button"
            onClick={() => onPlayStation(favorites[0])}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-brand-500 hover:bg-brand-600 active:scale-95 text-white text-sm font-semibold shadow-lg shadow-brand-500/40 transition-all self-start sm:self-auto"
          >
            <Play className="w-4 h-4 fill-current ml-0.5" />
            Play Favorites
          </button>
        )}
      </div>

      {/* Grid */}
      <StationGrid
        title="Starred Streams"
        subtitle="Manage your personal radio library"
        stations={favorites}
        currentStationId={currentStation?.id}
        isPlaying={isPlaying}
        isLoading={isLoading}
        onPlayStation={onPlayStation}
        onToggleFavorite={onToggleFavorite}
      />
    </div>
  );
};
