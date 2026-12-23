import { useEffect, useState, useCallback } from 'react';
import { voiceCommandService } from '../services/voiceCommandService';
import { CommandLogItem, VoiceCommandId } from '../types/voiceCommand';

export function useVoiceCommands() {
  const [history, setHistory] = useState<CommandLogItem[]>(voiceCommandService.getHistory());
  const [toast, setToast] = useState<{ title: string; subtitle: string; icon?: string; type: 'voice' | 'info' | 'error' } | null>(null);

  useEffect(() => {
    const unsubHistory = voiceCommandService.subscribeHistory((items) => {
      setHistory(items);
    });

    const unsubToast = voiceCommandService.onToast((newToast) => {
      setToast(newToast);
      const timer = setTimeout(() => {
        setToast(null);
      }, 3500);
      return () => clearTimeout(timer);
    });

    return () => {
      unsubHistory();
      unsubToast();
    };
  }, []);

  const executeCommand = useCallback(async (commandId: VoiceCommandId, source: 'WEB_SPEECH' | 'DEMO' = 'DEMO') => {
    return await voiceCommandService.executeCommandMessage({
      type: 'voice_command',
      command: commandId,
      source,
      deviceId: 'web-app',
      timestamp: Date.now(),
    });
  }, []);

  const clearHistory = useCallback(() => {
    voiceCommandService.clearHistory();
  }, []);

  return {
    history,
    toast,
    executeCommand,
    clearHistory,
  };
}
