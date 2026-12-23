import { useEffect, useState, useCallback } from 'react';
import { deviceConnectionService, DeviceConnectionState } from '../services/deviceConnectionService';
import { DeviceConfig } from '../types/device';
import { VoiceCommandId } from '../types/voiceCommand';

export function useEsp32Connection() {
  const [deviceState, setDeviceState] = useState<DeviceConnectionState>(deviceConnectionService.getState());

  useEffect(() => {
    const unsubscribe = deviceConnectionService.subscribeState((state) => {
      setDeviceState(state);
    });
    return unsubscribe;
  }, []);

  const connect = useCallback(() => {
    deviceConnectionService.connect();
  }, []);

  const disconnect = useCallback(() => {
    deviceConnectionService.disconnect();
  }, []);

  const saveConfig = useCallback((newConfig: Partial<DeviceConfig>) => {
    deviceConnectionService.saveConfig(newConfig);
  }, []);

  const setDemoMode = useCallback((enabled: boolean) => {
    deviceConnectionService.setDemoMode(enabled);
  }, []);

  const simulateVoiceCommand = useCallback((cmdId: VoiceCommandId, rawCode?: string) => {
    deviceConnectionService.simulateVoiceCommand(cmdId, rawCode);
  }, []);

  const sendPayload = useCallback((payload: any) => {
    return deviceConnectionService.send(payload);
  }, []);

  return {
    ...deviceState,
    connect,
    disconnect,
    saveConfig,
    setDemoMode,
    simulateVoiceCommand,
    sendPayload,
  };
}
