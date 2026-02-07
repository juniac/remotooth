interface StatusBarProps {
  serialConnected: boolean
  bleStatus: 'connected' | 'advertising' | 'paired' | 'pair_fail' | 'off' | 'unknown'
  portName?: string
}

const bleIndicator: Record<StatusBarProps['bleStatus'], { dot: string; text: string; label: string }> = {
  connected:   { dot: 'bg-green-500',  text: 'text-green-400',  label: 'Connected' },
  paired:      { dot: 'bg-green-500',  text: 'text-green-400',  label: 'Paired' },
  advertising: { dot: 'bg-yellow-500', text: 'text-yellow-400', label: 'Advertising' },
  pair_fail:   { dot: 'bg-red-500',    text: 'text-red-400',    label: 'Pair Failed' },
  off:         { dot: 'bg-gray-600',   text: 'text-gray-500',   label: 'Off' },
  unknown:     { dot: 'bg-gray-500',   text: 'text-gray-400',   label: 'Unknown' },
}

export function StatusBar({ serialConnected, bleStatus, portName }: StatusBarProps) {
  const ble = bleIndicator[bleStatus]

  return (
    <div className="flex items-center gap-6 text-sm">
      <div className="flex items-center gap-2">
        <span className="text-gray-400">Serial:</span>
        <div className="flex items-center gap-1.5">
          <div className={`w-2.5 h-2.5 rounded-full ${serialConnected ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className={serialConnected ? 'text-green-400' : 'text-red-400'}>
            {serialConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        {portName && serialConnected && (
          <span className="text-gray-500 text-xs">({portName})</span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <span className="text-gray-400">BLE:</span>
        <div className="flex items-center gap-1.5">
          <div className={`w-2.5 h-2.5 rounded-full ${ble.dot}`} />
          <span className={ble.text}>{ble.label}</span>
        </div>
      </div>
    </div>
  )
}
