import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'
import { SerialPort } from 'serialport'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let mainWindow: BrowserWindow | null = null
let currentPort: SerialPort | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
  })

  const isDev = !app.isPackaged
  
  if (isDev) {
    const devServerUrl = 'http://localhost:5173'
    console.log('Loading from dev server:', devServerUrl)
    mainWindow.loadURL(devServerUrl)
    mainWindow.webContents.openDevTools()
  } else {
    console.log('Loading from file:', path.join(__dirname, '../renderer/index.html'))
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('Failed to load:', errorCode, errorDescription)
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

ipcMain.handle('serial:list', async () => {
  try {
    const ports = await SerialPort.list()
    return ports.map(p => ({
      path: p.path,
      manufacturer: p.manufacturer,
      serialNumber: p.serialNumber,
    }))
  } catch (error) {
    throw error
  }
})

ipcMain.handle('serial:connect', async (_, portPath: string, baudRate: number) => {
  try {
    if (currentPort && currentPort.isOpen) {
      await currentPort.close()
    }

    currentPort = new SerialPort({
      path: portPath,
      baudRate: baudRate,
      autoOpen: false,
    })

    await new Promise<void>((resolve, reject) => {
      currentPort!.open((err) => {
        if (err) reject(err)
        else resolve()
      })
    })

    currentPort.on('data', (data) => {
      if (mainWindow) {
        mainWindow.webContents.send('serial:data', data.toString())
      }
    })

    return true
  } catch (error) {
    throw error
  }
})

ipcMain.handle('serial:disconnect', async () => {
  try {
    if (currentPort && currentPort.isOpen) {
      await currentPort.close()
      currentPort = null
    }
    return true
  } catch (error) {
    throw error
  }
})

ipcMain.handle('serial:send', async (_, data: string) => {
  try {
    if (currentPort && currentPort.isOpen) {
      currentPort.write(data + '\n')
      return true
    }
    throw new Error('Serial port not connected')
  } catch (error) {
    throw error
  }
})

ipcMain.handle('serial:isConnected', async () => {
  return currentPort !== null && currentPort.isOpen
})

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow()
  }
})
