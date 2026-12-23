import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Heart,
  Radio,
  Loader2,
  AlertCircle,
  RotateCcw,
  Maximize2,
  Minimize2,
  Wifi,
  Sparkles,
} from 'lucide-react';
import { useRadioPlayer } from '../hooks/useRadioPlayer';
import { useStationFavorites } from '../hooks/useStationFavorites';
import { VolumeSlider } from './VolumeSlider';
import { AudioVisualizer } from './AudioVisualizer';

interface RadioPlayerProps {
  onOpenDevicePanel?: () => void;
}

export const RadioPlayer: React.FC<RadioPlayerProps> = ({ onOpenDevicePanel }) => {
  const {
    currentStation,
    status,
    volume,
    isMuted,
    error,
    togglePlay,
    playNext,
    playPrevious,
    setVolume,
    toggleMute,
    retryStream,
  } = useRadioPlayer();

  const { isFavorite, toggleFavorite } = useStationFavorites();
  const [isExpanded, setIsExpanded] = useState(false);

  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';
  const isError = status === 'error';
  const currentFav = currentStation ? isFavorite(currentStation.id) : false;

  return (
    <>
      {/* Fullscreen Expanded Visualizer Overlay (Apple Music Now Playing view) */}
      <AnimatePresence>
        {isExpanded && currentStation && (
          <motion.div
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed inset-0 z-50 bg-[#0a0a10]/95 backdrop-blur-3xl flex flex-col justify-between p-6 md:p-12"
          >
            {/* Top bar */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-500 animate-ping" />
                Live Broadcast
              </div>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <Minimize2 className="w-5 h-5" />
              </button>
            </div>

            {/* Middle artwork & big visualizer */}
            <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 my-auto">
              <div className="relative w-64 h-64 md:w-96 md:h-96 rounded-3xl overflow-hidden shadow-2xl shadow-brand-500/20 border border-white/10 group">
                <img
                  src={currentStation.artwork}
                  alt={currentStation.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="absolute bottom-6 left-6 right-6">
                  <span className="px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider bg-brand-500/80 text-white">
                    {currentStation.category}
                  </span>
                  <h2 className="text-2xl md:text-3xl font-bold text-white mt-2 line-clamp-1">
                    {currentStation.name}
                  </h2>
                  <p className="text-sm text-slate-300 mt-0.5">
                    {currentStation.language} • {currentStation.country}
                  </p>
                </div>
              </div>

              {/* Big Frequency Visualizer */}
              <div className="w-full max-w-md flex flex-col items-center gap-6">
                <div className="w-full p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl">
                  <AudioVisualizer isPlaying={isPlaying} />
                </div>
                <p className="text-xs text-slate-400 text-center font-mono leading-relaxed">
                  {currentStation.description}
                </p>
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="flex flex-col items-center gap-4 max-w-xl mx-auto w-full">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={playPrevious}
                  className="p-3 text-slate-400 hover:text-white transition-colors"
                >
                  <SkipBack className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  className="w-16 h-16 rounded-full bg-brand-500 text-white flex items-center justify-center shadow-lg shadow-brand-500/40 hover:scale-105 active:scale-95 transition-transform"
                >
                  {isLoading ? (
                    <Loader2 className="w-8 h-8 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-8 h-8 fill-current" />
                  ) : (
                    <Play className="w-8 h-8 fill-current ml-1" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={playNext}
                  className="p-3 text-slate-400 hover:text-white transition-colors"
                >
                  <SkipForward className="w-6 h-6" />
                </button>
              </div>

              <VolumeSlider
                volume={volume}
                isMuted={isMuted}
                onVolumeChange={setVolume}
                onToggleMute={toggleMute}
                className="w-64"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Bottom Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-40 h-20 md:h-22 bg-[#0d0d15]/85 backdrop-blur-2xl border-t border-white/10 px-4 md:px-8 flex items-center justify-between shadow-player">
        {/* Left: Station info & Artwork */}
        <div className="flex items-center gap-3.5 min-w-0 w-1/4">
          {currentStation ? (
            <>
              <div className="relative group w-12 h-12 md:w-14 md:h-14 rounded-xl overflow-hidden shadow-md flex-shrink-0 bg-surface-card border border-white/10">
                <img
                  src={currentStation.artwork}
                  alt={currentStation.name}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setIsExpanded(true)}
                  title="Expand visualizer"
                  className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-white truncate max-w-[160px] md:max-w-[220px]">
                    {currentStation.name}
                  </h4>
                  {isPlaying && (
                    <span className="flex-shrink-0 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                </div>
                <p className="text-xs text-slate-400 truncate">
                  {currentStation.category} • {currentStation.language}
                </p>
              </div>

              <button
                type="button"
                onClick={() => toggleFavorite(currentStation.id)}
                title={currentFav ? 'Remove from favorites' : 'Add to favorites'}
                className={`hidden sm:flex p-1.5 rounded-full transition-colors ${
                  currentFav ? 'text-brand-500' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${currentFav ? 'fill-current' : ''}`} />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3 text-slate-400 text-xs">
              <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center text-slate-400">
                <Radio className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium text-slate-300">No Station Selected</p>
                <p className="text-[11px] text-slate-400">Select a station or say &ldquo;Radio On&rdquo;</p>
              </div>
            </div>
          )}
        </div>

        {/* Center: Playback Controls */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-3 md:gap-5">
            <button
              type="button"
              onClick={playPrevious}
              disabled={!currentStation}
              title="Previous station"
              aria-label="Previous station"
              className="p-2 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-95"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              disabled={!currentStation && isLoading}
              title={isPlaying ? 'Pause' : 'Play'}
              aria-label={isPlaying ? 'Pause radio' : 'Play radio'}
              className="relative w-11 h-11 md:w-12 md:h-12 rounded-full bg-brand-500 text-white flex items-center justify-center shadow-lg shadow-brand-500/30 hover:scale-105 active:scale-95 transition-transform"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={playNext}
              disabled={!currentStation}
              title="Next station"
              aria-label="Next station"
              className="p-2 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-95"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          {/* Mini Status / Error prompt */}
          {isError ? (
            <div className="flex items-center gap-1.5 text-[11px] text-rose-400 font-mono">
              <AlertCircle className="w-3 h-3" />
              <span>Stream error</span>
              <button
                type="button"
                onClick={retryStream}
                className="underline hover:text-rose-300 flex items-center gap-0.5 ml-1"
              >
                <RotateCcw className="w-2.5 h-2.5" /> Retry
              </button>
            </div>
          ) : isPlaying ? (
            <div className="hidden sm:flex items-center gap-2">
              <AudioVisualizer isPlaying={isPlaying} compact={true} />
            </div>
          ) : (
            <span className="text-[11px] font-mono text-slate-400">
              {isLoading ? 'Connecting to live stream...' : 'Ready'}
            </span>
          )}
        </div>

        {/* Right: Volume & Auxiliary controls */}
        <div className="flex items-center justify-end gap-3 min-w-0 w-1/4">
          <div className="hidden md:flex">
            <VolumeSlider
              volume={volume}
              isMuted={isMuted}
              onVolumeChange={setVolume}
              onToggleMute={toggleMute}
            />
          </div>

          {/* Expand Fullscreen Visualizer Button */}
          {currentStation && (
            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              title="Apple Music style Now Playing visualizer"
              className="hidden lg:flex p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/5 transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}

          {/* Hardware Device quick button */}
          {onOpenDevicePanel && (
            <button
              type="button"
              onClick={onOpenDevicePanel}
              title="ESP32 & VC-02 Panel"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-xs font-mono text-slate-300 border border-white/10 transition-colors"
            >
              <Wifi className="w-3.5 h-3.5 text-brand-500" />
              <span className="hidden xl:inline">ESP32</span>
            </button>
          )}
        </div>
      </footer>
    </>
  );
};
