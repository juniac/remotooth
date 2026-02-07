import "./index.css"
import { useState, useEffect } from "react"
import { VirtualKeyboard } from "./components/VirtualKeyboard"
import type { KeyboardLayout } from "./layouts/us-qwerty"
import { Trackpad } from "./components/Trackpad"
import { ConnectionPanel } from "./components/ConnectionPanel"
import { StatusBar } from "./components/StatusBar"
import { useSerial } from "./hooks/useSerial"

console.log("App.tsx loading...")

export default function App() {
  const { ports, connected, connect, disconnect, send, error, refreshPorts, deviceName, lastCommandResult, bleEnabled, bleStatus } =
    useSerial()
  const [selectedPort, setSelectedPort] = useState("")
  const [connecting, setConnecting] = useState(false)
  const [keyboardLayout, setKeyboardLayout] = useState<KeyboardLayout>("windows")

  // Auto-select if there's exactly one ESP32 serial port
  useEffect(() => {
    if (connected || selectedPort) return
    const espPorts = ports.filter(p => /usbserial-\d+/i.test(p.path))
    if (espPorts.length === 1) {
      setSelectedPort(espPorts[0].path)
    }
  }, [ports, connected, selectedPort])

  const handleConnect = async () => {
    if (!selectedPort) return
    setConnecting(true)
    try {
      await connect(selectedPort, 115200)
    } finally {
      setConnecting(false)
    }
  }

  const handleDisconnect = () => {
    disconnect()
  }

  const handleSetDeviceName = (name: string) => {
    if (connected) {
      send(`N ${name}`)
    }
  }

  const handleResetPairing = () => {
    if (connected) {
      send('B')
    }
  }

  const handleToggleBle = (enabled: boolean) => {
    if (connected) {
      send(`T ${enabled ? '1' : '0'}`)
    }
  }

  const handleKeyPress = (key: {
    code: number
    modifiers: number
    label: string
  }) => {
    if (connected) {
      const keys = [key.code, 0, 0, 0, 0, 0]
      const keyHex = keys
        .map((k) => `0x${k.toString(16).padStart(2, "0")}`)
        .join(" ")
      const command = `K ${key.modifiers} ${keyHex}`
      send(command)
      // Send release after each press so consecutive same-key presses are registered individually
      send('R')
    }
  }

  const handleMouseEvent = (event: {
    buttons: number
    dx: number
    dy: number
    wheel: number
  }) => {
    if (connected) {
      const command = `M ${event.buttons} ${event.dx} ${event.dy} ${event.wheel}`
      send(command)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-4">
      <div className="max-w-6xl mx-auto">
        <header className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white">Remotooth</h1>
          <StatusBar
            serialConnected={connected}
            bleStatus={bleStatus}
            portName={selectedPort}
          />
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <ConnectionPanel
              ports={ports}
              connected={connected}
              connecting={connecting}
              selectedPort={selectedPort}
              onPortSelect={setSelectedPort}
              onRefresh={refreshPorts}
              onConnect={handleConnect}
              onDisconnect={handleDisconnect}
              error={error || undefined}
              deviceName={deviceName}
              onSetDeviceName={handleSetDeviceName}
              onResetPairing={handleResetPairing}
              lastCommandResult={lastCommandResult}
              bleEnabled={bleEnabled}
              onToggleBle={handleToggleBle}
            />

            <Trackpad
              onMouseEvent={handleMouseEvent}
              disabled={!connected}
              sensitivity={1.0}
            />
          </div>

          <div className="lg:col-span-2">
            <div className="flex gap-1 mb-3">
              {(["windows", "mac"] as const).map((lt) => (
                <button
                  key={lt}
                  onClick={() => setKeyboardLayout(lt)}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    keyboardLayout === lt
                      ? "bg-blue-500 text-white"
                      : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                  }`}
                >
                  {lt === "windows" ? "Windows" : "Mac"}
                </button>
              ))}
            </div>
            <VirtualKeyboard
              onKeyPress={handleKeyPress}
              disabled={!connected}
              layout={keyboardLayout}
            />
          </div>
        </div>

        <footer className="mt-8 text-center text-sm text-gray-500">
          ESP32 Bluetooth HID Bridge | Protocol v1.0
        </footer>
      </div>
    </div>
  )
}
