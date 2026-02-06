import { contextBridge, ipcRenderer } from 'electron'

export interface SerialPortInfo {
  path: string
  manufacturer?: string
  serialNumber?: string
  vendorId?: string
  productId?: string
}

export interface SerialAPI {
  list: () => Promise<SerialPortInfo[]>
  connect: (portPath: string, baudRate?: number) => Promise<{ success: boolean }>
  disconnect: () => Promise<{ success: boolean }>
  send: (data: string) => Promise<{ success: boolean }>
  isConnected: () => Promise<boolean>
  onData: (callback: (data: string) => void) => void
}

const serialAPI: SerialAPI = {
  list: () => ipcRenderer.invoke('serial:list'),
  connect: (portPath: string, baudRate?: number) => 
    ipcRenderer.invoke('serial:connect', portPath, baudRate),
  disconnect: () => ipcRenderer.invoke('serial:disconnect'),
  send: (data: string) => ipcRenderer.invoke('serial:send', data),
  isConnected: () => ipcRenderer.invoke('serial:isConnected'),
  onData: (callback: (data: string) => void) => {
    ipcRenderer.on('serial:data', (_event, data: string) => {
      callback(data)
    })
  }
}

contextBridge.exposeInMainWorld('serial', serialAPI)

declare global {
  interface Window {
    serial: SerialAPI
  }
}
