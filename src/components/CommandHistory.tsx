import React from 'react';
import { CommandLogItem } from '../types/voiceCommand';
import { Mic, CheckCircle2, AlertCircle, Trash2, Clock, Terminal } from 'lucide-react';

interface CommandHistoryProps {
  history: CommandLogItem[];
  onClear: () => void;
}

export const CommandHistory: React.FC<CommandHistoryProps> = ({ history, onClear }) => {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-white flex items-center gap-2">
          <Clock className="w-4 h-4 text-brand-500" />
          Voice Command History
        </h4>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400 transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>

      {history.length > 0 ? (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {history.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-all text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`p-1.5 rounded-lg ${
                    item.success
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'bg-rose-500/10 text-rose-400'
                  }`}
                >
                  {item.success ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5" />
                  )}
                </div>

                <div className="flex flex-col min-w-0">
                  <span className="font-semibold text-white truncate">{item.label}</span>
                  <span className="text-[11px] text-slate-400 truncate">{item.message}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0 font-mono text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-white/10 text-slate-300 uppercase">
                  {item.source}
                </span>
                <span className="text-slate-400">
                  {new Date(item.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-8 rounded-xl glass-panel-subtle text-center text-slate-400 text-xs">
          <Terminal className="w-6 h-6 mx-auto mb-2 text-slate-400" />
          No voice commands detected yet. Say a command to your VC-02 module or use the tester above.
        </div>
      )}
    </div>
  );
};
