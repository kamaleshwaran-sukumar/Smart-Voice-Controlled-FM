import React from 'react';
import { Station } from '../types/station';
import { StationCard } from './StationCard';
import { Radio } from 'lucide-react';

interface StationGridProps {
  title: string;
  subtitle?: string;
  stations: Station[];
  currentStationId?: string;
  isPlaying: boolean;
  isLoading: boolean;
  onPlayStation: (station: Station) => void;
  onToggleFavorite: (stationId: string) => void;
  actionButton?: React.ReactNode;
}

export const StationGrid: React.FC<StationGridProps> = ({
  title,
  subtitle,
  stations,
  currentStationId,
  isPlaying,
  isLoading,
  onPlayStation,
  onToggleFavorite,
  actionButton,
}) => {
  return (
    <section className="flex flex-col gap-4 mb-8">
      {/* Header */}
      <div className="flex items-end justify-between px-1">
        <div>
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs md:text-sm text-slate-400 mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {actionButton && <div>{actionButton}</div>}
      </div>

      {/* Grid */}
      {stations.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
          {stations.map((st) => (
            <StationCard
              key={st.id}
              station={st}
              isCurrent={currentStationId === st.id}
              isPlaying={isPlaying}
              isLoading={isLoading}
              isFavorite={!!st.isFavorite}
              onPlay={onPlayStation}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-12 rounded-2xl glass-panel-subtle text-center">
          <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-3 text-slate-500">
            <Radio className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-semibold text-slate-300">No stations found</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Try adjusting your search criteria or switch categories.
          </p>
        </div>
      )}
    </section>
  );
};
