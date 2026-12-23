import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radio, Mic, Volume2, CheckCircle2, AlertTriangle, Disc } from 'lucide-react';

interface VoiceToastProps {
  toast: {
    title: string;
    subtitle: string;
    icon?: string;
    type: 'voice' | 'info' | 'error';
  } | null;
}

export const VoiceToast: React.FC<VoiceToastProps> = ({ toast }) => {
  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -25, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 450, damping: 30 }}
            className="flex items-center gap-3.5 px-5 py-2.5 rounded-full bg-[#161622]/90 backdrop-blur-2xl border border-white/15 shadow-2xl shadow-black/80 pointer-events-auto"
          >
            {/* Pulsing indicator pill */}
            <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-brand-500/20 text-brand-500 border border-brand-500/30">
              {toast.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-amber-400" />
              ) : toast.title.includes('Volume') ? (
                <Volume2 className="w-4 h-4" />
              ) : toast.title.includes('Radio') || toast.title.includes('Station') ? (
                <Radio className="w-4 h-4 animate-pulse" />
              ) : (
                <Mic className="w-4 h-4 animate-bounce" />
              )}
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-brand-500 animate-ping opacity-75" />
            </div>

            <div className="flex flex-col pr-1">
              <span className="text-xs font-semibold tracking-wide text-white flex items-center gap-1.5">
                {toast.title}
                <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-white/10 text-brand-300">
                  VC-02
                </span>
              </span>
              <span className="text-xs text-slate-300 line-clamp-1 max-w-xs">{toast.subtitle}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
