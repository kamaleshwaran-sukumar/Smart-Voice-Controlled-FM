import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Cpu,
  Wifi,
  Mic,
  Activity,
  Play,
  Volume2,
  RefreshCw,
  Power,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Send,
  Terminal,
  Usb,
} from 'lucide-react';
import { useEsp32Connection } from '../hooks/useEsp32Connection';
import { usbSerialService, UsbSerialStatus, UsbDeviceInfo } from '../services/usbSerialService';
import { VOICE_COMMAND_DEFINITIONS } from '../config/voiceCommands';
import { VoiceCommandId } from '../types/voiceCommand';

interface DevicePanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DevicePanel: React.FC<DevicePanelProps> = ({ isOpen, onClose }) => {
  const {
    status,
    vc02State,
    config,
    telemetry,
    latencyMs,
    lastCommand,
    errorMessage,
    connect,
    disconnect,
    saveConfig,
    setDemoMode,
    simulateVoiceCommand,
  } = useEsp32Connection();

  const [wsUrlInput, setWsUrlInput] = useState(config.wsUrl);
  const [isEditingIp, setIsEditingIp] = useState(false);
  const [selectedSimCmd, setSelectedSimCmd] = useState<VoiceCommandId>('NEXT_STATION');
  const [usbStatus, setUsbStatus] = useState<UsbSerialStatus>(usbSerialService.getStatus());
  const [usbInfo, setUsbInfo] = useState<UsbDeviceInfo>(usbSerialService.getDeviceInfo());

  React.useEffect(() => {
    const unsub = usbSerialService.subscribe((status, info) => {
      setUsbStatus(status);
      setUsbInfo({ ...info });
    });
    return unsub;
  }, []);

  const handleSaveIp = (e: React.FormEvent) => {
    e.preventDefault();
    saveConfig({ wsUrl: wsUrlInput });
    setIsEditingIp(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full sm:w-[420px] bg-[#0c0c14]/95 backdrop-blur-2xl border-l border-white/10 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto"
          >
            {/* Header */}
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-brand-500/20 text-brand-500 border border-brand-500/30">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-white">ESP32 & VC-02 Hub</h3>
                    <p className="text-xs text-slate-400 font-mono">Hardware Bridge Controller</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Real vs Demo Mode Selector */}
              <div className="mt-4 p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-white">Device Operating Mode</h4>
                  <p className="text-[11px] text-slate-400">
                    {config.demoMode ? 'Virtual simulation for testing' : 'Real ESP32 hardware via WebSocket'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDemoMode(!config.demoMode)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold transition-all shadow-sm ${
                    config.demoMode
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  }`}
                >
                  {config.demoMode ? 'DEMO MODE' : 'HARDWARE MODE'}
                </button>
              </div>

              {/* USB Serial Connection Card */}
              <div className="mt-3.5 p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Usb className={`w-4 h-4 ${usbStatus === 'connected' ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <span className="text-xs font-bold text-white">ESP32 USB Serial</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase font-semibold border ${
                      usbStatus === 'connected'
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        : usbStatus === 'connecting'
                        ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                        : 'bg-white/10 text-slate-400 border-white/10'
                    }`}
                  >
                    {usbStatus === 'connected' ? 'CONNECTED' : usbStatus.toUpperCase()}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="text-[11px] font-mono truncate max-w-[200px]">
                    {usbInfo.portInfo || '115200 Baud (Web Serial)'}
                  </span>
                  {usbStatus === 'connected' ? (
                    <button
                      type="button"
                      onClick={() => usbSerialService.disconnect()}
                      className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-[11px] font-semibold transition-colors"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => usbSerialService.connect()}
                      className="px-3 py-1 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-[11px] font-semibold transition-colors shadow-md shadow-brand-500/20"
                    >
                      Connect USB
                    </button>
                  )}
                </div>
              </div>

              {/* Status Cards */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                {/* ESP32 Status */}
                <div className="p-3.5 rounded-2xl glass-panel-subtle flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>ESP32 Wi-Fi</span>
                    <Wifi
                      className={`w-4 h-4 ${
                        status === 'connected'
                          ? 'text-emerald-400'
                          : status === 'connecting'
                          ? 'text-amber-400 animate-pulse'
                          : 'text-rose-400'
                      }`}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          status === 'connected'
                            ? 'bg-emerald-400'
                            : status === 'connecting'
                            ? 'bg-amber-400 animate-ping'
                            : 'bg-rose-400'
                        }`}
                      />
                      <span className="text-sm font-bold text-white capitalize">{status}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">
                      {latencyMs !== null ? `${latencyMs}ms latency` : 'No ping response'}
                    </span>
                  </div>
                </div>

                {/* VC-02 Recognition State */}
                <div className="p-3.5 rounded-2xl glass-panel-subtle flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>VC-02 Module</span>
                    <Mic
                      className={`w-4 h-4 ${
                        vc02State === 'command_executed'
                          ? 'text-brand-500 animate-bounce'
                          : vc02State === 'listening'
                          ? 'text-emerald-400'
                          : 'text-slate-500'
                      }`}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          vc02State === 'listening'
                            ? 'bg-emerald-400 animate-pulse'
                            : vc02State === 'command_executed'
                            ? 'bg-brand-500'
                            : 'bg-slate-600'
                        }`}
                      />
                      <span className="text-sm font-bold text-white capitalize">
                        {vc02State === 'command_executed' ? 'Voice Triggered' : vc02State}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">
                      UART @ {telemetry.baudRate || 9600} baud
                    </span>
                  </div>
                </div>
              </div>

              {/* Error Alert if any */}
              {errorMessage && (
                <div className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Endpoint Address Configuration */}
              <div className="mt-4 p-4 rounded-2xl glass-panel-subtle">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-300">ESP32 Address</span>
                  <button
                    type="button"
                    onClick={() => setIsEditingIp(!isEditingIp)}
                    className="text-[11px] text-brand-400 hover:underline"
                  >
                    {isEditingIp ? 'Cancel' : 'Change IP'}
                  </button>
                </div>

                {isEditingIp ? (
                  <form onSubmit={handleSaveIp} className="flex gap-2">
                    <input
                      type="text"
                      value={wsUrlInput}
                      onChange={(e) => setWsUrlInput(e.target.value)}
                      placeholder="ws://192.168.1.100:81"
                      className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-brand-500"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-brand-500 text-white rounded-xl text-xs font-medium"
                    >
                      Save
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center justify-between text-xs font-mono text-slate-300 bg-black/30 p-2.5 rounded-xl border border-white/5">
                    <span className="truncate">{config.wsUrl}</span>
                    <button
                      type="button"
                      onClick={() => (status === 'connected' ? disconnect() : connect())}
                      className="ml-2 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
                    >
                      {status === 'connected' ? 'Disconnect' : 'Connect'}
                    </button>
                  </div>
                )}
              </div>

              {/* Last Recognized Command */}
              <div className="mt-4 p-4 rounded-2xl glass-panel-subtle">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-300">Last Voice Signal</span>
                  <span className="text-[10px] font-mono text-slate-500">
                    {lastCommand ? new Date(lastCommand.timestamp).toLocaleTimeString() : 'None'}
                  </span>
                </div>

                {lastCommand ? (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-brand-500/10 border border-brand-500/20">
                    <div className="flex items-center gap-2">
                      <Mic className="w-4 h-4 text-brand-400" />
                      <span className="text-xs font-bold text-white">{lastCommand.command}</span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-slate-300">
                      {lastCommand.rawCode || '0x??'}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">Awaiting speech recognition signal...</p>
                )}
              </div>

              {/* Virtual Command Tester (Interactive simulation) */}
              <div className="mt-4 p-4 rounded-2xl glass-panel-subtle">
                <span className="text-xs font-semibold text-slate-300 block mb-2">
                  Test Voice Trigger
                </span>
                <div className="flex gap-2">
                  <select
                    value={selectedSimCmd}
                    onChange={(e) => setSelectedSimCmd(e.target.value as VoiceCommandId)}
                    className="flex-1 bg-black/40 border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-brand-500 font-sans"
                  >
                    {VOICE_COMMAND_DEFINITIONS.map((def) => (
                      <option key={def.id} value={def.id} className="bg-slate-900 text-white">
                        {def.label} ({def.defaultUartHex})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const def = VOICE_COMMAND_DEFINITIONS.find((d) => d.id === selectedSimCmd);
                      simulateVoiceCommand(selectedSimCmd, def?.defaultUartHex);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 bg-brand-500 hover:bg-brand-600 active:scale-95 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-brand-500/30"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs font-mono text-slate-500">
              <span>VoiceWave Bridge v1.2</span>
              <span>ESP32-WROOM-32</span>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
