import React from 'react';
import { useAudioVisualizer } from '../hooks/useAudioVisualizer';
import { Activity, Radio } from 'lucide-react';

interface AudioVisualizerProps {
  isPlaying: boolean;
  compact?: boolean;
  variant?: 'bars' | 'wave' | 'minimal';
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  isPlaying,
  compact = false,
  variant = 'bars',
}) => {
  const barsCount = compact ? 12 : 24;
  const { frequencies, isLiveAnalysis } = useAudioVisualizer(barsCount);

  if (variant === 'minimal') {
    return (
      <div className="flex items-end gap-[2px] h-4">
        {frequencies.slice(0, 4).map((f, i) => {
          const heightPercent = isPlaying ? Math.max(15, Math.min(100, (f / 255) * 100)) : 15;
          return (
            <div
              key={i}
              className="w-[3px] rounded-full bg-brand-500 transition-all duration-75"
              style={{ height: `${heightPercent}%` }}
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <div className={`flex items-end justify-center gap-1 ${compact ? 'h-7' : 'h-12'}`}>
        {frequencies.map((val, idx) => {
          const heightPct = isPlaying ? Math.max(10, Math.min(100, (val / 255) * 100)) : 8;
          // Gradient hue based on index
          const isMid = idx >= barsCount * 0.25 && idx <= barsCount * 0.75;
          const barColor = isMid
            ? 'from-brand-500 to-rose-400'
            : idx < barsCount * 0.25
            ? 'from-purple-600 to-brand-500'
            : 'from-brand-500 to-amber-500';

          return (
            <div
              key={idx}
              className="flex-1 max-w-[6px] rounded-full bg-gradient-to-t transition-all duration-100 ease-out shadow-sm"
              style={{
                height: `${heightPct}%`,
                background: isPlaying
                  ? undefined
                  : 'rgba(255, 255, 255, 0.12)',
              }}
            >
              <div
                className={`w-full h-full rounded-full bg-gradient-to-t ${barColor} ${
                  isPlaying ? 'opacity-100' : 'opacity-20'
                }`}
              />
            </div>
          );
        })}
      </div>

      {!compact && (
        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono px-1">
          <span className="flex items-center gap-1">
            <Activity className="w-3 h-3 text-brand-500" />
            {isLiveAnalysis ? 'Web Audio FFT (Direct Stream)' : 'Audio Stream Equalizer'}
          </span>
          <span className="text-slate-400">
            {isPlaying ? 'ACTIVE SPECTRUM' : 'MUTED / PAUSED'}
          </span>
        </div>
      )}
    </div>
  );
};
