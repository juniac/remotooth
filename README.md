# Remotooth

ESP32-based Bluetooth HID Bridge - Control any Bluetooth-enabled device from your computer using a virtual keyboard and trackpad.

## Overview

Remotooth is a hardware bridge solution that turns an ESP32 into a Bluetooth HID (Human Interface Device) peripheral. An Electron app on your computer sends keyboard and mouse commands over USB serial to the ESP32, which then transmits them wirelessly to your target device.

```
[Computer with Electron App] --USB Serial--> [ESP32] --Bluetooth--> [Target Device]
```

## Features

- **Virtual Keyboard**: Full QWERTY layout with modifier keys (Ctrl, Shift, Alt, Meta)
- **Virtual Trackpad**: Mouse movement with left/middle/right buttons and scroll
- **Cross-Platform**: Works on macOS, Windows, and Linux
- **Low Latency**: 115200 baud serial communication
- **Plug & Play**: No drivers required for the app

## Hardware Requirements

- **ESP32-WROOM-32** development board
- Computer with a USB port

## Software Requirements

- [mise](https://mise.jdx.dev/) (recommended) for automatic environment management
- Or manual installation of:
  - Python 3.12+
  - Node.js 18+
  - [pnpm](https://pnpm.io/)
- USB drivers for your ESP32 (CP2102 or CH340, often pre-installed)

## Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/juniac/remotooth.git
cd remotooth
```

### 2. Setup Development Environment (Recommended)

> For detailed firmware development setup, see [Firmware Development Setup](FIRMWARE-SETUP.md).

Using mise for automatic environment management:

```bash
# Install mise (if not already installed)
curl https://mise.run | sh

# Install Python, uv, and PlatformIO in project venv
mise install
mise run install

```

### 3. Build and Flash Firmware

```bash
cd firmware
# Install dependencies and build
pio run

# Flash to ESP32 (connect ESP32 via USB first)
pio run --target upload
```

The ESP32 will:

- Start advertising as "Remotooth" Bluetooth device
- LED (GPIO 2) will blink when advertising, solid when connected

### 4. Install and Run the Desktop App

```bash
cd desktop-app
pnpm install
pnpm run dev
```

### 5. Connect and Use

1. **Select Port**: In the app, select your ESP32's serial port (e.g., `/dev/cu.usbserial-0001` or `/dev/tty.usbserial-0001` (digits vary by device) on macOS or `COM*` on Windows)
2. **Connect**: Click "Connect" to establish USB serial connection
3. **Pair Bluetooth**: On your target device, pair with "Remotooth" via Bluetooth settings
4. **Control**: Use the virtual keyboard and trackpad to control the target device!

## Project Structure

```
remotooth/
├── firmware/          # ESP32 PlatformIO project
│   ├── platformio.ini
│   └── src/
│       └── main.cpp   # NimBLE HID + Serial parser
├── desktop-app/       # Electron + React app
│   ├── src/
│   │   ├── main/      # Main process (serial management)
│   │   ├── preload/   # IPC bridge
│   │   └── renderer/  # React components
│   └── package.json
└── protocol/
    └── SERIAL-SPEC.md # Serial protocol documentation
```

## Serial Protocol

Text-based, newline-terminated commands at 115200 baud. See `protocol/SERIAL-SPEC.md` for full details.

### Commands

**Keyboard (K)**: Send keystroke

```
K <modifiers> <key1> [key2] ... [key6]

Examples:
K 0 0x04           # Press 'a'
K 0x02 0x04        # Press Shift+A ('A')
K 0x01 0x04        # Press Ctrl+A
```

**Mouse (M)**: Send mouse input

```
M <buttons> <dx> <dy> <wheel>

Examples:
M 0 10 -5 0        # Move right 10, up 5
M 1 0 0 0          # Left click
M 2 0 0 0          # Right click
M 0 0 0 3          # Scroll up 3
```

**Release (R)**: Release all keys

```
R
```

**Status (S)**: Query connection status

```
S

Response:
STATUS:CONNECTED    # BLE connected to target
STATUS:ADVERTISING  # Waiting for BLE connection
```

### Responses

- `OK` - Command executed successfully
- `ERR:UNKNOWN_CMD` - Unknown command received
- `ERR:INVALID_PARAMS` - Invalid command parameters

### HID Keycodes

USB HID Usage Tables v1.4 keycodes are used:

- Letters a-z: 0x04-0x1D
- Numbers 0-9: 0x27-0x30
- Special keys: Enter (0x28), Space (0x2C), Backspace (0x2A), etc.

### Modifier Bitmask

| Bit | Value | Key                     |
| --- | ----- | ----------------------- |
| 0   | 0x01  | Left Ctrl               |
| 1   | 0x02  | Left Shift              |
| 2   | 0x04  | Left Alt                |
| 3   | 0x08  | Left GUI (Meta/Command) |
| 4   | 0x10  | Right Ctrl              |
| 5   | 0x20  | Right Shift             |
| 6   | 0x40  | Right Alt               |
| 7   | 0x80  | Right GUI               |

## Troubleshooting

### ESP32 Not Detected

**Problem**: ESP32 doesn't appear in serial port list

**Solutions**:

1. Install USB drivers:
   - **macOS**: Drivers usually included, or install [CP210x driver](https://www.silabs.com/developers/usb-to-uart-bridge-vcp-drivers)
   - **Windows**: Install CP210x or CH340 driver from manufacturer
   - **Linux**: Usually works out of the box
2. Try different USB cable (must be data cable, not charge-only)
3. Check ESP32 is powered on (LED should light up)

### Firmware Upload Fails

**Problem**: `pio run --target upload` fails

**Solutions**:

1. Hold BOOT button on ESP32 while uploading
2. Check USB cable connection
3. Verify correct port is selected in `platformio.ini`

### Bluetooth Pairing Fails

**Problem**: Target device can't find "Remotooth"

**Solutions**:

1. Ensure ESP32 LED is blinking (advertising mode)
2. Check target device Bluetooth is on and visible
3. Try removing existing "Remotooth" pairings and retry
4. Some devices require "keyboard pairing mode" - look for pairing prompts

### App Shows "Disconnected"

**Problem**: Can't connect to ESP32 serial port

**Solutions**:

1. Select correct port from dropdown
2. Check no other app is using the serial port
3. On macOS: may need to use `/dev/cu.*` instead of `/dev/tty.*`

## Architecture

### Hardware bridge

macOS and modern operating systems block software-only Bluetooth HID emulation for security reasons:

- macOS Catalina+ blocks IOBluetooth HID publishing
- CoreBluetooth disallows HID service UUID (0x1812)
- Linux BlueZ requires disabling input plugins system-wide

### Tech Stack

| Layer    | Stack                                                                   |
| -------- | ----------------------------------------------------------------------- |
| Firmware | ESP32, NimBLE-Arduino, BLE HID over GATT                                |
| App      | Electron, React 19, TypeScript, Vite, Tailwind CSS, Zustand, serialport |

## License

MIT

## Credits

- [NimBLE-Arduino](https://github.com/h2zero/NimBLE-Arduino)
- [serialport](https://serialport.io/)
- [USB HID Usage Tables v1.4](https://usb.org/document-library/hid-usage-tables-14)
