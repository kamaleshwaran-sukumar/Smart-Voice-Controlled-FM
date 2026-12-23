# VoiceWave — ESP32 + VC-02 USB Serial & Backend Integration Guide

This guide details the complete USB Serial communication protocol, Web Serial API browser integration, backend REST API routing, and ESP32-WROOM-32 firmware configuration.

---

## 1. System Architecture

```
[ VC-02 Offline Voice Recognition Module ]
                   ↓ (UART @ 9600 Baud: GPIO 16/17)
         [ ESP32-WROOM-32 ]
                   ↓ (USB Serial @ 115200 Baud: Newline-Delimited JSON)
[ Browser Web Serial Bridge (navigator.serial @ http://localhost:5173) ]
                   ↓ (HTTP POST /api/device/voice-command)
      [ VoiceWave Backend Server (:5000) ]
                   ↓ (Server-Sent Events: /api/radio/events)
     [ VoiceWave Online FM Radio Player UI ]
```

---

## 2. Hardware Wiring

| VC-02 Pin | Direction | ESP32-WROOM-32 Pin | Function |
|---|---|---|---|
| **TX** | &rarr; | **GPIO 16 (RX2)** | VC-02 UART serial output to ESP32 |
| **RX** | &larr; | **GPIO 17 (TX2)** | ESP32 UART transmit to VC-02 |
| **VCC** | &larr; | **5V (or 3.3V)** | Power supply |
| **GND** | &harr; | **GND** | Common ground |
| **Micro-USB / Type-C** | &harr; | **Computer USB Port** | USB Serial communication @ 115200 Baud |

---

## 3. USB Serial Newline-Delimited JSON Protocol

Every message over USB Serial is a valid, single JSON object terminated by a newline (`\n`).

### Messages sent by ESP32 to Browser:
1. **Device Identification:**
   ```json
   {"type":"device_info","device":"ESP32-WROOM-32","device_id":"esp32-radio-01","baud":115200}
   ```
2. **Device Status:**
   ```json
   {"type":"status","connected":true,"voice_module":"connected","uptime":14}
   ```
3. **Recognized Voice Commands:**
   ```json
   {"type":"voice_command","device_id":"esp32-radio-01","command":"next_station","command_id":"esp32-1729875000-4821","timestamp":14250}
   ```
   ```json
   {"type":"voice_command","device_id":"esp32-radio-01","command":"volume_up","command_id":"esp32-1729875002-1922","timestamp":16250}
   ```
   ```json
   {"type":"voice_command","device_id":"esp32-radio-01","command":"radio_on","command_id":"esp32-1729875005-7811","timestamp":19250}
   ```
   ```json
   {"type":"voice_command","device_id":"esp32-radio-01","command":"radio_off","command_id":"esp32-1729875008-3312","timestamp":22250}
   ```
   ```json
   {"type":"voice_command","device_id":"esp32-radio-01","command":"previous_station","command_id":"esp32-1729875011-9014","timestamp":25250}
   ```
4. **Command Acknowledgement (from Website to ESP32):**
   ```json
   {"type":"command_ack","command":"next_station","success":true}
   ```

### Messages sent by Website to ESP32:
```json
{"type":"device_command","command":"next_station"}
```
```json
{"type":"device_command","command":"volume_up"}
```
```json
{"type":"device_command","command":"get_status"}
```

---

## 4. VC-02 Voice Command Code Reference

| VC-02 Trained Phrase | Raw Hex Code | Application Command | Action |
|---|---|---|---|
| *"Radio On"* | `0x01` | `radio_on` | Starts stream playback |
| *"Radio Off"* | `0x02` | `radio_off` | Stops / pauses stream |
| *"Pause Radio"* | `0x03` | `pause` | Pauses stream |
| *"Resume Radio"* | `0x04` | `play` | Resumes playback |
| *"Next Station"* | `0x05` | `next_station` | Switches to next station |
| *"Previous Station"* | `0x06` | `previous_station` | Switches to previous station |
| *"Change Channel"* | `0x07` | `next_station` | Cycles station |
| *"Play Tamil Radio"* | `0x08` | `play_tamil` | Tunes to top Tamil station |
| *"Play Hindi Radio"* | `0x09` | `play_hindi` | Tunes to top Hindi station |
| *"Play English Radio"*| `0x0A` | `play_english` | Tunes to English station |
| *"Volume Up"* | `0x0B` | `volume_up` | Increases volume by 10% |
| *"Volume Down"* | `0x0C` | `volume_down` | Decreases volume by 10% |
| *"Volume Maximum"* | `0x0D` | `set_volume_max` | Sets volume to 100% |
| *"Volume Minimum"* | `0x0E` | `set_volume_min` | Sets volume to 0% |
| *"Mute"* | `0x0F` | `mute` | Mutes audio |
| *"Unmute"* | `0x10` | `unmute` | Restores previous volume |
| *"Set Volume 50"* | `0x11` | `set_volume_50` | Sets volume to 50% |
| *"Warmer"* / *"Increase Temperature"* | `0x20` | `volume_up` | VC-02 factory command: increases volume by 10% |
| *"Colder"* / *"Cooler"* / *"Decrease Temperature"* | `0x21` | `volume_down` | VC-02 factory command: decreases volume by 10% |

---

## 5. Web Serial Browser Permission & Connection Steps

1. Plug the ESP32 into your computer using a data-capable USB cable.
2. Ensure you are using a Web Serial compatible desktop browser:
   - **Google Chrome** (v89+)
   - **Microsoft Edge** (v89+)
   - **Opera** (v75+)
3. Open the website: `http://localhost:5173/`.
4. Click **ESP32 Device** on the sidebar or open the slide-over panel.
5. In the **USB Serial Device Bridge** card, click **Connect ESP32 (USB)**.
6. The browser will present a native port picker dialog listing available COM ports (e.g., `Silicon Labs CP210x USB to UART Bridge` or `CH340` or `USB Serial Port`).
7. Select your ESP32's COM port and click **Connect**.
8. The status indicator turns green (**ESP32 CONNECTED**) and the serial console begins streaming incoming messages.

---

## 6. How Voice Commands Work End-to-End

1. User speaks: *"Next station"* into the VC-02 microphone.
2. The VC-02 offline neural network matches the phrase and sends byte `0x05` over UART to ESP32 GPIO 16.
3. The ESP32 maps `0x05` to `"next_station"` and writes:
   `{"type":"voice_command","device_id":"esp32-radio-01","command":"next_station","command_id":"esp32-12345-6789"}\n` over USB.
4. The browser's `usbSerialService` receives the serial line, decodes it, and sends HTTP POST to `http://localhost:5000/api/device/voice-command`.
5. The backend validates the command, updates `radioService` to the next station, and emits an SSE update.
6. The radio player in the browser updates the active station, displays the Dynamic Island toast HUD, and plays the audio stream.
7. The browser sends an acknowledgement back to the ESP32:
   `{"type":"device_command","command":"command_ack","success":true}\n`.

---

## 7. Testing Checklist

- [x] Backend server running on `http://localhost:5000`.
- [x] Website running on `http://localhost:5173`.
- [x] Browser detects `navigator.serial` capability.
- [x] "Connect ESP32 (USB)" triggers browser port selection dialog.
- [x] Device handshake `{"type":"device_info",...}` displays `ESP32-WROOM-32`.
- [x] USB disconnection automatically updates status to `DISCONNECTED`.
- [x] Voice command from USB serial automatically updates the FM Radio Player.
- [x] Website-to-device commands send JSON over USB and receive acknowledgements.
- [x] Deduplication protects against repeated identical commands within the 5-second window.
