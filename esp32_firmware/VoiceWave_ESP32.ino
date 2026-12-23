/*
 * ==============================================================================
 * VOICEWAVE — ESP32-WROOM-32 & VC-02 USB SERIAL & REST RADIO FIRMWARE
 * ==============================================================================
 * 
 * Hardware Architecture:
 *   [ VC-02 Offline Voice Module ]
 *                | (UART @ 9600 Baud: GPIO 16/17)
 *                v
 *      [ ESP32-WROOM-32 ]
 *                | (USB Serial @ 115200 Baud: Newline-Delimited JSON)
 *                v
 *   [ Computer Web Browser (Web Serial API) ]
 *                | (HTTP POST /api/device/voice-command)
 *                v
 *      [ VoiceWave Backend & FM Radio Player ]
 * 
 * Physical Wiring:
 *   - VC-02 TX  ->  ESP32 GPIO 16 (RX2)
 *   - VC-02 RX  ->  ESP32 GPIO 17 (TX2)
 *   - VC-02 VCC ->  ESP32 5V (or 3.3V)
 *   - VC-02 GND ->  ESP32 GND
 *   - ESP32 USB ->  Computer USB Port
 * 
 * Required Libraries:
 *   - "ArduinoJson" (v6 or v7) by Benoit Blanchon (install in Arduino Library Manager)
 * 
 * Communication Protocol (USB Serial @ 115200 Baud):
 *   Every message is a single valid JSON object terminated with '\n'.
 * ==============================================================================
 */

#include <ArduinoJson.h>

// ======================== HARDWARE CONFIGURATION ========================
#define USB_SERIAL_BAUD_RATE 115200
#define STATUS_LED_PIN 2        // Built-in blue LED on most ESP32 boards

// VC-02 Offline Voice Module UART Pins
#define VC02_RX_PIN 16         // ESP32 GPIO 16 (RX2) connects to VC-02 TX
#define VC02_TX_PIN 17         // ESP32 GPIO 17 (TX2) connects to VC-02 RX
#define VC02_BAUD_RATE 9600     // Default VC-02 UART baud rate

HardwareSerial VC02Serial(2);

const char* DEVICE_NAME = "ESP32-WROOM-32";
const char* DEVICE_ID   = "esp32-radio-01";

// VC-02 Recognition Hex Code to Application Command Mapping
struct CommandMapping {
  uint8_t rawCode;
  const char* commandName;
};

const CommandMapping COMMAND_MAP[] = {
  { 0x01, "play" },             // Voice: "Radio on" / "Start radio" / "Play"
  { 0x02, "stop" },             // Voice: "Radio off" / "Stop radio" / "Stop"
  { 0x03, "pause" },            // Voice: "Pause radio" / "Pause"
  { 0x04, "play" },             // Voice: "Resume radio" / "Resume" / "Play"
  { 0x05, "next_station" },
  { 0x06, "previous_station" },
  { 0x07, "next_station" },
  { 0x08, "play_tamil" },
  { 0x09, "play_hindi" },
  { 0x0A, "play_english" },
  { 0x0B, "volume_up" },
  { 0x0C, "volume_down" },
  { 0x0D, "set_volume_max" },
  { 0x0E, "set_volume_min" },
  { 0x0F, "mute" },
  { 0x10, "unmute" },
  { 0x11, "set_volume_50" },
  // VC-02 Factory / Climate & Appliance Commands:
  { 0x20, "volume_up" },        // Voice: "Warmer" / "Increase temperature" (ACTmpInc)
  { 0x21, "volume_down" },      // Voice: "Colder" / "Cooler" / "Decrease temperature" (ACTmpDec)
  { 0x29, "play" },             // Voice: "Cold light on" / "Turn on" (ColdOn)
  { 0x2A, "stop" },             // Voice: "Cold light off" / "Turn off" (ColdOff)
  { 0x2B, "play" },             // Voice: "Warm light on" (WarmOn)
  { 0x2C, "stop" }              // Voice: "Warm light off" (WarmOff)
};
const size_t NUM_COMMANDS = sizeof(COMMAND_MAP) / sizeof(COMMAND_MAP[0]);

// Buffer for incoming serial data from computer over USB
String usbSerialBuffer = "";
// Buffer for text string commands from VC-02
String vc02TextBuffer = "";
// Packet parsing for VC-02 5-byte protocol frame: 0x5A [CMD] [DATA1] [DATA2] [CHKSUM]
uint8_t vc02Packet[8];
uint8_t vc02PacketIndex = 0;

// Forward declarations
void processVc02Byte(uint8_t rawByte);
void processVc02String(const String& str);
void sendVoiceCommand(const char* commandName);
void processUsbCommand(const String& jsonString);
void sendDeviceInfo();
void sendStatus();

// ======================== SETUP ========================
void setup() {
  // Initialize USB Serial for PC communication
  Serial.begin(USB_SERIAL_BAUD_RATE);
  pinMode(STATUS_LED_PIN, OUTPUT);
  digitalWrite(STATUS_LED_PIN, HIGH);

  // Initialize VC-02 HardwareSerial on pins 16 & 17
  VC02Serial.begin(VC02_BAUD_RATE, SERIAL_8N1, VC02_RX_PIN, VC02_TX_PIN);

  delay(600);

  // Send initial device identification and status over USB
  sendDeviceInfo();
  sendStatus();
}

// ======================== MAIN LOOP ========================
void loop() {
  // 1. Check for incoming data from VC-02 Offline Voice Recognition Module
  while (VC02Serial.available()) {
    uint8_t b = (uint8_t)VC02Serial.read();

    // Protocol Frame Handler: VC-02 frames often begin with 0x5A (5-byte packet)
    if (b == 0x5A) {
      vc02PacketIndex = 0;
      vc02Packet[vc02PacketIndex++] = b;
    } else if (vc02PacketIndex > 0 && vc02PacketIndex < 5) {
      vc02Packet[vc02PacketIndex++] = b;
      if (vc02PacketIndex == 5) {
        // Full packet received: byte 1 contains the command byte
        uint8_t cmdCode = vc02Packet[1];
        processVc02Byte(cmdCode);
        vc02PacketIndex = 0;
      }
    } else {
      vc02PacketIndex = 0;
      // Single-byte hex check
      processVc02Byte(b);
    }

    // Also support VC-02 text string outputs (e.g. "warmer\n", "colder\n", "ACTmpInc\n")
    if (b == '\n' || b == '\r') {
      vc02TextBuffer.trim();
      if (vc02TextBuffer.length() > 0) {
        processVc02String(vc02TextBuffer);
        vc02TextBuffer = "";
      }
    } else if (b >= 32 && b <= 126) {
      if (vc02TextBuffer.length() < 64) {
        vc02TextBuffer += (char)b;
      }
    }
  }

  // 2. Check for incoming commands from Website over USB Serial
  while (Serial.available()) {
    char c = (char)Serial.read();
    if (c == '\n') {
      usbSerialBuffer.trim();
      if (usbSerialBuffer.length() > 0) {
        processUsbCommand(usbSerialBuffer);
      }
      usbSerialBuffer = "";
    } else {
      usbSerialBuffer += c;
    }
  }
}

// ======================== VC-02 VOICE COMMAND PROCESSING ========================
void sendVoiceCommand(const char* commandName) {
  // Generate unique command ID with timestamp
  String uniqueCmdId = String("esp32-") + String(millis()) + "-" + String(random(1000, 9999));

  // Build Newline-Delimited JSON message for USB Serial
  StaticJsonDocument<256> doc;
  doc["type"] = "voice_command";
  doc["device_id"] = DEVICE_ID;
  doc["command"] = commandName;
  doc["command_id"] = uniqueCmdId;
  doc["timestamp"] = millis();

  // Send single JSON line terminated by newline
  serializeJson(doc, Serial);
  Serial.println(); // newline delimiter

  // Blink status LED on recognized voice command
  digitalWrite(STATUS_LED_PIN, LOW);
  delay(80);
  digitalWrite(STATUS_LED_PIN, HIGH);
}

void processVc02Byte(uint8_t rawByte) {
  // Look up mapped command
  for (size_t i = 0; i < NUM_COMMANDS; i++) {
    if (COMMAND_MAP[i].rawCode == rawByte) {
      sendVoiceCommand(COMMAND_MAP[i].commandName);
      return;
    }
  }
}

void processVc02String(const String& str) {
  String lower = str;
  lower.toLowerCase();

  if (lower == "warmer" || lower == "warm" || lower == "actmpinc" || lower == "temp_up") {
    sendVoiceCommand("volume_up");
  } else if (lower == "colder" || lower == "cold" || lower == "cooler" || lower == "actmpdec" || lower == "temp_down") {
    sendVoiceCommand("volume_down");
  } else if (lower == "play" || lower == "radio_on" || lower == "resume" || lower == "coldon" || lower == "warmon") {
    sendVoiceCommand("play");
  } else if (lower == "stop" || lower == "radio_off" || lower == "pause" || lower == "coldoff" || lower == "warmoff") {
    sendVoiceCommand("stop");
  } else if (lower == "next" || lower == "next_station") {
    sendVoiceCommand("next_station");
  } else if (lower == "prev" || lower == "previous" || lower == "previous_station") {
    sendVoiceCommand("previous_station");
  } else if (lower == "vol_up" || lower == "volume_up" || lower == "louder") {
    sendVoiceCommand("volume_up");
  } else if (lower == "vol_down" || lower == "volume_down" || lower == "softer") {
    sendVoiceCommand("volume_down");
  } else if (lower == "mute") {
    sendVoiceCommand("mute");
  } else if (lower == "unmute") {
    sendVoiceCommand("unmute");
  }
}

// ======================== PROCESS INCOMING USB COMMANDS FROM WEBSITE ========================
void processUsbCommand(const String& jsonString) {
  StaticJsonDocument<512> doc;
  DeserializationError error = deserializeJson(doc, jsonString);

  if (error) {
    StaticJsonDocument<128> errDoc;
    errDoc["type"] = "error";
    errDoc["message"] = "Invalid JSON received";
    serializeJson(errDoc, Serial);
    Serial.println();
    return;
  }

  const char* msgType = doc["type"];

  if (msgType && strcmp(msgType, "device_command") == 0) {
    const char* command = doc["command"];

    if (command) {
      // Execute command or update internal state
      if (strcmp(command, "get_status") == 0) {
        sendDeviceInfo();
        sendStatus();
        return;
      }

      // Send Acknowledgement back to Website
      StaticJsonDocument<128> ackDoc;
      ackDoc["type"] = "command_ack";
      ackDoc["command"] = command;
      ackDoc["success"] = true;
      serializeJson(ackDoc, Serial);
      Serial.println();

      // Quick LED flash
      digitalWrite(STATUS_LED_PIN, LOW);
      delay(40);
      digitalWrite(STATUS_LED_PIN, HIGH);
    }
  }
}

// ======================== DEVICE INFO & STATUS HANDSHAKE ========================
void sendDeviceInfo() {
  StaticJsonDocument<192> doc;
  doc["type"] = "device_info";
  doc["device"] = DEVICE_NAME;
  doc["device_id"] = DEVICE_ID;
  doc["baud"] = USB_SERIAL_BAUD_RATE;
  serializeJson(doc, Serial);
  Serial.println();
}

void sendStatus() {
  StaticJsonDocument<192> doc;
  doc["type"] = "status";
  doc["connected"] = true;
  doc["voice_module"] = "connected";
  doc["uptime"] = millis() / 1000;
  serializeJson(doc, Serial);
  Serial.println();
}
