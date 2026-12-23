import React, { useState } from 'react';
import {
  Settings,
  Volume2,
  Mic,
  Radio,
  Plus,
  Trash2,
  RotateCcw,
  Check,
  Globe,
  Sliders,
  Shield,
  Palette,
} from 'lucide-react';
import { Station, RadioCategory } from '../types/station';
import { useEsp32Connection } from '../hooks/useEsp32Connection';
import { ALL_CATEGORIES } from '../config/stations';

interface SettingsPageProps {
  customStations: Station[];
  onAddStation: (station: Omit<Station, 'id'>) => void;
  onDeleteStation: (id: string) => void;
  onClearRecent: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  customStations,
  onAddStation,
  onDeleteStation,
  onClearRecent,
}) => {
  const { config, saveConfig } = useEsp32Connection();

  // Add custom station state
  const [isAddingStation, setIsAddingStation] = useState(false);
  const [stationName, setStationName] = useState('');
  const [stationCat, setStationCat] = useState<RadioCategory>('Tamil');
  const [stationLang, setStationLang] = useState('Tamil');
  const [stationCountry, setStationCountry] = useState('India');
  const [streamUrl, setStreamUrl] = useState('');
  const [artworkUrl, setArtworkUrl] = useState('');
  const [description, setDescription] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stationName.trim() || !streamUrl.trim()) {
      alert('Station Name and Stream URL are required.');
      return;
    }

    onAddStation({
      name: stationName.trim(),
      category: stationCat,
      language: stationLang.trim(),
      country: stationCountry.trim(),
      streamUrl: streamUrl.trim(),
      artwork:
        artworkUrl.trim() ||
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
      description: description.trim() || 'Custom online FM radio stream',
    });

    setIsAddingStation(false);
    setStationName('');
    setStreamUrl('');
    setArtworkUrl('');
    setDescription('');
    showToast('New station added successfully!');
  };

  const showToast = (msg: string) => {
    setSavedMessage(msg);
    setTimeout(() => setSavedMessage(''), 3000);
  };

  return (
    <div className="flex flex-col gap-8 pb-32">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
          <Settings className="w-8 h-8 text-brand-500" />
          Settings & Preferences
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Customize audio behavior, offline speech synthesis, hardware parameters, and custom station streams.
        </p>
      </div>

      {savedMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          {savedMessage}
        </div>
      )}

      {/* Grid of Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Voice Feedback & Speech Settings */}
        <div className="p-6 rounded-3xl glass-card border border-white/10 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Mic className="w-5 h-5 text-brand-500" />
            Voice Feedback & Speech
          </h3>
          <p className="text-xs text-slate-400">
            VoiceWave can announce station switches and volume adjustments via browser speech synthesis.
          </p>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5">
            <div>
              <span className="text-xs font-semibold text-slate-200 block">
                Spoken Voice Confirmations
              </span>
              <span className="text-[11px] text-slate-400">
                Audible feedback when VC-02 commands execute
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.voiceFeedback}
              onChange={(e) => {
                saveConfig({ voiceFeedback: e.target.checked });
                showToast('Voice feedback preference saved');
              }}
              className="w-5 h-5 accent-brand-500 rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5">
            <div>
              <span className="text-xs font-semibold text-slate-200 block">
                Auto-Connect to ESP32 on Launch
              </span>
              <span className="text-[11px] text-slate-400">
                Automatically establish WebSocket on page load
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.autoConnect}
              onChange={(e) => {
                saveConfig({ autoConnect: e.target.checked });
                showToast('Auto-connect preference updated');
              }}
              className="w-5 h-5 accent-brand-500 rounded cursor-pointer"
            />
          </div>
        </div>

        {/* Data & History Management */}
        <div className="p-6 rounded-3xl glass-card border border-white/10 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-purple-400" />
            Storage & History
          </h3>
          <p className="text-xs text-slate-400">
            All user preferences and favorite stations are stored locally in your browser.
          </p>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5">
            <div>
              <span className="text-xs font-semibold text-slate-200 block">
                Clear Recently Played
              </span>
              <span className="text-[11px] text-slate-400">
                Reset recently played station history
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClearRecent();
                showToast('Recently played history cleared');
              }}
              className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-rose-500/20 hover:text-rose-400 text-xs font-semibold transition-colors"
            >
              Clear
            </button>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5">
            <div>
              <span className="text-xs font-semibold text-slate-200 block">
                Reset App Preferences
              </span>
              <span className="text-[11px] text-slate-400">
                Restore default volume and settings
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('voicewave_volume');
                localStorage.removeItem('voicewave_muted');
                localStorage.removeItem('voicewave_user_settings');
                showToast('Preferences restored to defaults');
              }}
              className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition-colors"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Custom Radio Stations Manager */}
      <div className="p-6 rounded-3xl glass-card border border-white/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Radio className="w-5 h-5 text-brand-500" />
              Custom Radio Stations Database
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Add your own MP3, AAC, or Icecast online radio stream URLs to the station roster.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsAddingStation(!isAddingStation)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-xs transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            {isAddingStation ? 'Cancel' : 'Add Custom Station'}
          </button>
        </div>

        {/* Add Station Form */}
        {isAddingStation && (
          <form
            onSubmit={handleAddSubmit}
            className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-4"
          >
            <h4 className="text-sm font-bold text-white">Add New Radio Stream</h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Station Name *
                </label>
                <input
                  type="text"
                  required
                  value={stationName}
                  onChange={(e) => setStationName(e.target.value)}
                  placeholder="e.g. Shakthi FM Tamil"
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Category *
                </label>
                <select
                  value={stationCat}
                  onChange={(e) => setStationCat(e.target.value as RadioCategory)}
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-brand-500"
                >
                  {ALL_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                    <option key={cat} value={cat} className="bg-slate-900 text-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Direct Stream URL (HTTP/HTTPS) *
                </label>
                <input
                  type="url"
                  required
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  placeholder="https://stream.server.com/live.mp3"
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Artwork Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={artworkUrl}
                  onChange={(e) => setArtworkUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Language & Country
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={stationLang}
                    onChange={(e) => setStationLang(e.target.value)}
                    placeholder="Language"
                    className="w-1/2 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-brand-500"
                  />
                  <input
                    type="text"
                    value={stationCountry}
                    onChange={(e) => setStationCountry(e.target.value)}
                    placeholder="Country"
                    className="w-1/2 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description of the radio station"
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-semibold transition-colors"
              >
                Save & Add Station
              </button>
            </div>
          </form>
        )}

        {/* Existing Custom Stations List */}
        {customStations.length > 0 ? (
          <div className="space-y-2.5">
            {customStations.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 text-xs"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={st.artwork}
                    alt={st.name}
                    className="w-10 h-10 rounded-xl object-cover"
                  />
                  <div>
                    <h5 className="font-semibold text-white">{st.name}</h5>
                    <p className="text-[11px] text-slate-400">
                      {st.category} • {st.language} • {st.country}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-mono text-slate-400 hidden sm:inline truncate max-w-xs">
                    {st.streamUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteStation(st.id)}
                    className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic">
            No custom stations added yet. Use the button above to register any personal radio stream URL.
          </p>
        )}
      </div>
    </div>
  );
};
