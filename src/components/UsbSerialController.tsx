import React, { useState, useEffect, useRef } from 'react';
import {
  Usb,
  Power,
  RefreshCw,
  Terminal,
  Trash2,
  Send,
  CheckCircle2,
  AlertTriangle,
  Mic,
  Cpu,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { usbSerialService, UsbSerialStatus, UsbDeviceInfo, SerialLogEntry } from '../services/usbSerialService';

export const UsbSerialController: React.FC = () => {
  const [status, setStatus] = useState<UsbSerialStatus>(usbSerialService.getStatus());
  const [deviceInfo, setDeviceInfo] = useState<UsbDeviceInfo>(usbSerialService.getDeviceInfo());
  const [logs, setLogs] = useState<SerialLogEntry[]>(usbSerialService.getLogs());
  const [customCommand, setCustomCommand] = useState('next_station');
  const [isSending, setIsSending] = useState(false);
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = usbSerialService.subscribe((newStatus, newInfo, newLogs) => {
      setStatus(newStatus);
      setDeviceInfo({ ...newInfo });
      setLogs([...newLogs]);
    });
    return unsub;
  }, []);

  const handleConnect = async () => {
    await usbSerialService.connect();
  };

  const handleDisconnect = async () => {
    await usbSerialService.disconnect();
  };

  const handleSendCommand = async (cmd: string) => {
    setIsSending(true);
    await usbSerialService.sendDeviceCommand(cmd);
    setIsSending(false);
  };

  const isConnected = status === 'connected';
  const isConnecting = status === 'connecting';
  const isUnsupported = status === 'unsupported';

  return (
    <div className="flex flex-col gap-5 p-6 rounded-3xl glass-card border border-white/10 shadow-xl">
      {/* Header & Status Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3.5">
          <div
            className={`p-3 rounded-2xl border transition-all ${
              isConnected
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-lg shadow-emerald-500/20'
                : isConnecting
                ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 animate-pulse'
                : 'bg-white/5 text-slate-400 border-white/10'
            }`}
          >
            <Usb className="w-6 h-6" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-white tracking-tight">
                USB Serial Device Bridge
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase font-bold tracking-wider border ${
                  isConnected
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : isConnecting
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    : isUnsupported
                    ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                    : 'bg-white/10 text-slate-400 border-white/10'
                }`}
              >
                {status === 'connected' ? 'ESP32 CONNECTED' : status.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Direct Web Serial connection via computer USB port at 115200 baud
            </p>
          </div>
        </div>

        {/* Connect / Disconnect Buttons */}
        <div className="flex items-center gap-2">
          {isConnected ? (
            <button
              type="button"
              onClick={handleDisconnect}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-all active:scale-95"
            >
              <Power className="w-3.5 h-3.5" />
              Disconnect USB
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConnect}
              disabled={isConnecting || isUnsupported}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 active:scale-95 text-white text-xs font-semibold shadow-lg shadow-brand-500/30 transition-all"
            >
              {isConnecting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Selecting Port...
                </>
              ) : (
                <>
                  <Usb className="w-3.5 h-3.5" />
                  Connect ESP32 (USB)
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Browser Web Serial Unsupported Notice if needed */}
      {isUnsupported && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Web Serial API Not Available</p>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Your current browser does not support direct USB serial access. To connect your ESP32 through USB, please use desktop <strong>Google Chrome</strong>, <strong>Microsoft Edge</strong>, or <strong>Opera</strong> on localhost or an HTTPS origin.
            </p>
          </div>
        </div>
      )}

      {/* Device Info & Status Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Hardware Name */}
        <div className="p-3.5 rounded-2xl glass-panel-subtle flex flex-col justify-between">
          <span className="text-[11px] text-slate-400 flex items-center justify-between">
            Target Device <Cpu className="w-3.5 h-3.5 text-brand-400" />
          </span>
          <div className="mt-2">
            <span className="text-sm font-bold text-white block truncate">
              {deviceInfo.name}
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              ID: {deviceInfo.deviceId}
            </span>
          </div>
        </div>

        {/* Selected COM Port */}
        <div className="p-3.5 rounded-2xl glass-panel-subtle flex flex-col justify-between">
          <span className="text-[11px] text-slate-400 flex items-center justify-between">
            Serial Port <Layers className="w-3.5 h-3.5 text-cyan-400" />
          </span>
          <div className="mt-2">
            <span className="text-sm font-bold text-white block truncate">
              {deviceInfo.portInfo || (isConnected ? 'Active USB Port' : 'Not Selected')}
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {deviceInfo.baudRate} Baud (8-N-1)
            </span>
          </div>
        </div>

        {/* VC-02 Module State */}
        <div className="p-3.5 rounded-2xl glass-panel-subtle flex flex-col justify-between">
          <span className="text-[11px] text-slate-400 flex items-center justify-between">
            VC-02 Offline Voice <Mic className="w-3.5 h-3.5 text-purple-400" />
          </span>
          <div className="mt-2">
            <div className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected && deviceInfo.voiceModule === 'connected'
                    ? 'bg-emerald-400 animate-pulse'
                    : isConnected
                    ? 'bg-amber-400'
                    : 'bg-slate-600'
                }`}
              />
              <span className="text-sm font-bold text-white capitalize">
                {isConnected ? deviceInfo.voiceModule : 'Standby'}
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-500">
              UART2 (GPIO 16/17 @ 9600)
            </span>
          </div>
        </div>

        {/* Last Recognized Command */}
        <div className="p-3.5 rounded-2xl glass-panel-subtle flex flex-col justify-between">
          <span className="text-[11px] text-slate-400 flex items-center justify-between">
            Last Voice Trigger <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          </span>
          <div className="mt-2">
            <span className="text-sm font-bold text-white block truncate text-brand-400">
              {deviceInfo.lastCommand ? `"${deviceInfo.lastCommand}"` : 'None yet'}
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {deviceInfo.lastCommandTime
                ? new Date(deviceInfo.lastCommandTime).toLocaleTimeString()
                : 'Awaiting speech'}
            </span>
          </div>
        </div>
      </div>

      {/* Website to ESP32 Direct USB Commands */}
      <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300">
            Send Command to ESP32 via USB Serial
          </span>
          <span className="text-[10px] font-mono text-slate-500">
            Protocol: &#123;&quot;type&quot;:&quot;device_command&quot;,&quot;command&quot;:&quot;...&quot;&#125;
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'next_station', label: 'Next Station' },
            { id: 'previous_station', label: 'Previous Station' },
            { id: 'volume_up', label: 'Volume Up' },
            { id: 'volume_down', label: 'Volume Down' },
            { id: 'radio_on', label: 'Radio On' },
            { id: 'radio_off', label: 'Radio Off' },
            { id: 'get_status', label: 'Handshake / Status' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              disabled={!isConnected || isSending}
              onClick={() => handleSendCommand(btn.id)}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-white/5 border border-white/10 text-xs font-medium text-slate-200 transition-all active:scale-95"
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Serial Communication Console */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-brand-400" />
            Live USB Serial Log (115200 Baud)
          </span>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={() => usbSerialService.clearLogs()}
              className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              Clear Terminal
            </button>
          )}
        </div>

        <div
          ref={logContainerRef}
          className="h-44 rounded-2xl bg-black/60 border border-white/10 p-3.5 font-mono text-xs overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-white/10"
        >
          {logs.length > 0 ? (
            logs.map((log) => {
              const timeStr = new Date(log.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });

              return (
                <div key={log.id} className="flex items-start gap-2 leading-relaxed break-all">
                  <span className="text-slate-600 flex-shrink-0 select-none">
                    [{timeStr}]
                  </span>

                  {log.direction === 'rx' ? (
                    <span className="text-emerald-400 flex-shrink-0 font-bold select-none">
                      RX &lt;
                    </span>
                  ) : log.direction === 'tx' ? (
                    <span className="text-cyan-400 flex-shrink-0 font-bold select-none">
                      TX &gt;
                    </span>
                  ) : log.direction === 'error' ? (
                    <span className="text-rose-400 flex-shrink-0 font-bold select-none">
                      ERR !
                    </span>
                  ) : (
                    <span className="text-slate-400 flex-shrink-0 font-bold select-none">
                      SYS *
                    </span>
                  )}

                  <span
                    className={
                      log.direction === 'rx'
                        ? 'text-emerald-300'
                        : log.direction === 'tx'
                        ? 'text-cyan-200'
                        : log.direction === 'error'
                        ? 'text-rose-300'
                        : 'text-slate-400'
                    }
                  >
                    {log.text}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-600 text-xs">
              <span>USB Serial communication terminal ready.</span>
              <span>Click &ldquo;Connect ESP32 (USB)&rdquo; to select port and view real-time data.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
