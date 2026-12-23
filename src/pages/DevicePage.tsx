import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Wifi,
  Mic,
  Activity,
  Terminal,
  RefreshCw,
  Power,
  Settings,
  CheckCircle2,
  AlertTriangle,
  Code2,
  ExternalLink,
  Zap,
  Server,
  Send,
  Database,
} from 'lucide-react';
import { useEsp32Connection } from '../hooks/useEsp32Connection';
import { backendRadioService } from '../services/backendRadioService';
import { UsbSerialController } from '../components/UsbSerialController';
import { CommandLogItem } from '../types/voiceCommand';

interface DevicePageProps {
  history: CommandLogItem[];
  onOpenFirmwareGuide: () => void;
}

export const DevicePage: React.FC<DevicePageProps> = ({ history, onOpenFirmwareGuide }) => {
  const {
    status,
    vc02State,
    config,
    telemetry,
    latencyMs,
    errorMessage,
    connect,
    disconnect,
    saveConfig,
    setDemoMode,
    simulateVoiceCommand,
  } = useEsp32Connection();

  const [wsInput, setWsInput] = useState(config.wsUrl);
  const [httpInput, setHttpInput] = useState(config.httpUrl);
  const [backendUrlInput, setBackendUrlInput] = useState(backendRadioService.getBackendUrl());
  const [isBackendConnected, setIsBackendConnected] = useState(backendRadioService.isBackendOnline());
  const [deviceTelemetry, setDeviceTelemetry] = useState<any>(null);
  const [isSavedToast, setIsSavedToast] = useState(false);
  const [simCmdInput, setSimCmdInput] = useState('next_station');
  const [simResponse, setSimResponse] = useState<string | null>(null);
  const [isSubmittingSim, setIsSubmittingSim] = useState(false);

  useEffect(() => {
    const unsub = backendRadioService.subscribe((connected, devStatus) => {
      setIsBackendConnected(connected);
      if (devStatus) {
        setDeviceTelemetry(devStatus);
      }
    });
    return unsub;
  }, []);

  const handleSaveNetwork = (e: React.FormEvent) => {
    e.preventDefault();
    saveConfig({
      wsUrl: wsInput.trim(),
      httpUrl: httpInput.trim(),
    });
    backendRadioService.setBackendUrl(backendUrlInput.trim());
    setIsSavedToast(true);
    setTimeout(() => setIsSavedToast(false), 2500);
  };

  const handleSendRestCommand = async (cmd: string) => {
    setIsSubmittingSim(true);
    setSimResponse(null);
    try {
      const res = await backendRadioService.sendDeviceVoiceCommand(cmd);
      setSimResponse(JSON.stringify(res, null, 2));
    } catch (e: any) {
      setSimResponse(`Error: ${e.message}`);
    } finally {
      setIsSubmittingSim(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 pb-32">
      {/* Header Banner */}
      <div className="p-6 md:p-8 rounded-3xl glass-card border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-mono uppercase tracking-wider border ${
                isBackendConnected
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
              }`}
            >
              REST Backend: {isBackendConnected ? 'Online (SSE)' : 'Disconnected'}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-mono uppercase tracking-wider border ${
                status === 'connected'
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  : 'bg-slate-700/50 text-slate-400 border-white/10'
              }`}
            >
              Direct WS: {status}
            </span>
          </div>

          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            ESP32 & VC-02 Device Dashboard
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-xl">
            Real-time backend telemetry, REST API voice-command integration, and hardware configuration.
          </p>
        </div>

        {/* Operating Mode Buttons */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDemoMode(!config.demoMode)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-mono font-semibold transition-all border ${
              config.demoMode
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-white/10 text-slate-300 border-white/10 hover:text-white'
            }`}
          >
            {config.demoMode ? 'DEMO SIMULATOR' : 'HARDWARE MODE'}
          </button>

          <button
            type="button"
            onClick={() => backendRadioService.reconnect()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold shadow-lg shadow-brand-500/30 transition-all"
          >
            <RefreshCw className="w-4 h-4" /> Reconnect Backend
          </button>
        </div>
      </div>

      {/* USB Serial Connection & Web Serial Terminal */}
      <UsbSerialController />

      {/* Telemetry Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* REST Backend Status */}
        <div className="p-4 rounded-2xl glass-panel-subtle flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center justify-between">
            Backend API <Server className="w-4 h-4 text-emerald-400" />
          </span>
          <div className="mt-3">
            <span className="text-xl font-bold font-mono text-white">
              {isBackendConnected ? 'Connected' : 'Offline'}
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Port 5000 (SSE Realtime)
            </p>
          </div>
        </div>

        {/* Device Last Seen */}
        <div className="p-4 rounded-2xl glass-panel-subtle flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center justify-between">
            ESP32 Presence <Cpu className="w-4 h-4 text-cyan-400" />
          </span>
          <div className="mt-3">
            <span className="text-xl font-bold font-mono text-white">
              {deviceTelemetry?.status === 'online' ? 'Active' : 'Standby'}
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {deviceTelemetry?.command_count !== undefined
                ? `${deviceTelemetry.command_count} commands executed`
                : 'Awaiting commands'}
            </p>
          </div>
        </div>

        {/* Free Heap / Memory */}
        <div className="p-4 rounded-2xl glass-panel-subtle flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center justify-between">
            ESP32 Memory <Database className="w-4 h-4 text-purple-400" />
          </span>
          <div className="mt-3">
            <span className="text-xl font-bold font-mono text-white">
              {deviceTelemetry?.telemetry?.freeHeap
                ? `${Math.round(deviceTelemetry.telemetry.freeHeap / 1024)} KB`
                : '--'}
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">SRAM Available</p>
          </div>
        </div>

        {/* VC-02 Voice Recognition */}
        <div className="p-4 rounded-2xl glass-panel-subtle flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center justify-between">
            VC-02 Module <Mic className="w-4 h-4 text-brand-400" />
          </span>
          <div className="mt-3">
            <span className="text-xl font-bold text-white capitalize">
              {vc02State}
            </span>
            <p className="text-[11px] font-mono text-slate-500 mt-0.5">
              UART2 @ 9600 baud
            </p>
          </div>
        </div>
      </div>

      {/* REST API Voice Command Tester */}
      <div className="p-6 rounded-3xl glass-card border border-white/10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-brand-500" />
              REST API Voice Command Simulator (POST /api/device/voice-command)
            </h3>
            <p className="text-xs text-slate-400">
              Test how the backend receives and authenticates commands from the ESP32.
            </p>
          </div>
          <span className="text-xs font-mono px-3 py-1 rounded-xl bg-white/5 border border-white/10 text-slate-300">
            x-device-token: voicewave_esp32_secret_key_2026
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2">
          {[
            { id: 'next_station', label: 'Next Station' },
            { id: 'previous_station', label: 'Previous Station' },
            { id: 'volume_up', label: 'Volume Up' },
            { id: 'volume_down', label: 'Volume Down' },
            { id: 'mute', label: 'Mute' },
            { id: 'unmute', label: 'Unmute' },
            { id: 'play_tamil', label: 'Play Tamil' },
            { id: 'play_hindi', label: 'Play Hindi' },
            { id: 'play_english', label: 'Play English' },
            { id: 'pause', label: 'Pause' },
            { id: 'play', label: 'Play / Resume' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              disabled={isSubmittingSim}
              onClick={() => handleSendRestCommand(btn.id)}
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-brand-500 hover:text-white border border-white/10 text-xs font-medium text-slate-200 transition-all active:scale-95 disabled:opacity-50"
            >
              {btn.label}
            </button>
          ))}
        </div>

        {simResponse && (
          <div className="mt-3 p-3.5 rounded-2xl bg-black/50 border border-white/10 text-xs font-mono text-emerald-400 max-h-48 overflow-y-auto">
            <span className="text-slate-400 block mb-1">Backend REST Response:</span>
            <pre>{simResponse}</pre>
          </div>
        )}
      </div>

      {/* Network Configuration & Pinout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Network Endpoint Settings Form */}
        <div className="p-6 rounded-3xl glass-card border border-white/10">
          <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
            <Settings className="w-5 h-5 text-brand-500" />
            Backend REST & Device Endpoints
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Configure the Node.js Express backend server URL and device connection.
          </p>

          <form onSubmit={handleSaveNetwork} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Backend REST API Base URL
              </label>
              <input
                type="text"
                value={backendUrlInput}
                onChange={(e) => setBackendUrlInput(e.target.value)}
                placeholder="http://localhost:5000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 font-mono text-xs text-white focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                WebSocket URL (Direct ESP32 mode fallback)
              </label>
              <input
                type="text"
                value={wsInput}
                onChange={(e) => setWsInput(e.target.value)}
                placeholder="ws://192.168.1.100:81"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 font-mono text-xs text-white focus:outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-emerald-400 font-mono">
                {isSavedToast ? 'Settings saved!' : ''}
              </span>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-xs transition-colors"
              >
                Save Endpoint Config
              </button>
            </div>
          </form>
        </div>

        {/* Hardware Wiring Pinout Table */}
        <div className="p-6 rounded-3xl glass-card border border-white/10">
          <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" />
            ESP32 to VC-02 Wiring Pinout
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Connect the VC-02 offline voice recognition module to ESP32 HardwareSerial2.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono text-left">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="pb-2">VC-02 Pin</th>
                  <th className="pb-2">Direction</th>
                  <th className="pb-2">ESP32 Pin</th>
                  <th className="pb-2">Function</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                <tr>
                  <td className="py-2 text-brand-400 font-semibold">TX</td>
                  <td className="py-2 text-slate-500">→</td>
                  <td className="py-2 text-emerald-400 font-semibold">GPIO 16 (RX2)</td>
                  <td className="py-2 text-slate-400">Serial Receive</td>
                </tr>
                <tr>
                  <td className="py-2 text-brand-400 font-semibold">RX</td>
                  <td className="py-2 text-slate-500">←</td>
                  <td className="py-2 text-emerald-400 font-semibold">GPIO 17 (TX2)</td>
                  <td className="py-2 text-slate-400">Serial Transmit</td>
                </tr>
                <tr>
                  <td className="py-2 text-amber-400 font-semibold">VCC</td>
                  <td className="py-2 text-slate-500">←</td>
                  <td className="py-2 text-amber-400 font-semibold">5V or 3.3V</td>
                  <td className="py-2 text-slate-400">Power Supply</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-400 font-semibold">GND</td>
                  <td className="py-2 text-slate-500">↔</td>
                  <td className="py-2 text-slate-400 font-semibold">GND</td>
                  <td className="py-2 text-slate-400">Common Ground</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Firmware Code Guide Card */}
      <div className="p-6 rounded-3xl glass-panel-subtle flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Code2 className="w-4 h-4 text-brand-500" />
            ESP32 REST Client Firmware Ready
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            The Arduino sketch in <code className="text-brand-400">esp32_firmware/VoiceWave_ESP32.ino</code> connects via HTTPClient to POST voice commands and poll pending website actions.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenFirmwareGuide}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/10 transition-colors flex-shrink-0"
        >
          View Firmware Guide <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
