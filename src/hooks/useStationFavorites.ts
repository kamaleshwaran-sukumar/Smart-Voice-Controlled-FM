import { useEffect, useState, useCallback } from 'react';
import { stationService } from '../services/stationService';
import { RadioCategory, Station } from '../types/station';

export function useStationFavorites() {
  const [stations, setStations] = useState<Station[]>(stationService.getStations());
  const [favorites, setFavorites] = useState<Station[]>(stationService.getFavorites());
  const [recentlyPlayed, setRecentlyPlayed] = useState<Station[]>(stationService.getRecentlyPlayedStations());

  useEffect(() => {
    const unsubscribe = stationService.subscribe((all) => {
      setStations(all);
      setFavorites(stationService.getFavorites());
      setRecentlyPlayed(stationService.getRecentlyPlayedStations());
    });
    return unsubscribe;
  }, []);

  const toggleFavorite = useCallback((stationId: string) => {
    return stationService.toggleFavorite(stationId);
  }, []);

  const isFavorite = useCallback((stationId: string) => {
    return stationService.isFavorite(stationId);
  }, []);

  const getStationsByCategory = useCallback((cat: RadioCategory | 'All') => {
    return stationService.getStationsByCategory(cat);
  }, []);

  const searchStations = useCallback((query: string, category?: string) => {
    return stationService.searchStations(query, category);
  }, []);

  const addCustomStation = useCallback((st: Omit<Station, 'id'>) => {
    return stationService.addCustomStation(st);
  }, []);

  const updateStation = useCallback((id: string, updates: Partial<Station>) => {
    stationService.updateStation(id, updates);
  }, []);

  const deleteCustomStation = useCallback((id: string) => {
    stationService.deleteCustomStation(id);
  }, []);

  const clearRecentlyPlayed = useCallback(() => {
    stationService.clearRecentlyPlayed();
    setRecentlyPlayed([]);
  }, []);

  return {
    stations,
    favorites,
    recentlyPlayed,
    toggleFavorite,
    isFavorite,
    getStationsByCategory,
    searchStations,
    addCustomStation,
    updateStation,
    deleteCustomStation,
    clearRecentlyPlayed,
  };
}
