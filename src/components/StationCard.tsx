import React from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Heart, Radio, Loader2 } from 'lucide-react';
import { Station } from '../types/station';
import { AudioVisualizer } from './AudioVisualizer';

interface StationCardProps {
  station: Station;
  isCurrent: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  isFavorite: boolean;
  onPlay: (station: Station) => void;
  onToggleFavorite: (stationId: string) => void;
}

export const StationCard: React.FC<StationCardProps> = ({
  station,
  isCurrent,
  isPlaying,
  isLoading,
  isFavorite,
  onPlay,
  onToggleFavorite,
}) => {
  const isThisPlaying = isCurrent && isPlaying;
  const isThisLoading = isCurrent && isLoading;

  return (
    <motion.div
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={`group relative flex flex-col p-3 rounded-2xl glass-card transition-all duration-300 ${
        isCurrent
          ? 'ring-1 ring-brand-500/60 shadow-lg shadow-brand-500/10'
          : 'hover:border-white/20'
      }`}
    >
      {/* Artwork container */}
      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-surface-card mb-3 shadow-md">
        <img
          src={station.artwork}
          alt={station.name}
          loading="lazy"
          className="w-full h-full object-cover transform transition-transform duration-500 group-hover:scale-105"
        />

        {/* Ambient top & bottom gradients */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 opacity-70 group-hover:opacity-60 transition-opacity" />

        {/* Top badges: Category & Favorite */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between z-10">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium tracking-wide uppercase bg-black/60 backdrop-blur-md text-white/90 border border-white/10">
            {station.category}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(station.id);
            }}
            title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            className={`p-1.5 rounded-full backdrop-blur-md transition-all ${
              isFavorite
                ? 'bg-brand-500 text-white shadow-md shadow-brand-500/40'
                : 'bg-black/50 text-white/70 hover:text-white hover:bg-black/70'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Center / Hover Play button */}
        <div className="absolute inset-0 flex items-center justify-center">
          <button
            type="button"
            onClick={() => onPlay(station)}
            aria-label={isThisPlaying ? `Pause ${station.name}` : `Play ${station.name}`}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl ${
              isThisPlaying || isThisLoading
                ? 'bg-brand-500 text-white scale-100 shadow-brand-500/50'
                : 'bg-brand-500/95 text-white opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 hover:bg-brand-500'
            }`}
          >
            {isThisLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isThisPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>
        </div>

        {/* Bottom live indicator or visualizer preview when active */}
        {isThisPlaying && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/10">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-[10px] font-semibold tracking-wider text-emerald-400 uppercase">
                ON AIR
              </span>
            </div>
            <AudioVisualizer isPlaying={true} variant="minimal" />
          </div>
        )}
      </div>

      {/* Station text & info */}
      <div className="flex flex-col flex-1 justify-between">
        <div>
          <h3
            className={`font-semibold text-sm line-clamp-1 group-hover:text-brand-400 transition-colors ${
              isCurrent ? 'text-brand-400' : 'text-white'
            }`}
          >
            {station.name}
          </h3>
          <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
            {station.language} • {station.country}
          </p>
        </div>

        <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5 text-[10px] font-mono text-slate-400">
          <span className="flex items-center gap-1">
            <Radio className="w-3 h-3 text-brand-500" />
            {station.bitrate || '128 kbps'}
          </span>
          <span className="truncate max-w-[100px] text-right">
            {station.description}
          </span>
        </div>
      </div>
    </motion.div>
  );
};
