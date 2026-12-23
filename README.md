# VoiceWave — AI Voice-Controlled Online FM Radio

> **Apple Music-inspired music streaming application** featuring real online internet radio playback, **ESP32-WROOM-32** hardware bridge, and **VC-02 offline voice recognition** control.

![VoiceWave Cover](https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&auto=format&fit=crop&q=80)

---

## 🎧 Key Features

### 1. Apple Music-Inspired Design System
- **Dark Premium Interface**: Deep charcoal and near-black surfaces (`#07070a`, `#0c0c12`, `#13131c`).
- **Liquid Glass & Glassmorphism**: Frosted translucent floating panels with backdrop blur (`backdrop-blur-2xl`).
- **Apple Music Red Accent**: Vibrant crimson `#FA2D48` paired with violet and deep dark gradients.
- **Dynamic Now-Playing Visualizer**: Fullscreen Apple Music-style expanded player with multi-band frequency spectrum and ambient blur.
- **Micro-Interactions**: Framer Motion transitions, responsive hover glows, and volume slider animations.

### 2. Live Internet Radio Streaming
- Real, legitimate internet radio streams across:
  - **Tamil Radio** (IBC Tamil, Radio City Tamil, Sun FM, A9 Kollywood)
  - **Hindi & Bollywood** (Radio City Hindi, Mirchi Top 20, Bollywood Retro Gold)
  - **English & International** (SomaFM Groove Salad, SomaFM Secret Agent, DEF CON Radio, BBC World Service, KEXP Seattle 90.3, Radio Swiss Classic, Jazz Universe, Ibiza Sunset Chillout, Bhakti Sagar Divine Waves)
- Reliable HTML5 Audio engine with automatic stream recovery, buffer recovery, and fallback streams.
- Full volume management (0–100%), mute/unmute, and local browser persistence.

### 3. VC-02 Offline Voice Recognition & ESP32-WROOM-32 Bridge
- **True End-to-End Voice Control Architecture**:
  ```
  VC-02 Microphone
        ↓
  VC-02 NPU (Offline Voice Recognition)
        ↓
  ESP32 UART (HardwareSerial2: GPIO 16/17 @ 9600 Baud)
        ↓
  ESP32 Wi-Fi WebSocket Server (Port 81)
        ↓
  VoiceWave Web Application (ws://<ESP32_IP>:81)
        ↓
  Radio Player Engine & Speech Confirmation
  ```
- **Voice Commands Supported**:
  - **Playback**: *"Radio On"*, *"Radio Off"*, *"Pause Radio"*, *"Resume Radio"*
  - **Station Switching**: *"Next Station"*, *"Previous Station"*, *"Change Channel"*, *"Play Tamil Radio"*, *"Play Hindi Radio"*, *"Play English Radio"*
  - **Volume Control**: *"Volume Up"*, *"Volume Down"*, *"Volume Maximum"*, *"Volume Minimum"*, *"Mute"*, *"Unmute"*, *"Set Volume 50"*
  - **Favorites**: *"Add Favorite"*, *"Remove Favorite"*, *"Play Favorites"*
  - **Status**: *"Current Station"*, *"Current Volume"*, *"Device Status"*
- **Hardware vs Demo Mode**:
  - Dedicated **Demo Simulator Mode** with zero fake connected states—allows full testing and previewing of voice commands even before flashing an ESP32.
  - Dedicated **Real Hardware Mode** connecting over genuine WebSockets to the ESP32.
- **Dynamic Island Toast**:
  - Floating pill overlay displaying recognized commands and audible speech synthesis confirmations.

### 4. Custom Stations & Settings
- Search by station name, genre, country, or language.
- Add your own custom Icecast, MP3, or AAC streams in Settings.
- Manage favorites and recently played playlists.

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v18 or higher)
- npm or pnpm

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```
Open your browser to `http://localhost:5173/` (or the port displayed in your terminal).

### 3. Production Build
```bash
npm run build
```

---

## 🔌 Hardware Setup (ESP32 + VC-02)

1. Open `esp32_firmware/VoiceWave_ESP32.ino` in Arduino IDE.
2. Wire the VC-02 to ESP32:
   - **VC-02 TX &rarr; ESP32 GPIO 16 (RX2)**
   - **VC-02 RX &rarr; ESP32 GPIO 17 (TX2)**
   - **VC-02 VCC &rarr; 5V**
   - **VC-02 GND &rarr; GND**
3. Enter your Wi-Fi SSID and Password in `VoiceWave_ESP32.ino`.
4. Upload to your **ESP32-WROOM-32** and check the Serial Monitor at `115200` baud for the assigned IP address.
5. In VoiceWave, open the **ESP32 Device** tab, enter `ws://<ESP32_IP>:81`, and click **Connect**.

Detailed instructions and the full command mapping are available in [`esp32_firmware/README.md`](file:///c:/Users/waran/OneDrive/Documents/FMRADIO/esp32_firmware/README.md).

---

## 🛠️ Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons.
- **Audio**: HTML5 Audio API, Web Audio API (AnalyserNode & FFT).
- **Communication**: Native WebSocket client, Web Speech API (TTS & SpeechRecognition).
- **Microcontroller**: ESP32-WROOM-32, HardwareSerial2, `WebSocketsServer` by Markus Sattler, `ArduinoJson`.
- **Voice Module**: VC-02 Offline Speech Recognition Module.

---

## 📄 License
MIT License. Built for VoiceWave AI Voice Radio.
