import { INITIAL_STATIONS } from '../config/stations';
import { STORAGE_KEYS } from '../config/deviceConfig';
import { RadioCategory, Station } from '../types/station';

type StationChangeListener = (stations: Station[]) => void;

class StationService {
  private static instance: StationService;
  private stations: Station[] = [];
  private favorites: Set<string> = new Set();
  private recentlyPlayed: string[] = []; // station IDs
  private listeners: Set<StationChangeListener> = new Set();

  private constructor() {
    this.loadFavorites();
    this.loadRecentlyPlayed();
    this.loadStations();
  }

  public static getInstance(): StationService {
    if (!StationService.instance) {
      StationService.instance = new StationService();
    }
    return StationService.instance;
  }

  private loadFavorites(): void {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.FAVORITES);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          this.favorites = new Set(parsed);
        }
      } else {
        // Pre-favorite a couple featured stations
        this.favorites = new Set(['tamil-ibc', 'soma-groove-salad', 'hindi-city']);
        this.saveFavorites();
      }
    } catch {
      this.favorites = new Set();
    }
  }

  private saveFavorites(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(Array.from(this.favorites)));
    } catch (e) {
      console.warn('Failed to save favorites to localStorage', e);
    }
  }

  private loadRecentlyPlayed(): void {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.RECENTLY_PLAYED);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          this.recentlyPlayed = parsed;
        }
      }
    } catch {
      this.recentlyPlayed = [];
    }
  }

  private saveRecentlyPlayed(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.RECENTLY_PLAYED, JSON.stringify(this.recentlyPlayed));
    } catch (e) {
      console.warn('Failed to save recently played', e);
    }
  }

  private loadStations(): void {
    let customStations: Station[] = [];
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOM_STATIONS);
      if (saved) {
        customStations = JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to load custom stations', e);
    }

    const all = [...INITIAL_STATIONS, ...customStations];
    this.stations = all.map((st) => ({
      ...st,
      isFavorite: this.favorites.has(st.id),
    }));
  }

  public getStations(): Station[] {
    return this.stations;
  }

  public getStationById(id: string): Station | undefined {
    return this.stations.find((s) => s.id === id);
  }

  public getFavorites(): Station[] {
    return this.stations.filter((s) => this.favorites.has(s.id));
  }

  public isFavorite(stationId: string): boolean {
    return this.favorites.has(stationId);
  }

  public toggleFavorite(stationId: string): boolean {
    let isFav = false;
    if (this.favorites.has(stationId)) {
      this.favorites.delete(stationId);
      isFav = false;
    } else {
      this.favorites.add(stationId);
      isFav = true;
    }
    this.saveFavorites();
    this.loadStations();
    this.notify();
    return isFav;
  }

  public addRecentlyPlayed(stationId: string): void {
    this.recentlyPlayed = [stationId, ...this.recentlyPlayed.filter((id) => id !== stationId)].slice(0, 15);
    this.saveRecentlyPlayed();
  }

  public getRecentlyPlayedStations(): Station[] {
    return this.recentlyPlayed
      .map((id) => this.getStationById(id))
      .filter((s): s is Station => s !== undefined);
  }

  public clearRecentlyPlayed(): void {
    this.recentlyPlayed = [];
    this.saveRecentlyPlayed();
  }

  public getFeaturedStations(): Station[] {
    return this.stations.filter((s) => s.isFeatured);
  }

  public getStationsByCategory(category: RadioCategory | 'All'): Station[] {
    if (category === 'All') return this.stations;
    return this.stations.filter((s) => s.category.toLowerCase() === category.toLowerCase());
  }

  public searchStations(query: string, category?: string): Station[] {
    const q = query.trim().toLowerCase();
    return this.stations.filter((station) => {
      const matchesCategory = !category || category === 'All' || station.category.toLowerCase() === category.toLowerCase();
      if (!matchesCategory) return false;

      if (!q) return true;
      return (
        station.name.toLowerCase().includes(q) ||
        station.language.toLowerCase().includes(q) ||
        station.country.toLowerCase().includes(q) ||
        station.description.toLowerCase().includes(q)
      );
    });
  }

  public findStationByName(nameQuery: string): Station | undefined {
    const q = nameQuery.toLowerCase().trim();
    return this.stations.find((s) => s.name.toLowerCase().includes(q));
  }

  public findNextStation(currentId?: string): Station {
    if (!this.stations.length) return INITIAL_STATIONS[0];
    if (!currentId) return this.stations[0];

    const idx = this.stations.findIndex((s) => s.id === currentId);
    if (idx === -1 || idx === this.stations.length - 1) {
      return this.stations[0];
    }
    return this.stations[idx + 1];
  }

  public findPreviousStation(currentId?: string): Station {
    if (!this.stations.length) return INITIAL_STATIONS[0];
    if (!currentId) return this.stations[0];

    const idx = this.stations.findIndex((s) => s.id === currentId);
    if (idx <= 0) {
      return this.stations[this.stations.length - 1];
    }
    return this.stations[idx - 1];
  }

  public findFirstStationByCategory(cat: RadioCategory): Station | undefined {
    return this.stations.find((s) => s.category.toLowerCase() === cat.toLowerCase());
  }

  public addCustomStation(station: Omit<Station, 'id'>): Station {
    const newStation: Station = {
      ...station,
      id: `custom-${Date.now()}`,
      isCustom: true,
      isFavorite: false,
    };

    let customStations: Station[] = [];
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOM_STATIONS);
      if (saved) customStations = JSON.parse(saved);
    } catch {}

    customStations.push(newStation);
    localStorage.setItem(STORAGE_KEYS.CUSTOM_STATIONS, JSON.stringify(customStations));

    this.loadStations();
    this.notify();
    return newStation;
  }

  public updateStation(id: string, updates: Partial<Station>): void {
    let customStations: Station[] = [];
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOM_STATIONS);
      if (saved) customStations = JSON.parse(saved);
    } catch {}

    const index = customStations.findIndex((s) => s.id === id);
    if (index !== -1) {
      customStations[index] = { ...customStations[index], ...updates };
      localStorage.setItem(STORAGE_KEYS.CUSTOM_STATIONS, JSON.stringify(customStations));
      this.loadStations();
      this.notify();
    }
  }

  public deleteCustomStation(id: string): void {
    let customStations: Station[] = [];
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOM_STATIONS);
      if (saved) customStations = JSON.parse(saved);
    } catch {}

    customStations = customStations.filter((s) => s.id !== id);
    localStorage.setItem(STORAGE_KEYS.CUSTOM_STATIONS, JSON.stringify(customStations));
    this.loadStations();
    this.notify();
  }

  public subscribe(listener: StationChangeListener): () => void {
    this.listeners.add(listener);
    listener(this.stations);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn(this.stations));
  }
}

export const stationService = StationService.getInstance();
