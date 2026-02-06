import { useState, useRef, useCallback } from 'react'

interface TrackpadProps {
  onMouseEvent?: (event: { buttons: number; dx: number; dy: number; wheel: number }) => void
  sensitivity?: number
  disabled?: boolean
}

export function Trackpad({ onMouseEvent, sensitivity = 1.0, disabled }: TrackpadProps) {
  const trackpadRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [buttons, setButtons] = useState(0)
  const lastPos = useRef<{ x: number; y: number } | null>(null)

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (disabled) return
    
    setIsDragging(true)
    lastPos.current = { x: e.clientX, y: e.clientY }
  }, [disabled])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || !lastPos.current || disabled) return

    const dx = Math.round((e.clientX - lastPos.current.x) * sensitivity)
    const dy = Math.round((e.clientY - lastPos.current.y) * sensitivity)

    if (dx !== 0 || dy !== 0) {
      onMouseEvent?.({ buttons, dx, dy, wheel: 0 })
      lastPos.current = { x: e.clientX, y: e.clientY }
    }
  }, [isDragging, buttons, sensitivity, onMouseEvent, disabled])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    lastPos.current = null
  }, [])

  const handleButtonDown = useCallback((buttonMask: number) => {
    if (disabled) return
    
    const newButtons = buttons | buttonMask
    setButtons(newButtons)
    onMouseEvent?.({ buttons: newButtons, dx: 0, dy: 0, wheel: 0 })
  }, [buttons, onMouseEvent, disabled])

  const handleButtonUp = useCallback((buttonMask: number) => {
    if (disabled) return
    
    const newButtons = buttons & ~buttonMask
    setButtons(newButtons)
    onMouseEvent?.({ buttons: newButtons, dx: 0, dy: 0, wheel: 0 })
  }, [buttons, onMouseEvent, disabled])

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (disabled) return
    
    e.preventDefault()
    const wheel = Math.sign(e.deltaY) * -1
    onMouseEvent?.({ buttons, dx: 0, dy: 0, wheel })
  }, [buttons, onMouseEvent, disabled])

  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-xl w-full max-w-md">
      <div
        ref={trackpadRef}
        className={`
          w-full h-48 bg-gray-700 rounded border-2 border-gray-600
          flex items-center justify-center select-none
          ${isDragging ? 'cursor-crosshair bg-gray-600' : 'cursor-crosshair'}
          ${disabled ? 'opacity-50' : ''}
        `}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <span className="text-gray-500 text-sm pointer-events-none">
          {disabled ? 'Disconnected' : 'Click and drag to move'}
        </span>
      </div>

      <div className="mt-4 flex justify-center gap-3">
        <button
          className={`
            px-6 py-2 rounded font-medium transition-colors
            ${(buttons & 0x01) ? 'bg-blue-600 text-white' : 'bg-gray-700 text-white hover:bg-gray-600'}
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          `}
          onMouseDown={() => handleButtonDown(0x01)}
          onMouseUp={() => handleButtonUp(0x01)}
          onMouseLeave={() => handleButtonUp(0x01)}
          disabled={disabled}
        >
          Left
        </button>
        <button
          className={`
            px-6 py-2 rounded font-medium transition-colors
            ${(buttons & 0x04) ? 'bg-blue-600 text-white' : 'bg-gray-700 text-white hover:bg-gray-600'}
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          `}
          onMouseDown={() => handleButtonDown(0x04)}
          onMouseUp={() => handleButtonUp(0x04)}
          onMouseLeave={() => handleButtonUp(0x04)}
          disabled={disabled}
        >
          Middle
        </button>
        <button
          className={`
            px-6 py-2 rounded font-medium transition-colors
            ${(buttons & 0x02) ? 'bg-blue-600 text-white' : 'bg-gray-700 text-white hover:bg-gray-600'}
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          `}
          onMouseDown={() => handleButtonDown(0x02)}
          onMouseUp={() => handleButtonUp(0x02)}
          onMouseLeave={() => handleButtonUp(0x02)}
          disabled={disabled}
        >
          Right
        </button>
      </div>

      <div className="mt-3 text-center text-xs text-gray-400">
        Buttons: 0x{buttons.toString(16).padStart(2, '0')} | Sensitivity: {sensitivity.toFixed(1)}x
      </div>
    </div>
  )
}
