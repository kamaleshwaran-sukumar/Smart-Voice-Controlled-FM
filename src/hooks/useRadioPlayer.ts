import { useEffect, useState, useCallback } from 'react';
import { audioService, AudioPlayerState } from '../services/audioService';
import { stationService } from '../services/stationService';
import { Station } from '../types/station';

export function useRadioPlayer() {
  const [playerState, setPlayerState] = useState<AudioPlayerState>(audioService.getState());

  useEffect(() => {
    const unsubscribe = audioService.subscribe((state) => {
      setPlayerState(state);
    });
    return unsubscribe;
  }, []);

  const playStation = useCallback(async (station: Station) => {
    await audioService.playStation(station);
    stationService.addRecentlyPlayed(station.id);
  }, []);

  const togglePlay = useCallback(async () => {
    if (!playerState.currentStation) {
      const first = stationService.getStations()[0];
      if (first) {
        await playStation(first);
      }
      return;
    }
    await audioService.togglePlay();
  }, [playerState.currentStation, playStation]);

  const pause = useCallback(() => {
    audioService.pause();
  }, []);

  const resume = useCallback(() => {
    audioService.resume();
  }, []);

  const stop = useCallback(() => {
    audioService.stop();
  }, []);

  const setVolume = useCallback((vol: number) => {
    audioService.setVolume(vol);
  }, []);

  const adjustVolume = useCallback((delta: number) => {
    return audioService.adjustVolume(delta);
  }, []);

  const toggleMute = useCallback(() => {
    return audioService.toggleMute();
  }, []);

  const retryStream = useCallback(() => {
    audioService.retryCurrentStream();
  }, []);

  const playNext = useCallback(async () => {
    const next = stationService.findNextStation(playerState.currentStation?.id);
    if (next) {
      await playStation(next);
    }
  }, [playerState.currentStation, playStation]);

  const playPrevious = useCallback(async () => {
    const prev = stationService.findPreviousStation(playerState.currentStation?.id);
    if (prev) {
      await playStation(prev);
    }
  }, [playerState.currentStation, playStation]);

  return {
    ...playerState,
    playStation,
    togglePlay,
    pause,
    resume,
    stop,
    setVolume,
    adjustVolume,
    toggleMute,
    retryStream,
    playNext,
    playPrevious,
  };
}
