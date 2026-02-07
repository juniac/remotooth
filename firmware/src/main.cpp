#include <Arduino.h>
#include <NimBLEDevice.h>
#include <NimBLEHIDDevice.h>
#include <HIDTypes.h>
#include <Preferences.h>

#define LED_PIN 2
#define KEYBOARD_REPORT_ID 0x01
#define MOUSE_REPORT_ID 0x02

static NimBLEServer* pServer = nullptr;
static NimBLEHIDDevice* pHID = nullptr;
static NimBLECharacteristic* pKeyboardInput = nullptr;
static NimBLECharacteristic* pMouseInput = nullptr;
static bool deviceConnected = false;
static bool bleEnabled = false;

static Preferences preferences;
static char deviceName[30] = "Remotooth";

// HID Report Descriptor - binary protocol requires inline documentation for maintainability
static const uint8_t hidReportDescriptor[] = {
    // Keyboard (Report ID 1): 8 bytes [modifiers, reserved, key1-6]
    USAGE_PAGE(1),      0x01,       // Generic Desktop
    USAGE(1),           0x06,       // Keyboard
    COLLECTION(1),      0x01,       // Application
    REPORT_ID(1),       KEYBOARD_REPORT_ID,
    USAGE_PAGE(1),      0x07,       // Key Codes
    USAGE_MINIMUM(1),   0xE0,       // Left Control
    USAGE_MAXIMUM(1),   0xE7,       // Right GUI
    LOGICAL_MINIMUM(1), 0x00,
    LOGICAL_MAXIMUM(1), 0x01,
    REPORT_SIZE(1),     0x01,       // 1 bit per modifier
    REPORT_COUNT(1),    0x08,       // 8 modifiers
    HIDINPUT(1),        0x02,       // Data, Variable, Absolute
    REPORT_SIZE(1),     0x08,       // Reserved byte
    REPORT_COUNT(1),    0x01,
    HIDINPUT(1),        0x01,       // Constant
    USAGE_PAGE(1),      0x08,       // LEDs (output)
    USAGE_MINIMUM(1),   0x01,
    USAGE_MAXIMUM(1),   0x05,
    REPORT_SIZE(1),     0x01,
    REPORT_COUNT(1),    0x05,
    HIDOUTPUT(1),       0x02,
    REPORT_SIZE(1),     0x03,       // LED padding
    REPORT_COUNT(1),    0x01,
    HIDOUTPUT(1),       0x01,
    USAGE_PAGE(1),      0x07,       // Key codes (6 bytes)
    USAGE_MINIMUM(1),   0x00,
    USAGE_MAXIMUM(1),   0xFF,
    LOGICAL_MINIMUM(1), 0x00,
    LOGICAL_MAXIMUM(1), 0xFF,
    REPORT_SIZE(1),     0x08,
    REPORT_COUNT(1),    0x06,
    HIDINPUT(1),        0x00,       // Data, Array
    END_COLLECTION(0),

    // Mouse (Report ID 2): 4 bytes [buttons, x, y, wheel]
    USAGE_PAGE(1),      0x01,       // Generic Desktop
    USAGE(1),           0x02,       // Mouse
    COLLECTION(1),      0x01,       // Application
    REPORT_ID(1),       MOUSE_REPORT_ID,
    USAGE(1),           0x01,       // Pointer
    COLLECTION(1),      0x00,       // Physical
    USAGE_PAGE(1),      0x09,       // Buttons
    USAGE_MINIMUM(1),   0x01,
    USAGE_MAXIMUM(1),   0x03,
    LOGICAL_MINIMUM(1), 0x00,
    LOGICAL_MAXIMUM(1), 0x01,
    REPORT_SIZE(1),     0x01,
    REPORT_COUNT(1),    0x03,       // 3 buttons
    HIDINPUT(1),        0x02,
    REPORT_SIZE(1),     0x05,       // 5-bit padding
    REPORT_COUNT(1),    0x01,
    HIDINPUT(1),        0x01,
    USAGE_PAGE(1),      0x01,       // X, Y, Wheel
    USAGE(1),           0x30,       // X
    USAGE(1),           0x31,       // Y
    USAGE(1),           0x38,       // Wheel
    LOGICAL_MINIMUM(1), 0x81,       // -127
    LOGICAL_MAXIMUM(1), 0x7F,       // 127
    REPORT_SIZE(1),     0x08,
    REPORT_COUNT(1),    0x03,
    HIDINPUT(1),        0x06,       // Data, Variable, Relative
    END_COLLECTION(0),
    END_COLLECTION(0),
};

class ServerCallbacks : public NimBLEServerCallbacks {
    void onConnect(NimBLEServer* pServer) override {
        deviceConnected = true;
        digitalWrite(LED_PIN, HIGH);
        Serial.println("STATUS:CONNECTED");
    }

    void onDisconnect(NimBLEServer* pServer) override {
        deviceConnected = false;
        digitalWrite(LED_PIN, LOW);
        Serial.println("STATUS:DISCONNECTED");
        NimBLEDevice::startAdvertising();
    }

    void onAuthenticationComplete(ble_gap_conn_desc* desc) override {
        if (desc->sec_state.encrypted) {
            Serial.println("STATUS:PAIRED");
        } else {
            Serial.println("STATUS:PAIR_FAIL");
            pServer->disconnect(desc->conn_handle);
        }
    }
};

void sendKeyboardReport(uint8_t modifiers, uint8_t keys[6]) {
    if (!deviceConnected || pKeyboardInput == nullptr) {
        return;
    }
    
    uint8_t report[8] = {0};
    report[0] = modifiers;
    report[1] = 0x00;
    for (int i = 0; i < 6; i++) {
        report[2 + i] = keys[i];
    }
    
    pKeyboardInput->setValue(report, sizeof(report));
    pKeyboardInput->notify();
}

void sendMouseReport(uint8_t buttons, int8_t x, int8_t y, int8_t wheel) {
    if (!deviceConnected || pMouseInput == nullptr) {
        return;
    }
    
    uint8_t report[4] = {0};
    report[0] = buttons;
    report[1] = (uint8_t)x;
    report[2] = (uint8_t)y;
    report[3] = (uint8_t)wheel;
    
    pMouseInput->setValue(report, sizeof(report));
    pMouseInput->notify();
}

void releaseAll() {
    uint8_t keys[6] = {0};
    sendKeyboardReport(0, keys);
    sendMouseReport(0, 0, 0, 0);
}

bool isConnected() {
    return deviceConnected;
}

// Configures and starts BLE advertising from scratch.
// Must be called after pHID is initialized.
void configureAndStartAdvertising() {
    NimBLEAdvertising* pAdvertising = NimBLEDevice::getAdvertising();
    pAdvertising->reset();
    pAdvertising->setAppearance(HID_KEYBOARD);
    pAdvertising->addServiceUUID(pHID->hidService()->getUUID());
    pAdvertising->setScanResponse(true);
    pAdvertising->setMinPreferred(0x06);
    pAdvertising->setMaxPreferred(0x12);
    pAdvertising->start();
}

void initBLE() {
    // Allow NimBLE stack to fully shut down after deinit before reinitializing
    delay(200);
    NimBLEDevice::init(deviceName);
    NimBLEDevice::setPower(ESP_PWR_LVL_P9);

    // Security: bonding + Just Works pairing for HID encryption
    NimBLEDevice::setSecurityAuth(true, false, true);
    NimBLEDevice::setSecurityIOCap(BLE_HS_IO_NO_INPUT_OUTPUT);

    pServer = NimBLEDevice::createServer();
    pServer->setCallbacks(new ServerCallbacks());

    pHID = new NimBLEHIDDevice(pServer);
    pHID->manufacturer("Remotooth");
    pHID->pnp(0x02, 0x05AC, 0x820A, 0x0001);
    pHID->hidInfo(0x00, 0x01);
    pHID->reportMap((uint8_t*)hidReportDescriptor, sizeof(hidReportDescriptor));

    pKeyboardInput = pHID->inputReport(KEYBOARD_REPORT_ID);
    pMouseInput = pHID->inputReport(MOUSE_REPORT_ID);

    pHID->startServices();
    configureAndStartAdvertising();

    bleEnabled = true;
    Serial.println("BLE:ON");
}

void deinitBLE() {
    if (deviceConnected) {
        pServer->disconnect(pServer->getPeerInfo(0).getConnHandle());
        delay(100);
    }

    NimBLEDevice::deinit(true);

    pServer = nullptr;
    pHID = nullptr;
    pKeyboardInput = nullptr;
    pMouseInput = nullptr;
    deviceConnected = false;
    bleEnabled = false;
    digitalWrite(LED_PIN, LOW);

    Serial.println("BLE:OFF");
}

void setup() {
    Serial.begin(115200);
    delay(1000);
    Serial.println("Remotooth starting...");

    pinMode(LED_PIN, OUTPUT);
    digitalWrite(LED_PIN, LOW);

    delay(100);

    // Load saved device name from NVS, fall back to "Remotooth"
    preferences.begin("remotooth", true);
    String savedName = preferences.getString("devName", "Remotooth");
    preferences.end();
    strncpy(deviceName, savedName.c_str(), sizeof(deviceName) - 1);
    deviceName[sizeof(deviceName) - 1] = '\0';

    initBLE();

    Serial.println("Remotooth ready. Waiting for connection...");
}

String inputBuffer = "";

void processCommand(const String& command) {
    if (command.length() == 0) {
        return;
    }

    char cmd = command.charAt(0);

    switch (cmd) {
        case 'K': {
            int modifiers = 0;
            uint8_t keys[6] = {0, 0, 0, 0, 0, 0};
            int keyCount = 0;

            int parsed = sscanf(command.c_str(), "K %i %hhx %hhx %hhx %hhx %hhx %hhx",
                &modifiers,
                &keys[0], &keys[1], &keys[2],
                &keys[3], &keys[4], &keys[5]);

            if (parsed >= 2) {
                sendKeyboardReport((uint8_t)modifiers, keys);
                Serial.println("OK");
            } else {
                Serial.println("ERR:INVALID_PARAMS");
            }
            break;
        }

        case 'M': {
            int buttons = 0;
            int dx = 0, dy = 0, wheel = 0;

            int parsed = sscanf(command.c_str(), "M %i %i %i %i",
                &buttons, &dx, &dy, &wheel);

            if (parsed == 4) {
                sendMouseReport((uint8_t)buttons, (int8_t)dx, (int8_t)dy, (int8_t)wheel);
                Serial.println("OK");
            } else {
                Serial.println("ERR:INVALID_PARAMS");
            }
            break;
        }

        case 'R': {
            releaseAll();
            Serial.println("OK");
            break;
        }

        case 'S': {
            if (!bleEnabled) {
                Serial.println("STATUS:OFF");
            } else if (deviceConnected) {
                Serial.println("STATUS:CONNECTED");
            } else {
                Serial.println("STATUS:ADVERTISING");
            }
            break;
        }

        case 'T': {
            if (command.length() == 1) {
                // Query BLE state
                Serial.println(bleEnabled ? "BLE:ON" : "BLE:OFF");
            } else if (command.length() == 3 && command.charAt(1) == ' ') {
                char arg = command.charAt(2);
                if (arg == '1' && !bleEnabled) {
                    initBLE();
                    Serial.println("OK");
                } else if (arg == '0' && bleEnabled) {
                    deinitBLE();
                    Serial.println("OK");
                } else if ((arg == '1' && bleEnabled) || (arg == '0' && !bleEnabled)) {
                    // Already in requested state
                    Serial.println("OK");
                } else {
                    Serial.println("ERR:INVALID_PARAMS");
                }
            } else {
                Serial.println("ERR:INVALID_PARAMS");
            }
            break;
        }

        case 'N': {
            if (command.length() == 1) {
                // Query current name
                Serial.print("NAME:");
                Serial.println(deviceName);
            } else if (command.charAt(1) == ' ' && command.length() > 2) {
                // Set new name
                String newName = command.substring(2);
                if (newName.length() > 29) {
                    Serial.println("ERR:INVALID_PARAMS");
                    break;
                }

                strncpy(deviceName, newName.c_str(), sizeof(deviceName) - 1);
                deviceName[sizeof(deviceName) - 1] = '\0';

                preferences.begin("remotooth", false);
                preferences.putString("devName", deviceName);
                preferences.end();

                // Full BLE reinit with new random address so cached-name
                // clients (iOS, Windows) see this as a fresh device
                deinitBLE();
                NimBLEDevice::deleteAllBonds();
                initBLE();

                Serial.println("OK");
            } else {
                Serial.println("ERR:INVALID_PARAMS");
            }
            break;
        }

        case 'B': {
            // Delete all bonding info and restart advertising
            NimBLEDevice::deleteAllBonds();

            if (deviceConnected) {
                pServer->disconnect(pServer->getPeerInfo(0).getConnHandle());
            }

            NimBLEDevice::getAdvertising()->stop();
            configureAndStartAdvertising();

            Serial.println("OK");
            break;
        }

        default: {
            Serial.println("ERR:UNKNOWN_CMD");
            break;
        }
    }
}

void loop() {
    while (Serial.available() > 0) {
        char c = Serial.read();

        if (c == '\n' || c == '\r') {
            if (inputBuffer.length() > 0) {
                processCommand(inputBuffer);
                inputBuffer = "";
            }
        } else {
            inputBuffer += c;
            if (inputBuffer.length() > 64) {
                inputBuffer = "";
            }
        }
    }

    delay(1);
}
