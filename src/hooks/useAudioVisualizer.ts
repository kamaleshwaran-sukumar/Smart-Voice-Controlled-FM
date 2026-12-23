import { useEffect, useState, useRef } from 'react';
import { audioService } from '../services/audioService';

export function useAudioVisualizer(barsCount: number = 24) {
  const [frequencies, setFrequencies] = useState<number[]>(() => new Array(barsCount).fill(4));
  const [isLiveAnalysis, setIsLiveAnalysis] = useState<boolean>(false);
  const animFrameRef = useRef<number | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);

  useEffect(() => {
    let phase = 0;

    const updateFrame = () => {
      const state = audioService.getState();
      const analyser = state.analyser;
      const isPlaying = state.status === 'playing';
      const volMultiplier = state.isMuted ? 0 : state.volume / 100;

      if (isPlaying && analyser && state.isWebAudioConnected) {
        if (!dataArrayRef.current || dataArrayRef.current.length !== analyser.frequencyBinCount) {
          dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
        }
        analyser.getByteFrequencyData(dataArrayRef.current as any);

        // Check if there is non-zero energy in real frequency data
        let totalEnergy = 0;
        const sampled: number[] = [];
        const step = Math.floor(dataArrayRef.current.length / barsCount);

        for (let i = 0; i < barsCount; i++) {
          const val = dataArrayRef.current[i * step] || 0;
          totalEnergy += val;
          sampled.push(val);
        }

        if (totalEnergy > 10) {
          setIsLiveAnalysis(true);
          setFrequencies(sampled);
          animFrameRef.current = requestAnimationFrame(updateFrame);
          return;
        }
      }

      // Fallback: Dynamic Stream Visualizer
      setIsLiveAnalysis(false);

      if (isPlaying && volMultiplier > 0) {
        phase += 0.08;
        const simulated = [];
        for (let i = 0; i < barsCount; i++) {
          // Dynamic organic waveform
          const bassBoost = Math.max(0, 1 - i / (barsCount * 0.4)) * 40;
          const wave1 = Math.sin(phase * 1.5 + i * 0.4) * 35;
          const wave2 = Math.cos(phase * 2.3 + i * 0.25) * 25;
          const wave3 = Math.sin(phase * 0.7 - i * 0.15) * 20;
          const energy = Math.max(10, (55 + wave1 + wave2 + wave3 + bassBoost) * volMultiplier);
          simulated.push(Math.min(255, Math.round(energy)));
        }
        setFrequencies(simulated);
      } else {
        // Flat/idle state
        setFrequencies((prev) => prev.map((v) => Math.max(4, v * 0.88)));
      }

      animFrameRef.current = requestAnimationFrame(updateFrame);
    };

    animFrameRef.current = requestAnimationFrame(updateFrame);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [barsCount]);

  return {
    frequencies,
    isLiveAnalysis,
  };
}
