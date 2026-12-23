import React, { useState } from 'react';
import { Sidebar, NavPage } from './components/Sidebar';
import { RadioPlayer } from './components/RadioPlayer';
import { DevicePanel } from './components/DevicePanel';
import { VoiceToast } from './components/VoiceToast';
import { FirmwareGuideModal } from './components/FirmwareGuideModal';
import { HomePage } from './pages/HomePage';
import { DiscoverPage } from './pages/DiscoverPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { VoiceControlPage } from './pages/VoiceControlPage';
import { DevicePage } from './pages/DevicePage';
import { SettingsPage } from './pages/SettingsPage';
import { useRadioPlayer } from './hooks/useRadioPlayer';
import { useStationFavorites } from './hooks/useStationFavorites';
import { useVoiceCommands } from './hooks/useVoiceCommands';
import { Menu, Wifi, Mic } from 'lucide-react';

export function App() {
  const [currentPage, setCurrentPage] = useState<NavPage>('home');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isDevicePanelOpen, setIsDevicePanelOpen] = useState(false);
  const [isFirmwareModalOpen, setIsFirmwareModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Core Hooks
  const {
    currentStation,
    status,
    playStation,
  } = useRadioPlayer();

  const {
    stations,
    favorites,
    recentlyPlayed,
    toggleFavorite,
    addCustomStation,
    deleteCustomStation,
    clearRecentlyPlayed,
  } = useStationFavorites();

  const {
    toast,
    history,
    executeCommand,
    clearHistory,
  } = useVoiceCommands();

  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';
  const featuredStations = stations.filter((s) => s.isFeatured);
  const customStations = stations.filter((s) => s.isCustom);

  return (
    <div className="flex h-screen w-screen bg-[#07070a] text-slate-100 overflow-hidden font-sans selection:bg-brand-500/30 selection:text-white">
      {/* Dynamic Voice Recognition Toast Notification */}
      <VoiceToast toast={toast} />

      {/* Firmware Guide Modal */}
      <FirmwareGuideModal
        isOpen={isFirmwareModalOpen}
        onClose={() => setIsFirmwareModalOpen(false)}
      />

      {/* Slide-over ESP32 Hardware Panel */}
      <DevicePanel
        isOpen={isDevicePanelOpen}
        onClose={() => setIsDevicePanelOpen(false)}
      />

      {/* Left Collapsible Sidebar */}
      <Sidebar
        currentPage={currentPage}
        onSelectPage={(page) => {
          setCurrentPage(page);
          if (page === 'discover') {
            setSelectedCategory('All');
          }
        }}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Mobile / Compact Top Bar */}
        <header className="flex md:hidden items-center justify-between px-4 h-16 bg-[#09090f]/90 backdrop-blur-xl border-b border-white/10 z-20">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-base bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              VoiceWave
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsDevicePanelOpen(true)}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 flex items-center gap-1.5 text-xs font-mono"
            >
              <Wifi className="w-4 h-4 text-brand-500" />
            </button>
          </div>
        </header>

        {/* Dynamic Page Container */}
        <main className="flex-1 overflow-y-auto px-4 md:px-10 py-6 md:py-8">
          <div className="max-w-7xl mx-auto">
            {currentPage === 'home' && (
              <HomePage
                currentStation={currentStation}
                isPlaying={isPlaying}
                isLoading={isLoading}
                featuredStations={featuredStations}
                recentStations={recentlyPlayed}
                allStations={stations}
                onPlayStation={playStation}
                onToggleFavorite={toggleFavorite}
                onNavigate={(page) => setCurrentPage(page)}
                onSelectCategory={(cat) => setSelectedCategory(cat)}
                selectedCategory={selectedCategory}
              />
            )}

            {currentPage === 'discover' && (
              <DiscoverPage
                allStations={stations}
                currentStation={currentStation}
                isPlaying={isPlaying}
                isLoading={isLoading}
                onPlayStation={playStation}
                onToggleFavorite={toggleFavorite}
              />
            )}

            {currentPage === 'favorites' && (
              <FavoritesPage
                favorites={favorites}
                currentStation={currentStation}
                isPlaying={isPlaying}
                isLoading={isLoading}
                onPlayStation={playStation}
                onToggleFavorite={toggleFavorite}
              />
            )}

            {currentPage === 'recent' && (
              <HomePage
                currentStation={currentStation}
                isPlaying={isPlaying}
                isLoading={isLoading}
                featuredStations={[]}
                recentStations={recentlyPlayed}
                allStations={recentlyPlayed}
                onPlayStation={playStation}
                onToggleFavorite={toggleFavorite}
                onNavigate={(page) => setCurrentPage(page)}
                onSelectCategory={(cat) => setSelectedCategory(cat)}
                selectedCategory="All"
              />
            )}

            {currentPage === 'voice' && (
              <VoiceControlPage
                onExecuteCommand={(cmdId, source) => executeCommand(cmdId, source)}
                history={history}
                onClearHistory={clearHistory}
              />
            )}

            {currentPage === 'device' && (
              <DevicePage
                history={history}
                onOpenFirmwareGuide={() => setIsFirmwareModalOpen(true)}
              />
            )}

            {currentPage === 'settings' && (
              <SettingsPage
                customStations={customStations}
                onAddStation={addCustomStation}
                onDeleteStation={deleteCustomStation}
                onClearRecent={clearRecentlyPlayed}
              />
            )}
          </div>
        </main>
      </div>

      {/* Persistent Bottom Radio Player Bar */}
      <RadioPlayer onOpenDevicePanel={() => setIsDevicePanelOpen(true)} />
    </div>
  );
}

export default App;
