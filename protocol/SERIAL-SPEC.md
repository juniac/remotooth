# Remotooth Serial Protocol Specification

## Overview

This document defines the serial communication protocol between the Electron application and the ESP32 firmware for the Remotooth project.

**Baud Rate:** 115200  
**Format:** Text-based commands ending with newline (`\n`)  
**Encoding:** ASCII  
**Flow Control:** None

---

## Commands

### Keyboard Command (K)

Sends keyboard input with optional modifiers and up to 6 simultaneous key presses.

**Format:**
```
K <modifiers> <key1> [key2] [key3] [key4] [key5] [key6]\n
```

**Parameters:**
- `<modifiers>`: 8-bit bitmask for modifier keys (see Modifier Bitmask table)
- `<key1>` to `<key6>`: HID keycodes in hexadecimal (0x00-0xFF)

**Examples:**
```
K 0 0x04           # Press 'a' (no modifiers)
K 1 0x04           # Press 'Ctrl+a'
K 2 0x04           # Press 'Shift+a'
K 3 0x04           # Press 'Ctrl+Shift+a'
K 0 0x04 0x05 0x06 # Press 'a', 'b', 'c' simultaneously
```

---

### Mouse Command (M)

Sends mouse movement and button state.

**Format:**
```
M <buttons> <dx> <dy> <wheel>\n
```

**Parameters:**
- `<buttons>`: 8-bit bitmask for mouse buttons
  - Bit 0 (0x01): Left button
  - Bit 1 (0x02): Right button
  - Bit 2 (0x04): Middle button
  - Bits 3-7: Reserved
- `<dx>`: Signed integer (-127 to 127) for horizontal movement
- `<dy>`: Signed integer (-127 to 127) for vertical movement
- `<wheel>`: Signed integer (-127 to 127) for scroll wheel

**Examples:**
```
M 0 10 -5 0        # Move right 10, up 5 (no buttons)
M 1 0 0 0          # Press left button
M 2 0 0 0          # Press right button
M 3 0 0 0          # Press left and right buttons
M 0 0 0 3          # Scroll down 3 clicks
```

---

### Release Command (R)

Releases all currently pressed keys and mouse buttons.

**Format:**
```
R\n
```

**Effect:**
- All keyboard keys are released
- All mouse buttons are released
- Mouse position remains unchanged

**Example:**
```
R                  # Release all keys and buttons
```

---

### Status Command (S)

Requests the current connection status from the ESP32.

**Format:**
```
S\n
```

**Response:** See Response Formats section

---

### Device Name Command (N)

Sets or queries the BLE device name. The name is persisted to NVS and survives reboots.

**Query Format:**
```
N\n
```

**Response:** `NAME:<current_name>`

**Set Format:**
```
N <device_name>\n
```

**Parameters:**
- `<device_name>`: 1-29 character ASCII string (BLE name length limit)

**Response:** `OK` on success, `ERR:INVALID_PARAMS` if empty or exceeds 29 characters

**Notes:**
- Name change triggers a full BLE reinit: disconnect, delete all bonds, generate new random MAC address, restart advertising
- This ensures clients that cache by BD_ADDR (iOS, Windows) see the new name immediately
- All existing pairings are cleared as a side effect

**Examples:**
```
N                  # Query current name → NAME:Remotooth
N MyKeyboard       # Set name to "MyKeyboard" → OK
N                  # Query again → NAME:MyKeyboard
```

---

### Bond Reset Command (B)

Deletes all BLE bonding information, disconnects any connected device, and restarts advertising. Use this to resolve pairing issues or stale connection state.

**Format:**
```
B\n
```

**Response:** `OK`

**Effect:**
- All stored bonding/pairing data is deleted
- Any connected device is disconnected
- BLE advertising restarts with fresh state

**Example:**
```
B                  # Reset all pairings → OK
```

---

### BLE Toggle Command (T)

Turns BLE on or off, or queries the current BLE state. When BLE is turned off, the NimBLE stack is fully deinitialized and all connections are dropped. Turning it back on reinitializes BLE from scratch.

**Query Format:**
```
T\n
```

**Response:** `BLE:ON` or `BLE:OFF`

**Set Format:**
```
T <state>\n
```

**Parameters:**
- `<state>`: `1` to enable BLE, `0` to disable BLE

**Response:** `OK` on success, `ERR:INVALID_PARAMS` if invalid argument

**Effect (T 0):**
- Any connected BLE device is disconnected
- NimBLE stack is fully deinitialized (frees memory)
- LED turns off

**Effect (T 1):**
- NimBLE stack is reinitialized with current device name
- HID services are recreated and advertising starts

**Examples:**
```
T                  # Query state → BLE:ON
T 0                # Disable BLE → OK
T                  # Query state → BLE:OFF
T 1                # Enable BLE → OK
```

---

## Modifier Bitmask

The modifier byte uses the following bitmask for keyboard commands:

| Bit | Value | Modifier Key |
|-----|-------|--------------|
| 0 | 0x01 | Left Ctrl |
| 1 | 0x02 | Left Shift |
| 2 | 0x04 | Left Alt |
| 3 | 0x08 | Left GUI (Windows/Command) |
| 4 | 0x10 | Right Ctrl |
| 5 | 0x20 | Right Shift |
| 6 | 0x40 | Right Alt |
| 7 | 0x80 | Right GUI (Windows/Command) |

**Examples:**
```
0x00 = No modifiers
0x01 = Left Ctrl
0x02 = Left Shift
0x03 = Left Ctrl + Left Shift
0x08 = Left GUI
0x09 = Left Ctrl + Left GUI
```

---

## HID Keycodes

Standard USB HID keycodes used in keyboard commands:

| Key | Code | Key | Code | Key | Code |
|-----|------|-----|------|-----|------|
| a | 0x04 | b | 0x05 | c | 0x06 |
| d | 0x07 | e | 0x08 | f | 0x09 |
| g | 0x0A | h | 0x0B | i | 0x0C |
| j | 0x0D | k | 0x0E | l | 0x0F |
| m | 0x10 | n | 0x11 | o | 0x12 |
| p | 0x13 | q | 0x14 | r | 0x15 |
| s | 0x16 | t | 0x17 | u | 0x18 |
| v | 0x19 | w | 0x1A | x | 0x1B |
| y | 0x1C | z | 0x1D | 1 | 0x1E |
| 2 | 0x1F | 3 | 0x20 | 4 | 0x21 |
| 5 | 0x22 | 6 | 0x23 | 7 | 0x24 |
| 8 | 0x25 | 9 | 0x26 | 0 | 0x27 |
| Return | 0x28 | Escape | 0x29 | Backspace | 0x2A |
| Tab | 0x2B | Space | 0x2C | Minus | 0x2D |
| Equals | 0x2E | LeftBracket | 0x2F | RightBracket | 0x30 |
| Backslash | 0x31 | Semicolon | 0x33 | Apostrophe | 0x34 |
| Grave | 0x35 | Comma | 0x36 | Period | 0x37 |
| Slash | 0x38 | CapsLock | 0x39 | F1 | 0x3A |
| F2 | 0x3B | F3 | 0x3C | F4 | 0x3D |
| F5 | 0x3E | F6 | 0x3F | F7 | 0x40 |
| F8 | 0x41 | F9 | 0x42 | F10 | 0x43 |
| F11 | 0x44 | F12 | 0x45 | PrintScreen | 0x46 |
| ScrollLock | 0x47 | Pause | 0x48 | Insert | 0x49 |
| Home | 0x4A | PageUp | 0x4B | Delete | 0x4C |
| End | 0x4D | PageDown | 0x4E | RightArrow | 0x4F |
| LeftArrow | 0x50 | DownArrow | 0x51 | UpArrow | 0x52 |
| NumLock | 0x53 | KPDivide | 0x54 | KPMultiply | 0x55 |
| KPMinus | 0x56 | KPPlus | 0x57 | KPEnter | 0x58 |
| KP1 | 0x59 | KP2 | 0x5A | KP3 | 0x5B |
| KP4 | 0x5C | KP5 | 0x5D | KP6 | 0x5E |
| KP7 | 0x5F | KP8 | 0x60 | KP9 | 0x61 |
| KP0 | 0x62 | KPPeriod | 0x63 | Application | 0x65 |
| Power | 0x66 | KPEquals | 0x67 | F13 | 0x68 |
| F14 | 0x69 | F15 | 0x6A | F16 | 0x6B |
| F17 | 0x6C | F18 | 0x6D | F19 | 0x6E |
| F20 | 0x6F | F21 | 0x70 | F22 | 0x71 |
| F23 | 0x72 | F24 | 0x73 |

---

## Response Formats

The ESP32 responds to commands with status messages:

### Success Response
```
OK\n
```
Indicates the command was received and processed successfully.

### Error Response
```
ERR:<error_code>\n
```

**Error Codes:**
- `UNKNOWN_CMD`: Unknown or malformed command
- `INVALID_ARGS`: Invalid arguments for the command
- `BUFFER_FULL`: Command buffer is full, try again
- `DEVICE_ERROR`: Hardware error on ESP32

**Examples:**
```
ERR:UNKNOWN_CMD
ERR:INVALID_ARGS
ERR:BUFFER_FULL
```

### Name Response
```
NAME:<device_name>\n
```

Returned in response to a name query (`N` with no arguments).

**Example:**
```
NAME:Remotooth
NAME:MyKeyboard
```

### Status Response
```
STATUS:<state>\n
```

**States:**
- `CONNECTED`: BLE client is connected
- `ADVERTISING`: BLE is on and advertising, not yet connected
- `DISCONNECTED`: BLE client disconnected, returning to advertising
- `PAIRED`: BLE pairing/authentication completed successfully
- `PAIR_FAIL`: BLE pairing/authentication failed, client disconnected
- `OFF`: BLE is disabled (via `T 0`)

**Examples:**
```
STATUS:CONNECTED
STATUS:PAIRED
STATUS:PAIR_FAIL
STATUS:DISCONNECTED
STATUS:ADVERTISING
STATUS:OFF
```

---

## Protocol Rules

1. **Command Termination:** All commands must end with a newline character (`\n`)
2. **Case Sensitivity:** Commands are case-sensitive (uppercase only)
3. **Whitespace:** Single space separates command and parameters
4. **Timeout:** If no response is received within 1000ms, the command should be retried
5. **Buffer Size:** Maximum 64 bytes per command
6. **Key Repeat:** The Electron app is responsible for implementing key repeat logic
7. **Mouse Acceleration:** The Electron app should handle mouse acceleration if desired

---

## Implementation Notes

### Electron Application
- Serialize keyboard and mouse events into protocol commands
- Handle response messages from ESP32
- Implement timeout and retry logic
- Maintain connection state

### ESP32 Firmware
- Parse incoming commands
- Validate command format and arguments
- Execute HID keyboard/mouse operations
- Send appropriate response messages
- Handle buffer overflow gracefully

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-02-05 | Initial specification |
