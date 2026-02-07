import { useState, useEffect } from 'react'
import type { CommandResult } from '../hooks/useSerial'

interface ConnectionPanelProps {
  ports: Array<{ path: string; manufacturer?: string }>
  connected: boolean
  connecting: boolean
  selectedPort: string
  onPortSelect: (port: string) => void
  onRefresh: () => void
  onConnect: () => void
  onDisconnect: () => void
  error?: string
  deviceName?: string
  onSetDeviceName?: (name: string) => void
  onResetPairing?: () => void
  lastCommandResult?: CommandResult | null
  bleEnabled?: boolean
  onToggleBle?: (enabled: boolean) => void
}

export function ConnectionPanel({
  ports,
  connected,
  connecting,
  selectedPort,
  onPortSelect,
  onRefresh,
  onConnect,
  onDisconnect,
  error,
  deviceName,
  onSetDeviceName,
  onResetPairing,
  lastCommandResult,
  bleEnabled,
  onToggleBle
}: ConnectionPanelProps) {
  const [nameInput, setNameInput] = useState(deviceName || '')
  const [showResult, setShowResult] = useState(false)
  const [resultSnapshot, setResultSnapshot] = useState<CommandResult | null>(null)

  useEffect(() => {
    if (lastCommandResult) {
      setResultSnapshot(lastCommandResult)
      setShowResult(true)
      const timer = setTimeout(() => setShowResult(false), 3000)
      return () => clearTimeout(timer)
    }
  }, [lastCommandResult])

  useEffect(() => {
    if (deviceName) {
      setNameInput(deviceName)
    }
  }, [deviceName])

  const handlePortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onPortSelect(e.target.value)
  }

  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-xl w-full">
      <h3 className="text-white font-semibold mb-3">Connection</h3>

      {error && (
        <div className="mb-3 px-3 py-2 bg-red-900 text-red-200 rounded text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-2 items-center mb-3">
        <select
          value={selectedPort}
          onChange={handlePortChange}
          disabled={connected}
          className="flex-1 px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 disabled:opacity-50"
        >
          <option value="">Select Port</option>
          {ports.map(port => (
            <option key={port.path} value={port.path}>
              {port.path} {port.manufacturer ? `(${port.manufacturer})` : ''}
            </option>
          ))}
        </select>

        <button
          onClick={onRefresh}
          disabled={connected}
          className="px-3 py-2 bg-gray-600 text-white rounded hover:bg-gray-500 disabled:opacity-50"
          title="Refresh ports"
        >
          ↻
        </button>
      </div>

      <div className="flex gap-2">
        {!connected ? (
          <button
            onClick={onConnect}
            disabled={!selectedPort || connecting}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 font-medium"
          >
            {connecting ? 'Connecting...' : 'Connect'}
          </button>
        ) : (
          <button
            onClick={onDisconnect}
            className="flex-1 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 font-medium"
          >
            Disconnect
          </button>
        )}
      </div>

      {connected && onToggleBle && (
        <div className="mt-3 pt-3 border-t border-gray-700">
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-400">Bluetooth</label>
            <button
              onClick={() => onToggleBle(!bleEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                bleEnabled ? 'bg-blue-600' : 'bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  bleEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      )}

      {connected && onSetDeviceName && (
        <div className="mt-3 pt-3 border-t border-gray-700">
          <label className="block text-sm text-gray-400 mb-1">Device Name</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={29}
              placeholder={deviceName || 'Remotooth'}
              className="flex-1 px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 text-sm"
            />
            <button
              onClick={() => {
                if (nameInput.trim()) {
                  onSetDeviceName(nameInput.trim())
                }
              }}
              disabled={!nameInput.trim()}
              className="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
            >
              Set
            </button>
            {showResult && resultSnapshot && (
              <span className={`flex items-center text-sm font-medium ${
                resultSnapshot.status === 'ok' ? 'text-green-400' : 'text-red-400'
              }`}>
                {resultSnapshot.status === 'ok' ? '✓' : '✗'}
              </span>
            )}
          </div>
          {onResetPairing && (
            <button
              onClick={onResetPairing}
              className="mt-2 w-full px-3 py-2 bg-red-700 text-white rounded hover:bg-red-600 text-sm font-medium"
            >
              Reset Pairing
            </button>
          )}
        </div>
      )}

      {ports.length === 0 && !connected && (
        <p className="mt-3 text-sm text-gray-400">
          No serial ports found. Connect your ESP32 and click refresh.
        </p>
      )}
    </div>
  )
}
