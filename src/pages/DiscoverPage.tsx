import React, { useState, useMemo } from 'react';
import { Search, X, Filter, Compass, Radio } from 'lucide-react';
import { Station } from '../types/station';
import { StationGrid } from '../components/StationGrid';
import { ALL_CATEGORIES } from '../config/stations';

interface DiscoverPageProps {
  allStations: Station[];
  currentStation: Station | null;
  isPlaying: boolean;
  isLoading: boolean;
  onPlayStation: (station: Station) => void;
  onToggleFavorite: (stationId: string) => void;
}

export const DiscoverPage: React.FC<DiscoverPageProps> = ({
  allStations,
  currentStation,
  isPlaying,
  isLoading,
  onPlayStation,
  onToggleFavorite,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('All');

  // Extract unique languages
  const availableLanguages = useMemo(() => {
    const set = new Set<string>();
    allStations.forEach((s) => set.add(s.language));
    return ['All', ...Array.from(set)];
  }, [allStations]);

  const filteredStations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allStations.filter((st) => {
      const matchCat =
        selectedCategory === 'All' ||
        st.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchLang =
        selectedLanguage === 'All' ||
        st.language.toLowerCase() === selectedLanguage.toLowerCase();
      if (!matchCat || !matchLang) return false;

      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.language.toLowerCase().includes(q) ||
        st.country.toLowerCase().includes(q) ||
        st.description.toLowerCase().includes(q)
      );
    });
  }, [allStations, searchQuery, selectedCategory, selectedLanguage]);

  return (
    <div className="flex flex-col gap-6 pb-32">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
          <Compass className="w-8 h-8 text-brand-500" />
          Discover Radio
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Explore hundreds of live internet radio streams from Tamil, Hindi, English, and worldwide genres.
        </p>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col md:flex-row gap-3">
        {/* Search input */}
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by station name, artist, language, country..."
            className="w-full pl-11 pr-10 py-3 rounded-2xl bg-white/5 border border-white/10 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-brand-500 focus:bg-white/10 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-2">
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-brand-500"
          >
            {availableLanguages.map((lang) => (
              <option key={lang} value={lang} className="bg-slate-900 text-white">
                Language: {lang}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {ALL_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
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

      {/* Results stats */}
      <div className="text-xs font-mono text-slate-400 px-1">
        Found {filteredStations.length} station{filteredStations.length === 1 ? '' : 's'}
      </div>

      {/* Grid */}
      <StationGrid
        title={searchQuery ? `Search Results for "${searchQuery}"` : `${selectedCategory} Stations`}
        subtitle="Click any card to begin live streaming"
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
