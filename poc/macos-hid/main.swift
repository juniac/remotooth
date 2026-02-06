import Foundation
import IOBluetooth

// ------------------------------------------------------------------------------------------------
//  Constants & Helper Extensions
// ------------------------------------------------------------------------------------------------

// Standard Bluetooth HID PSMs (Protocol/Service Multiplexers)
let kPSMHIDControl: BluetoothL2CAPPSM = 0x11
let kPSMHIDInterrupt: BluetoothL2CAPPSM = 0x13

// Helpers for dictionary construction
extension Dictionary {
    mutating func merge(dict: [Key: Value]) {
        for (k, v) in dict { updateValue(v, forKey: k) }
    }
}

// ------------------------------------------------------------------------------------------------
//  HID SDP Record Construction
// ------------------------------------------------------------------------------------------------

func createHIDSDPRecord() -> [String: Any]? {
    let serviceClassID = IOBluetoothSDPUUID(uuid16: 0x1124) // HID Service
    let protocolDescriptorList = [
        [IOBluetoothSDPUUID(uuid16: 0x0100), IOBluetoothSDPUUID(uuid16: 0x0011)], // L2CAP, PSM 0x11 (Control)
        [IOBluetoothSDPUUID(uuid16: 0x0011)] // HID Protocol
    ]
    
    // Additional Protocol Descriptor List for Interrupt Channel
    let additionalProtocolDescriptorList = [
        [
            [IOBluetoothSDPUUID(uuid16: 0x0100), IOBluetoothSDPUUID(uuid16: 0x0013)], // L2CAP, PSM 0x13 (Interrupt)
            [IOBluetoothSDPUUID(uuid16: 0x0011)] // HID Protocol
        ]
    ]

    let profileDescriptorList = [
        [IOBluetoothSDPUUID(uuid16: 0x1124), UInt16(0x0101)] // HID Profile v1.1
    ]
    
    // HID Descriptor List (The "Report Descriptor")
    // This is a minimal Keyboard + Mouse descriptor
    let hidDescriptor: [UInt8] = [
        0x05, 0x01, // Usage Page (Generic Desktop)
        0x09, 0x06, // Usage (Keyboard)
        0xA1, 0x01, // Collection (Application)
        0x05, 0x07, //   Usage Page (Key Codes)
        0x19, 0xE0, //   Usage Min (224)
        0x29, 0xE7, //   Usage Max (231)
        0x15, 0x00, //   Logical Min (0)
        0x25, 0x01, //   Logical Max (1)
        0x75, 0x01, //   Report Size (1)
        0x95, 0x08, //   Report Count (8)
        0x81, 0x02, //   Input (Data, Variable, Absolute) - Modifier byte
        0x95, 0x01, //   Report Count (1)
        0x75, 0x08, //   Report Size (8)
        0x81, 0x01, //   Input (Constant) - Reserved byte
        0x95, 0x05, //   Report Count (5)
        0x75, 0x01, //   Report Size (1)
        0x05, 0x08, //   Usage Page (LEDs)
        0x19, 0x01, //   Usage Min (1)
        0x29, 0x05, //   Usage Max (5)
        0x91, 0x02, //   Output (Data, Variable, Absolute) - LEDs
        0x95, 0x01, //   Report Count (1)
        0x75, 0x03, //   Report Size (3)
        0x91, 0x01, //   Output (Constant) - Padding
        0x95, 0x06, //   Report Count (6)
        0x75, 0x08, //   Report Size (8)
        0x15, 0x00, //   Logical Min (0)
        0x25, 0x65, //   Logical Max (101)
        0x05, 0x07, //   Usage Page (Key Codes)
        0x19, 0x00, //   Usage Min (0)
        0x29, 0x65, //   Usage Max (101)
        0x81, 0x00, //   Input (Data, Array) - Key arrays (6 bytes)
        0xC0        // End Collection
    ]
    
    // We construct the raw dictionary attributes required by IOBluetooth
    // Attribute IDs are defined in Bluetooth spec
    
    var record: [String: Any] = [:]
    
    // 0x0001 - Service Class ID List
    record["0001 - ServiceClassIDList"] = [serviceClassID]
    
    // 0x0004 - Protocol Descriptor List
    record["0004 - ProtocolDescriptorList"] = protocolDescriptorList
    
    // 0x0005 - Browse Group List (Public Browse Root)
    record["0005 - BrowseGroupList"] = [IOBluetoothSDPUUID(uuid16: 0x1002)]
    
    // 0x0006 - Language Base Attribute ID List (English, UTF-8, Base 0x0100)
    record["0006 - LanguageBaseAttributeIDList"] = [
        UInt16(0x656e), UInt16(0x006a), UInt16(0x0100)
    ]
    
    // 0x0009 - Bluetooth Profile Descriptor List
    record["0009 - BluetoothProfileDescriptorList"] = profileDescriptorList
    
    // 0x000D - Additional Protocol Descriptor List
    record["000D - AdditionalProtocolDescriptorList"] = additionalProtocolDescriptorList
    
    // 0x0100 - Service Name
    record["0100 - ServiceName"] = "Remotooth Keyboard"
    
    // 0x0101 - Service Description
    record["0101 - ServiceDescription"] = "Remotooth Virtual HID Device"
    
    // 0x0102 - Provider Name
    record["0102 - ProviderName"] = "Remotooth"
    
    // 0x0200 - HID Device Release Number
    record["0200 - HIDDeviceReleaseNumber"] = UInt16(0x0100)
    
    // 0x0201 - HID Parser Version
    record["0201 - HIDParserVersion"] = UInt16(0x0111)
    
    // 0x0202 - HID Device Subclass (Keyboard)
    // Bits: 7-6 (Reserved), 5-2 (Minor Device Class), 1-0 (Reserved)
    // 0x40 = 0100 0000 -> Minor Class 01 (Keyboard)?? Actually standard says 01000000 is peripheral?
    // Let's use 0x40 (Keyboard)
    record["0202 - HIDDeviceSubclass"] = UInt8(0x40)
    
    // 0x0203 - HID Country Code (Not Localized)
    record["0203 - HIDCountryCode"] = UInt8(0x00)
    
    // 0x0204 - HID Virtual Cable
    record["0204 - HIDVirtualCable"] = true
    
    // 0x0205 - HID Reconnect Initiate
    record["0205 - HIDReconnectInitiate"] = true
    
    // 0x0206 - HID Descriptor List
    // For this raw API, we need to pass the raw bytes wrapped in Data or proper structure.
    // Simplifying for PoC: Use a pre-packaged NSData for the descriptor
    record["0206 - HIDDescriptorList"] = [
        [
            UInt8(0x22), // Type: Report
            Data(hidDescriptor)
        ]
    ]
    
    // 0x0207 - HID LANGID Base List
    record["0207 - HIDLANGIDBaseList"] = [
        [UInt16(0x0409), UInt16(0x0100)]
    ]
    
    // 0x0209 - HID Battery Power
    record["0209 - HIDBatteryPower"] = true
    
    // 0x020A - HID Remote Wake
    record["020A - HIDRemoteWake"] = true
    
    // 0x020B - HID Profile Version
    record["020B - HIDProfileVersion"] = UInt16(0x0100)
    
    // 0x020C - HID Supervision Timeout
    record["020C - HIDSupervisionTimeout"] = UInt16(5000)
    
    // 0x020D - HID Normally Connectable
    record["020D - HIDNormallyConnectable"] = true
    
    // 0x020E - HID Boot Device (True)
    record["020E - HIDBootDevice"] = true

    return record
}

// ------------------------------------------------------------------------------------------------
//  Server & Delegate
// ------------------------------------------------------------------------------------------------

class HIDServer: NSObject, IOBluetoothL2CAPChannelDelegate {
    private var controlChannelID: IOBluetoothUserNotification?
    private var interruptChannelID: IOBluetoothUserNotification?
    private var serviceRecord: IOBluetoothSDPServiceRecord?
    
    private var connectedControlChannel: IOBluetoothL2CAPChannel?
    private var connectedInterruptChannel: IOBluetoothL2CAPChannel?

    func start() {
        print("[-] Checking Bluetooth hardware...")
        guard let hostController = IOBluetoothHostController.default() else {
            print("[!] No Bluetooth hardware found.")
            exit(1)
        }
        
        print("[-] Bluetooth Address: \(hostController.addressAsString() ?? "Unknown")")
        print("[-] Class of Device: \(hostController.classOfDevice())")
        
        // 1. Publish SDP Service
        print("[-] Publishing HID SDP Record...")
        guard let sdpDict = createHIDSDPRecord() else {
            print("[!] Failed to create SDP dictionary.")
            exit(1)
        }
        
        serviceRecord = IOBluetoothSDPServiceRecord.publishedServiceRecord(with: sdpDict)
        guard let serviceRecord = serviceRecord else {
            print("[!] Failed to create service record from dictionary.")
            exit(1)
        }
        
        // Note: In a real app, we might need to remove existing records first.
        
        // 2. Register L2CAP Listeners (PSM 11 & 13)
        print("[-] Registering L2CAP Listeners...")
        
        controlChannelID = IOBluetoothL2CAPChannel.register(forChannelOpenNotifications: self, selector: #selector(newL2CAPChannelOpened(_:channel:)), withPSM: kPSMHIDControl, direction: kIOBluetoothUserNotificationChannelDirectionIncoming)
        
        interruptChannelID = IOBluetoothL2CAPChannel.register(forChannelOpenNotifications: self, selector: #selector(newL2CAPChannelOpened(_:channel:)), withPSM: kPSMHIDInterrupt, direction: kIOBluetoothUserNotificationChannelDirectionIncoming)
        
        if controlChannelID == nil || interruptChannelID == nil {
            print("[!] Failed to register L2CAP listeners. (Is the app sandboxed or missing permissions?)")
            // Don't exit immediately, sometimes it works partially or needs sudo.
        } else {
            print("[+] Listening on PSM 0x11 (Control) and 0x13 (Interrupt)")
        }
        
        print("[-] setting device to discoverable...")
        // This sets the global discoverable state (timeout 0 = infinite)
        // Note: This often requires root or user interaction on modern macOS
        // IOBluetoothHostController.default().setClassOfDevice(0x002540) // Peripheral, Keyboard
        
        print("[*] READY. Make your Mac discoverable in System Settings if needed.")
        print("[*] Waiting for incoming connections...")
    }
    
    @objc func newL2CAPChannelOpened(_ notification: IOBluetoothUserNotification, channel: IOBluetoothL2CAPChannel) {
        print("[+] Incoming L2CAP Connection! PSM: \(channel.psm)")
        
        channel.setDelegate(self)
        
        if channel.psm == kPSMHIDControl {
            connectedControlChannel = channel
            print("    -> Assigned to Control Channel")
        } else if channel.psm == kPSMHIDInterrupt {
            connectedInterruptChannel = channel
            print("    -> Assigned to Interrupt Channel")
        }
    }
    
    // IOBluetoothL2CAPChannelDelegate methods
    
    func l2capChannelOpenComplete(_ l2capChannel: IOBluetoothL2CAPChannel!, status: IOReturn) {
        if status == kIOReturnSuccess {
            print("[+] Channel Open Complete: PSM \(l2capChannel.psm)")
        } else {
            print("[!] Channel Open Failed: \(status)")
        }
    }
    
    func l2capChannelData(_ l2capChannel: IOBluetoothL2CAPChannel!, data: UnsafeMutableRawPointer!, length: Int) {
        print("[*] Received Data on PSM \(l2capChannel.psm) (\(length) bytes)")
    }
    
    func l2capChannelClosed(_ l2capChannel: IOBluetoothL2CAPChannel!) {
        print("[-] Channel Closed: PSM \(l2capChannel.psm)")
        if l2capChannel == connectedControlChannel { connectedControlChannel = nil }
        if l2capChannel == connectedInterruptChannel { connectedInterruptChannel = nil }
    }
}

// ------------------------------------------------------------------------------------------------
//  Main Entry Point
// ------------------------------------------------------------------------------------------------

let server = HIDServer()
server.start()

// Keep the run loop running to process delegate events
RunLoop.main.run()
