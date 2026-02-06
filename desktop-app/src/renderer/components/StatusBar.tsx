interface StatusBarProps {
  serialConnected: boolean
  bleStatus: 'connected' | 'advertising' | 'unknown'
  portName?: string
}

export function StatusBar({ serialConnected, bleStatus, portName }: StatusBarProps) {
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
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              bleStatus === 'connected'
                ? 'bg-green-500'
                : bleStatus === 'advertising'
                ? 'bg-yellow-500'
                : 'bg-gray-500'
            }`}
          />
          <span
            className={
              bleStatus === 'connected'
                ? 'text-green-400'
                : bleStatus === 'advertising'
                ? 'text-yellow-400'
                : 'text-gray-400'
            }
          >
            {bleStatus === 'connected'
              ? 'Connected'
              : bleStatus === 'advertising'
              ? 'Advertising'
              : 'Unknown'}
          </span>
        </div>
      </div>
    </div>
  )
}
