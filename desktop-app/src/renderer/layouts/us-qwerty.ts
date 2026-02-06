export interface KeyDef {
  label: string
  code: number
  isModifier?: boolean
  modifierBit?: number
  width?: number
}

export type KeyboardLayout = 'windows' | 'mac'

const windowsLayout: { rows: KeyDef[][] } = {
  rows: [
    [
      { label: 'Esc', code: 0x29 },
      { label: '1', code: 0x1e },
      { label: '2', code: 0x1f },
      { label: '3', code: 0x20 },
      { label: '4', code: 0x21 },
      { label: '5', code: 0x22 },
      { label: '6', code: 0x23 },
      { label: '7', code: 0x24 },
      { label: '8', code: 0x25 },
      { label: '9', code: 0x26 },
      { label: '0', code: 0x27 },
      { label: '-', code: 0x2d },
      { label: '=', code: 0x2e },
      { label: '⌫', code: 0x2a, width: 2 },
    ],
    [
      { label: 'Tab', code: 0x2b, width: 1.5 },
      { label: 'Q', code: 0x14 },
      { label: 'W', code: 0x1a },
      { label: 'E', code: 0x08 },
      { label: 'R', code: 0x15 },
      { label: 'T', code: 0x17 },
      { label: 'Y', code: 0x1c },
      { label: 'U', code: 0x18 },
      { label: 'I', code: 0x0c },
      { label: 'O', code: 0x12 },
      { label: 'P', code: 0x13 },
      { label: '[', code: 0x2f },
      { label: ']', code: 0x30 },
      { label: '\\', code: 0x31, width: 1.5 },
    ],
    [
      { label: 'Caps', code: 0x39, width: 1.75 },
      { label: 'A', code: 0x04 },
      { label: 'S', code: 0x16 },
      { label: 'D', code: 0x07 },
      { label: 'F', code: 0x09 },
      { label: 'G', code: 0x0a },
      { label: 'H', code: 0x0b },
      { label: 'J', code: 0x0d },
      { label: 'K', code: 0x0e },
      { label: 'L', code: 0x0f },
      { label: ';', code: 0x33 },
      { label: "'", code: 0x34 },
      { label: 'Enter', code: 0x28, width: 2.25 },
    ],
    [
      { label: 'Shift', code: 0xe1, isModifier: true, modifierBit: 0x02, width: 2.25 },
      { label: 'Z', code: 0x1d },
      { label: 'X', code: 0x1b },
      { label: 'C', code: 0x06 },
      { label: 'V', code: 0x19 },
      { label: 'B', code: 0x05 },
      { label: 'N', code: 0x11 },
      { label: 'M', code: 0x10 },
      { label: ',', code: 0x36 },
      { label: '.', code: 0x37 },
      { label: '/', code: 0x38 },
      { label: 'Shift', code: 0xe5, isModifier: true, modifierBit: 0x20, width: 2.75 },
    ],
    [
      { label: 'Ctrl', code: 0xe0, isModifier: true, modifierBit: 0x01, width: 1.25 },
      { label: 'Win', code: 0xe3, isModifier: true, modifierBit: 0x08, width: 1.25 },
      { label: 'Alt', code: 0xe2, isModifier: true, modifierBit: 0x04, width: 1.25 },
      { label: 'Space', code: 0x2c, width: 6.25 },
      { label: 'Alt', code: 0xe6, isModifier: true, modifierBit: 0x40, width: 1.25 },
      { label: 'Win', code: 0xe7, isModifier: true, modifierBit: 0x80, width: 1.25 },
      { label: 'Menu', code: 0x65, width: 1.25 },
      { label: 'Ctrl', code: 0xe4, isModifier: true, modifierBit: 0x10, width: 1.25 },
    ],
  ],
}

const macLayout: { rows: KeyDef[][] } = {
  rows: [
    ...windowsLayout.rows.slice(0, 4),
    [
      { label: 'Ctrl', code: 0xe0, isModifier: true, modifierBit: 0x01, width: 1.5 },
      { label: 'Option', code: 0xe2, isModifier: true, modifierBit: 0x04, width: 1.25 },
      { label: 'Cmd', code: 0xe3, isModifier: true, modifierBit: 0x08, width: 1.5 },
      { label: 'Space', code: 0x2c, width: 6.25 },
      { label: 'Cmd', code: 0xe7, isModifier: true, modifierBit: 0x80, width: 1.5 },
      { label: 'Option', code: 0xe6, isModifier: true, modifierBit: 0x40, width: 1.25 },
      { label: 'Ctrl', code: 0xe4, isModifier: true, modifierBit: 0x10, width: 1.5 },
    ],
  ],
}

export function getLayout(type: KeyboardLayout): { rows: KeyDef[][] } {
  return type === 'mac' ? macLayout : windowsLayout
}

export const MODIFIERS = {
  LEFT_CTRL: 0x01,
  LEFT_SHIFT: 0x02,
  LEFT_ALT: 0x04,
  LEFT_GUI: 0x08,
  RIGHT_CTRL: 0x10,
  RIGHT_SHIFT: 0x20,
  RIGHT_ALT: 0x40,
  RIGHT_GUI: 0x80,
} as const
