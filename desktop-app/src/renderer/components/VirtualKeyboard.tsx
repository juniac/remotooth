import { useState } from 'react'
import { getLayout, KeyDef, KeyboardLayout, MODIFIERS } from '../layouts/us-qwerty'

interface VirtualKeyboardProps {
  onKeyPress?: (key: { code: number; modifiers: number; label: string }) => void
  onModifierChange?: (modifiers: number) => void
  disabled?: boolean
  layout?: KeyboardLayout
}

export function VirtualKeyboard({ onKeyPress, onModifierChange, disabled, layout = 'windows' }: VirtualKeyboardProps) {
  const [activeModifiers, setActiveModifiers] = useState<number>(0)
  const [pressedKey, setPressedKey] = useState<string | null>(null)

  const handleModifierToggle = (modifierBit: number) => {
    const newModifiers = activeModifiers ^ modifierBit
    setActiveModifiers(newModifiers)
    onModifierChange?.(newModifiers)
  }

  const handleKeyPress = (key: KeyDef) => {
    if (disabled) return

    if (key.isModifier && key.modifierBit) {
      handleModifierToggle(key.modifierBit)
    } else {
      setPressedKey(key.label)
      setTimeout(() => setPressedKey(null), 150)
      onKeyPress?.({
        code: key.code,
        modifiers: activeModifiers,
        label: key.label,
      })
    }
  }

  const isModifierActive = (modifierBit?: number) => {
    if (!modifierBit) return false
    return (activeModifiers & modifierBit) !== 0
  }

  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-xl">
      <div className="space-y-1">
        {getLayout(layout).rows.map((row, rowIndex) => (
          <div key={rowIndex} className="flex gap-1 justify-center">
            {row.map((key, keyIndex) => {
              const isActive = key.isModifier && isModifierActive(key.modifierBit)
              const isPressed = pressedKey === key.label && !key.isModifier
              const width = key.width || 1

              return (
                <button
                  key={`${rowIndex}-${keyIndex}`}
                  onClick={() => handleKeyPress(key)}
                  disabled={disabled}
                  className={`
                    h-10 rounded font-medium text-sm transition-all duration-75
                    flex items-center justify-center
                    ${key.isModifier ? 'px-2' : 'px-3'}
                    ${
                      isActive
                        ? 'bg-blue-500 text-white ring-2 ring-blue-300'
                        : isPressed
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 text-white hover:bg-gray-600 active:bg-blue-600'
                    }
                    ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                  `}
                  style={{ width: `${width * 2.5}rem` }}
                  data-key={key.label}
                  data-code={key.code}
                  data-modifier={key.isModifier}
                >
                  {key.label}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      <div className="mt-4 flex justify-between items-center text-xs text-gray-400">
        <div>
          Modifiers:{' '}
          {activeModifiers > 0
            ? Object.entries(MODIFIERS)
                .filter(([_, bit]) => (activeModifiers & bit) !== 0)
                .map(([name]) => name.replace('_', ' '))
                .join(', ')
            : 'None'}
        </div>
        <div>Active: 0x{activeModifiers.toString(16).padStart(2, '0')}</div>
      </div>
    </div>
  )
}
