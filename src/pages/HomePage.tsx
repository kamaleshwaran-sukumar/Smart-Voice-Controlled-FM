import React from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  Radio,
  Sparkles,
  Mic,
  Volume2,
  Compass,
  ArrowRight,
  TrendingUp,
  Disc,
} from 'lucide-react';
import { Station } from '../types/station';
import { StationGrid } from '../components/StationGrid';
import { AudioVisualizer } from '../components/AudioVisualizer';
import { ALL_CATEGORIES } from '../config/stations';
import { NavPage } from '../components/Sidebar';

interface HomePageProps {
  currentStation: Station | null;
  isPlaying: boolean;
  isLoading: boolean;
  featuredStations: Station[];
  recentStations: Station[];
  allStations: Station[];
  onPlayStation: (station: Station) => void;
  onToggleFavorite: (stationId: string) => void;
  onNavigate: (page: NavPage) => void;
  onSelectCategory: (cat: string) => void;
  selectedCategory: string;
}

export const HomePage: React.FC<HomePageProps> = ({
  currentStation,
  isPlaying,
  isLoading,
  featuredStations,
  recentStations,
  allStations,
  onPlayStation,
  onToggleFavorite,
  onNavigate,
  onSelectCategory,
  selectedCategory,
}) => {
  // Hero station: first featured or currently playing
  const heroStation = featuredStations[0] || allStations[0];
  const isHeroPlaying = currentStation?.id === heroStation?.id && isPlaying;

  const filteredStations =
    selectedCategory === 'All'
      ? allStations
      : allStations.filter((s) => s.category.toLowerCase() === selectedCategory.toLowerCase());

  return (
    <div className="flex flex-col gap-8 pb-32">
      {/* Hero Featured Station (Apple Music Style Header Banner) */}
      {heroStation && (
        <div className="relative w-full rounded-3xl overflow-hidden glass-card border border-white/10 shadow-2xl min-h-[320px] md:min-h-[380px] flex items-end p-6 md:p-10">
          {/* Background Artwork with deep gradient mask */}
          <div className="absolute inset-0 z-0">
            <img
              src={heroStation.artwork}
              alt={heroStation.name}
              className="w-full h-full object-cover filter brightness-[0.4] scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a10] via-[#0a0a10]/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a10] via-[#0a0a10]/50 to-transparent" />
          </div>

          {/* Hero Content */}
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-end justify-between w-full gap-6">
            <div className="max-w-xl">
              <div className="flex items-center gap-2 mb-3">
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-brand-500/80 text-white shadow-md shadow-brand-500/30">
                  <Sparkles className="w-3.5 h-3.5" />
                  Featured Broadcast
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-mono uppercase bg-black/50 backdrop-blur-md text-slate-300 border border-white/10">
                  {heroStation.category}
                </span>
              </div>

              <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white mb-2 leading-tight">
                {heroStation.name}
              </h1>

              <p className="text-sm md:text-base text-slate-300 mb-4 line-clamp-2 leading-relaxed">
                {heroStation.description}
              </p>

              {/* Action buttons & Voice hint */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onPlayStation(heroStation)}
                  className="flex items-center gap-2 px-6 py-3 rounded-full bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-semibold text-sm transition-all shadow-lg shadow-brand-500/40"
                >
                  {isHeroPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" /> Pause Live Radio
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current ml-0.5" /> Tune In Live
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-xs font-mono text-slate-200">
                  <Mic className="w-3.5 h-3.5 text-brand-400" />
                  <span>VC-02: &ldquo;Play {heroStation.category} Radio&rdquo;</span>
                </div>
              </div>
            </div>

            {/* Visualizer card in Hero */}
            <div className="hidden lg:flex flex-col items-center gap-2 p-4 rounded-2xl bg-black/40 backdrop-blur-xl border border-white/10 min-w-[200px]">
              <span className="text-[10px] font-mono uppercase text-slate-400">Stream Equalizer</span>
              <div className="w-40">
                <AudioVisualizer isPlaying={isHeroPlaying} compact={true} />
              </div>
              <span className="text-[10px] font-mono text-emerald-400">
                {heroStation.bitrate} • {heroStation.codec}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Category Pills Scroller */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {ALL_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-medium transition-all ${
                isSelected
                  ? 'bg-brand-500 text-white shadow-md shadow-brand-500/30'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Recently Played Section (if user played anything) */}
      {recentStations.length > 0 && selectedCategory === 'All' && (
        <StationGrid
          title="Recently Played"
          subtitle="Quickly jump back to your favorite streams"
          stations={recentStations.slice(0, 5)}
          currentStationId={currentStation?.id}
          isPlaying={isPlaying}
          isLoading={isLoading}
          onPlayStation={onPlayStation}
          onToggleFavorite={onToggleFavorite}
          actionButton={
            <button
              type="button"
              onClick={() => onNavigate('recent')}
              className="text-xs font-semibold text-brand-400 hover:text-brand-300 flex items-center gap-1"
            >
              View History <ArrowRight className="w-3 h-3" />
            </button>
          }
        />
      )}

      {/* Curated Stations Grid */}
      <StationGrid
        title={selectedCategory === 'All' ? 'Popular Online FM Radio' : `${selectedCategory} Radio Stations`}
        subtitle={`Live broadcasts available in high-definition audio`}
        stations={filteredStations}
        currentStationId={currentStation?.id}
        isPlaying={isPlaying}
        isLoading={isLoading}
        onPlayStation={onPlayStation}
        onToggleFavorite={onToggleFavorite}
      />
    </div>
  );
};
