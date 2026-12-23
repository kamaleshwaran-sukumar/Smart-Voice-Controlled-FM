import React from 'react';
import { Volume2, Volume1, VolumeX } from 'lucide-react';

interface VolumeSliderProps {
  volume: number;
  isMuted: boolean;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  className?: string;
  showPercentage?: boolean;
}

export const VolumeSlider: React.FC<VolumeSliderProps> = ({
  volume,
  isMuted,
  onVolumeChange,
  onToggleMute,
  className = '',
  showPercentage = true,
}) => {
  const currentLevel = isMuted ? 0 : volume;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onVolumeChange(Math.min(100, volume + 5));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onVolumeChange(Math.max(0, volume - 5));
    } else if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      onToggleMute();
    }
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Mute button */}
      <button
        type="button"
        onClick={onToggleMute}
        title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
        aria-label={isMuted ? 'Unmute radio' : 'Mute radio'}
        className="text-slate-400 hover:text-white transition-colors p-1.5 rounded-full hover:bg-white/5 active:scale-95"
      >
        {isMuted || volume === 0 ? (
          <VolumeX className="w-4 h-4 text-rose-400" />
        ) : volume < 50 ? (
          <Volume1 className="w-4 h-4" />
        ) : (
          <Volume2 className="w-4 h-4" />
        )}
      </button>

      {/* Slider Track */}
      <div className="relative flex items-center w-28 group">
        <input
          type="range"
          min="0"
          max="100"
          value={currentLevel}
          onChange={(e) => onVolumeChange(parseInt(e.target.value, 10))}
          onKeyDown={handleKeyDown}
          aria-label="Volume level"
          className="w-full h-1.5 rounded-full appearance-none cursor-pointer focus:outline-none"
          style={{
            background: `linear-gradient(to right, #fa2d48 0%, #fa2d48 ${currentLevel}%, rgba(255, 255, 255, 0.16) ${currentLevel}%, rgba(255, 255, 255, 0.16) 100%)`,
          }}
        />
      </div>

      {/* Percentage tag */}
      {showPercentage && (
        <span className="text-[11px] font-mono text-slate-400 w-8 text-right select-none">
          {isMuted ? '0%' : `${volume}%`}
        </span>
      )}
    </div>
  );
};
