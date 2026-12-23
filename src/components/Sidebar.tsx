import React from 'react';
import {
  Home,
  Compass,
  Heart,
  Clock,
  Mic,
  Cpu,
  Settings,
  Radio,
  ChevronLeft,
  ChevronRight,
  Wifi,
  Sparkles,
  Usb,
} from 'lucide-react';
import { useEsp32Connection } from '../hooks/useEsp32Connection';
import { usbSerialService, UsbSerialStatus } from '../services/usbSerialService';

export type NavPage =
  | 'home'
  | 'discover'
  | 'favorites'
  | 'recent'
  | 'voice'
  | 'device'
  | 'settings';

interface SidebarProps {
  currentPage: NavPage;
  onSelectPage: (page: NavPage) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onSelectPage,
  isCollapsed,
  onToggleCollapse,
}) => {
  const { status, config } = useEsp32Connection();
  const [usbStatus, setUsbStatus] = React.useState<UsbSerialStatus>(usbSerialService.getStatus());

  React.useEffect(() => {
    const unsub = usbSerialService.subscribe((newStatus) => {
      setUsbStatus(newStatus);
    });
    return unsub;
  }, []);

  const navItems = [
    { id: 'home' as NavPage, label: 'Home', icon: Home },
    { id: 'discover' as NavPage, label: 'Discover Radio', icon: Compass },
    { id: 'favorites' as NavPage, label: 'Favorites', icon: Heart },
    { id: 'recent' as NavPage, label: 'Recently Played', icon: Clock },
    { id: 'voice' as NavPage, label: 'Voice Control', icon: Mic, badge: 'VC-02' },
    { id: 'device' as NavPage, label: 'ESP32 Device', icon: Cpu },
    { id: 'settings' as NavPage, label: 'Settings', icon: Settings },
  ];

  return (
    <aside
      className={`relative flex flex-col h-screen bg-[#09090f]/90 backdrop-blur-2xl border-r border-white/10 z-30 transition-all duration-300 ease-in-out ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* App Branding */}
      <div className="flex items-center justify-between px-5 h-20 border-b border-white/5">
        <div
          onClick={() => onSelectPage('home')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          {/* Logo icon with ambient gradient glow */}
          <div className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-purple-600 shadow-md shadow-brand-500/30 group-hover:scale-105 transition-transform flex-shrink-0">
            <Radio className="w-5 h-5 text-white" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400" />
          </div>

          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                VoiceWave
              </span>
              <span className="text-[10px] font-mono tracking-wider text-brand-400 uppercase -mt-0.5">
                AI Voice FM Radio
              </span>
            </div>
          )}
        </div>

        {/* Collapse toggle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all group ${
                isActive
                  ? 'glass-nav-active shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon
                className={`w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110 ${
                  isActive ? 'text-brand-500' : 'text-slate-400 group-hover:text-white'
                }`}
              />

              {!isCollapsed && (
                <div className="flex items-center justify-between flex-1">
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-md bg-brand-500/20 text-brand-400 border border-brand-500/30">
                      {item.badge}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* ESP32 Hardware Status Footer Pill */}
      <div className="p-3 border-t border-white/5">
        <div
          onClick={() => onSelectPage('device')}
          className={`flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 cursor-pointer hover:border-brand-500/30 transition-all ${
            isCollapsed ? 'justify-center' : ''
          }`}
        >
          <div className="relative">
            {usbStatus === 'connected' ? (
              <Usb className="w-4 h-4 text-emerald-400" />
            ) : (
              <Wifi
                className={`w-4 h-4 ${
                  status === 'connected'
                    ? 'text-emerald-400'
                    : status === 'connecting'
                    ? 'text-amber-400 animate-pulse'
                    : 'text-rose-400'
                }`}
              />
            )}
            {(usbStatus === 'connected' || status === 'connected') && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-ping opacity-75" />
            )}
          </div>

          {!isCollapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-semibold text-slate-200 truncate flex items-center gap-1.5">
                {usbStatus === 'connected' ? 'ESP32 USB' : 'ESP32 Hardware'}
                {usbStatus === 'connected' ? (
                  <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                    USB
                  </span>
                ) : config.demoMode ? (
                  <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">
                    DEMO
                  </span>
                ) : null}
              </span>
              <span className="text-[10px] font-mono text-slate-400 capitalize">
                {usbStatus === 'connected' ? 'Connected' : status}
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
