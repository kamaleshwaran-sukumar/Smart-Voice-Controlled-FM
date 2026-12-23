import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check, Cpu, Download, FileText, Zap, Server } from 'lucide-react';

interface FirmwareGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FirmwareGuideModal: React.FC<FirmwareGuideModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  const sampleInoSnippet = `/*
  VoiceWave - ESP32-WROOM-32 & VC-02 Offline Voice FM Radio REST Firmware
  Target: ESP32 Dev Module
  Libraries in Arduino IDE:
    - "ArduinoJson" (v6 or v7) by Benoit Blanchon
    - HTTPClient & WiFi are built-in with ESP32 core
*/

#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClient.h>
#include <ArduinoJson.h>

const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Backend Server IP & Port (e.g., http://192.168.1.100:5000)
const char* BACKEND_BASE_URL  = "http://192.168.1.100:5000";
const char* DEVICE_AUTH_TOKEN = "voicewave_esp32_secret_key_2026";
const char* DEVICE_ID         = "esp32-radio-01";

#define VC02_RX_PIN 16 // Connects to VC-02 TX
#define VC02_TX_PIN 17 // Connects to VC-02 RX
HardwareSerial VC02Serial(2);

struct CommandMapping {
  uint8_t rawCode;
  const char* commandName;
};

const CommandMapping COMMAND_MAP[] = {
  { 0x01, "play" },
  { 0x02, "stop" },
  { 0x03, "pause" },
  { 0x04, "play" },
  { 0x05, "next_station" },
  { 0x06, "previous_station" },
  { 0x0B, "volume_up" },
  { 0x0C, "volume_down" },
  { 0x0F, "mute" },
  { 0x10, "unmute" }
};

void setup() {
  Serial.begin(115200);
  VC02Serial.begin(9600, SERIAL_8N1, VC02_RX_PIN, VC02_TX_PIN);

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("");
  Serial.print("ESP32 Connected! IP: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  // Read incoming byte from VC-02 offline voice recognition module
  if (VC02Serial.available()) {
    uint8_t rawByte = VC02Serial.read();
    sendVoiceCommandToBackend(rawByte);
  }
}

void sendVoiceCommandToBackend(uint8_t rawByte) {
  const char* cmdName = "unknown";
  for (size_t i = 0; i < sizeof(COMMAND_MAP)/sizeof(COMMAND_MAP[0]); i++) {
    if (COMMAND_MAP[i].rawCode == rawByte) {
      cmdName = COMMAND_MAP[i].commandName;
      break;
    }
  }

  if (strcmp(cmdName, "unknown") == 0) return;

  WiFiClient client;
  HTTPClient http;
  String endpoint = String(BACKEND_BASE_URL) + "/api/device/voice-command";
  http.begin(client, endpoint);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-token", DEVICE_AUTH_TOKEN);

  StaticJsonDocument<256> doc;
  doc["device_id"] = DEVICE_ID;
  doc["command"] = cmdName;
  doc["command_id"] = String("esp32-") + String(millis());

  String jsonString;
  serializeJson(doc, jsonString);

  int httpCode = http.POST(jsonString);
  Serial.printf("Command '%s' sent. Response: %d\\n", cmdName, httpCode);
  http.end();
}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(sampleInoSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative z-10 w-full max-w-3xl max-h-[85vh] bg-[#0c0c16] border border-white/15 rounded-3xl p-6 md:p-8 flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-brand-500/20 text-brand-500 border border-brand-500/30">
                  <Server className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">ESP32 REST Firmware & Wiring Guide</h3>
                  <p className="text-xs text-slate-400 font-mono">Arduino IDE Sketch: esp32_firmware/VoiceWave_ESP32.ino</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content scroller */}
            <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1">
              {/* Wiring instructions */}
              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-2">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" /> 1. Hardware Pinout Connections
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                  <div className="p-2 rounded-xl bg-black/40">
                    <span className="text-slate-400 block text-[10px]">VC-02 TX</span>
                    <span className="text-emerald-400 font-bold">ESP32 GPIO 16 (RX2)</span>
                  </div>
                  <div className="p-2 rounded-xl bg-black/40">
                    <span className="text-slate-400 block text-[10px]">VC-02 RX</span>
                    <span className="text-emerald-400 font-bold">ESP32 GPIO 17 (TX2)</span>
                  </div>
                  <div className="p-2 rounded-xl bg-black/40">
                    <span className="text-slate-400 block text-[10px]">VC-02 VCC</span>
                    <span className="text-amber-400 font-bold">5V or 3.3V Pin</span>
                  </div>
                  <div className="p-2 rounded-xl bg-black/40">
                    <span className="text-slate-400 block text-[10px]">VC-02 GND</span>
                    <span className="text-slate-200 font-bold">Common GND</span>
                  </div>
                </div>
              </div>

              {/* Code snippet with copy button */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-brand-400" /> 2. Arduino IDE REST Client Code
                  </h4>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Code
                      </>
                    )}
                  </button>
                </div>

                <div className="relative rounded-2xl bg-black/60 border border-white/10 p-4 font-mono text-xs text-slate-300 max-h-72 overflow-y-auto">
                  <pre>{sampleInoSnippet}</pre>
                </div>
              </div>

              {/* Step by step flashing */}
              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 text-xs text-slate-300 space-y-2">
                <h4 className="font-bold text-white uppercase tracking-wider text-[11px]">
                  3. Setup and Flashing Steps:
                </h4>
                <ol className="list-decimal pl-5 space-y-1 text-slate-400">
                  <li>In Arduino IDE, select board: <span className="text-white font-mono">ESP32 Dev Module</span>.</li>
                  <li>Install library: <span className="text-brand-400 font-mono">ArduinoJson</span> by Benoit Blanchon.</li>
                  <li>Set your Wi-Fi SSID, Password, and your computer&apos;s Backend IP (e.g. <span className="text-white font-mono">http://192.168.1.100:5000</span>).</li>
                  <li>Click Upload and open Serial Monitor at 115200 baud to verify Wi-Fi and REST status.</li>
                  <li>Speak into the VC-02 microphone: commands are sent to <span className="text-emerald-400 font-mono">POST /api/device/voice-command</span> in real time!</li>
                </ol>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-xs transition-colors"
              >
                Close Guide
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
