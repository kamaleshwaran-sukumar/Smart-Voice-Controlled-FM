import React, { useState } from 'react';
import {
  Mic,
  Volume2,
  Radio,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Heart,
  Activity,
  Cpu,
  Layers,
  Sparkles,
  ArrowRight,
  Send,
  Terminal,
} from 'lucide-react';
import { VOICE_COMMAND_DEFINITIONS } from '../config/voiceCommands';
import { CommandLogItem, VoiceCommandId } from '../types/voiceCommand';
import { CommandHistory } from '../components/CommandHistory';

interface VoiceControlPageProps {
  onExecuteCommand: (cmdId: VoiceCommandId, source?: 'WEB_SPEECH' | 'DEMO') => void;
  history: CommandLogItem[];
  onClearHistory: () => void;
}

export const VoiceControlPage: React.FC<VoiceControlPageProps> = ({
  onExecuteCommand,
  history,
  onClearHistory,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [speechTranscript, setSpeechTranscript] = useState('');

  const categories = [
    { id: 'all', label: 'All Commands' },
    { id: 'playback', label: 'Playback' },
    { id: 'navigation', label: 'Navigation' },
    { id: 'volume', label: 'Volume' },
    { id: 'favorites', label: 'Favorites' },
    { id: 'status', label: 'Status' },
  ];

  const filteredCommands =
    activeCategory === 'all'
      ? VOICE_COMMAND_DEFINITIONS
      : VOICE_COMMAND_DEFINITIONS.filter((c) => c.category === activeCategory);

  // Optional Browser Web Speech Recognition tester
  const handleStartBrowserSpeech = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Web Speech API is not supported in this browser. Please use Chrome/Edge or test via VC-02 simulation.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'en-US';
      recognition.interimResults = false;

      setIsListeningMic(true);
      setSpeechTranscript('Listening for voice command...');

      recognition.onresult = (event: any) => {
        const text = event.results[0][0].transcript.toLowerCase().trim();
        setSpeechTranscript(`"${text}"`);
        setIsListeningMic(false);

        // Find matching command
        const matched = VOICE_COMMAND_DEFINITIONS.find((def) =>
          def.spokenPhrases.some((phrase) => text.includes(phrase.toLowerCase()))
        );

        if (matched) {
          onExecuteCommand(matched.id, 'WEB_SPEECH');
        } else {
          setSpeechTranscript(`Command "${text}" not recognized in VC-02 table.`);
        }
      };

      recognition.onerror = () => {
        setIsListeningMic(false);
        setSpeechTranscript('Voice capture failed or timed out.');
      };

      recognition.onend = () => {
        setIsListeningMic(false);
      };

      recognition.start();
    } catch {
      setIsListeningMic(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 pb-32">
      {/* Top Banner */}
      <div className="p-6 md:p-8 rounded-3xl glass-card border border-white/10 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono uppercase tracking-wider bg-brand-500/20 text-brand-400 border border-brand-500/30">
                VC-02 Module + ESP32
              </span>
              <span className="text-xs text-slate-400 font-mono">Offline Neural Voice AI</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Voice Control Center
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-xl leading-relaxed">
              Trained voice commands are processed locally by the VC-02 offline neural speech module,
              sent over UART to the ESP32, and transmitted wirelessly to VoiceWave.
            </p>
          </div>

          {/* Browser Speech Tester Quick Action */}
          <button
            type="button"
            onClick={handleStartBrowserSpeech}
            disabled={isListeningMic}
            className={`flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-semibold transition-all shadow-lg self-start md:self-auto ${
              isListeningMic
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
            }`}
          >
            <Mic className="w-4 h-4 text-brand-400" />
            {isListeningMic ? 'Listening...' : 'Test via Browser Mic'}
          </button>
        </div>

        {speechTranscript && (
          <div className="mt-4 p-3 rounded-xl bg-black/40 border border-white/10 text-xs font-mono text-slate-300">
            Microphone output: <span className="text-brand-400">{speechTranscript}</span>
          </div>
        )}
      </div>

      {/* Architecture Flow Diagram */}
      <div className="p-6 rounded-3xl glass-panel-subtle">
        <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-brand-500" />
          Hardware & Communication Architecture
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-center">
          <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
            <span className="text-[10px] font-mono text-slate-400 block mb-1">Step 1</span>
            <Mic className="w-5 h-5 mx-auto text-brand-400 mb-1" />
            <h5 className="text-xs font-bold text-white">VC-02 Mic</h5>
            <p className="text-[10px] text-slate-400 mt-0.5">Dual-mic noise cancellation</p>
          </div>

          <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
            <span className="text-[10px] font-mono text-slate-400 block mb-1">Step 2</span>
            <Activity className="w-5 h-5 mx-auto text-purple-400 mb-1" />
            <h5 className="text-xs font-bold text-white">VC-02 NPU</h5>
            <p className="text-[10px] text-slate-400 mt-0.5">Offline command classification</p>
          </div>

          <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
            <span className="text-[10px] font-mono text-slate-400 block mb-1">Step 3</span>
            <Cpu className="w-5 h-5 mx-auto text-emerald-400 mb-1" />
            <h5 className="text-xs font-bold text-white">ESP32 UART</h5>
            <p className="text-[10px] text-slate-400 mt-0.5">GPIO 16/17 @ 9600 Baud</p>
          </div>

          <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
            <span className="text-[10px] font-mono text-slate-400 block mb-1">Step 4</span>
            <Sparkles className="w-5 h-5 mx-auto text-cyan-400 mb-1" />
            <h5 className="text-xs font-bold text-white">Wi-Fi WebSocket</h5>
            <p className="text-[10px] text-slate-400 mt-0.5">Real-time JSON protocol</p>
          </div>

          <div className="col-span-2 md:col-span-1 p-3 rounded-2xl bg-white/5 border border-white/5">
            <span className="text-[10px] font-mono text-slate-400 block mb-1">Step 5</span>
            <Radio className="w-5 h-5 mx-auto text-rose-400 mb-1" />
            <h5 className="text-xs font-bold text-white">VoiceWave Player</h5>
            <p className="text-[10px] text-slate-400 mt-0.5">Instant radio switching</p>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setActiveCategory(c.id)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${
              activeCategory === c.id
                ? 'bg-brand-500 text-white shadow-md shadow-brand-500/30'
                : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Commands Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredCommands.map((cmd) => (
          <div
            key={cmd.id}
            className="flex flex-col justify-between p-4 rounded-2xl glass-card border border-white/5 hover:border-brand-500/30 transition-all group"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-white/10 text-slate-300">
                  {cmd.defaultUartHex}
                </span>
                <span className="text-[10px] font-mono uppercase text-slate-500">
                  {cmd.category}
                </span>
              </div>

              <h4 className="text-sm font-bold text-white group-hover:text-brand-400 transition-colors">
                &ldquo;{cmd.label}&rdquo;
              </h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {cmd.description}
              </p>

              <div className="mt-2 text-[11px] font-mono text-slate-500">
                Phrases: {cmd.spokenPhrases.slice(0, 2).join(', ')}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onExecuteCommand(cmd.id, 'DEMO')}
              className="mt-3 w-full py-2 rounded-xl bg-white/5 hover:bg-brand-500 hover:text-white text-xs font-semibold text-slate-300 transition-all flex items-center justify-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              Simulate Command
            </button>
          </div>
        ))}
      </div>

      {/* Command History Section */}
      <div className="p-6 rounded-3xl glass-panel-subtle">
        <CommandHistory history={history} onClear={onClearHistory} />
      </div>
    </div>
  );
};
