import { SerialPort } from 'serialport'
import { ipcMain } from 'electron'

let currentPort: SerialPort | null = null
let dataCallback: ((data: string) => void) | null = null

/**
 * List all available serial ports
 */
export async function listPorts() {
  try {
    const ports = await SerialPort.list()
    return ports.map(port => ({
      path: port.path,
      manufacturer: port.manufacturer,
      serialNumber: port.serialNumber,
      vendorId: port.vendorId,
      productId: port.productId
    }))
  } catch (error) {
    console.error('Failed to list ports:', error)
    throw error
  }
}

/**
 * Connect to a serial port
 */
export async function connect(portPath: string, baudRate: number = 115200): Promise<void> {
  return new Promise((resolve, reject) => {
    if (currentPort && currentPort.isOpen) {
      reject(new Error('Port already open. Disconnect first.'))
      return
    }

    currentPort = new SerialPort({
      path: portPath,
      baudRate: baudRate,
      autoOpen: false
    })

    currentPort.on('error', (err) => {
      console.error('Serial port error:', err)
    })

    currentPort.on('data', (data: Buffer) => {
      const message = data.toString('utf-8')
      if (dataCallback) {
        dataCallback(message)
      }
    })

    currentPort.open((err) => {
      if (err) {
        currentPort = null
        reject(err)
      } else {
        resolve()
      }
    })
  })
}

/**
 * Disconnect from the current serial port
 */
export async function disconnect(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!currentPort || !currentPort.isOpen) {
      resolve()
      return
    }

    currentPort.close((err) => {
      if (err) {
        reject(err)
      } else {
        currentPort = null
        dataCallback = null
        resolve()
      }
    })
  })
}

/**
 * Send data to the serial port
 */
export async function send(data: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!currentPort || !currentPort.isOpen) {
      reject(new Error('Port is not open'))
      return
    }

    currentPort.write(data, (err) => {
      if (err) {
        reject(err)
      } else {
        resolve()
      }
    })
  })
}

/**
 * Register a callback for incoming data
 */
export function onData(callback: (data: string) => void) {
  dataCallback = callback
}

/**
 * Get connection status
 */
export function isConnected(): boolean {
  return currentPort !== null && currentPort.isOpen
}

/**
 * Setup IPC handlers for serial communication
 */
export function setupSerialIPC() {
  ipcMain.handle('serial:list', async () => {
    return await listPorts()
  })

  ipcMain.handle('serial:connect', async (_event, portPath: string, baudRate?: number) => {
    await connect(portPath, baudRate)
    return { success: true }
  })

  ipcMain.handle('serial:disconnect', async () => {
    await disconnect()
    return { success: true }
  })

  ipcMain.handle('serial:send', async (_event, data: string) => {
    await send(data)
    return { success: true }
  })

  ipcMain.handle('serial:isConnected', () => {
    return isConnected()
  })

  // Setup data forwarding to renderer
  onData((data) => {
    // Will be sent via webContents when we have a window reference
    // For now, this is a placeholder
    console.log('Received data:', data)
  })
}
