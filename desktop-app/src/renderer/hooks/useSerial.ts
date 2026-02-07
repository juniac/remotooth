import { useState, useEffect, useCallback } from 'react'
import type { SerialPortInfo } from '../../preload'

const mockSerialAPI = {
  list: async () => [],
  connect: async () => ({ success: true }),
  disconnect: async () => ({ success: true }),
  send: async () => ({ success: true }),
  isConnected: async () => false,
  onData: () => {}
}

const serialAPI = typeof window !== 'undefined' && window.serial ? window.serial : mockSerialAPI

export interface CommandResult {
  status: 'ok' | 'error'
  message: string
  timestamp: number
}

export function useSerial() {
  const [ports, setPorts] = useState<SerialPortInfo[]>([])
  const [connected, setConnected] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [receivedData, setReceivedData] = useState<string[]>([])
  const [deviceName, setDeviceName] = useState('')
  const [lastCommandResult, setLastCommandResult] = useState<CommandResult | null>(null)
  const [bleEnabled, setBleEnabled] = useState(true)
  const [bleStatus, setBleStatus] = useState<'connected' | 'advertising' | 'paired' | 'pair_fail' | 'off' | 'unknown'>('unknown')

  const listPorts = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const portList = await serialAPI.list()
      setPorts(portList)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to list ports')
    } finally {
      setLoading(false)
    }
  }, [])

  const refreshPorts = useCallback(async () => {
    await listPorts()
  }, [listPorts])

  const connect = useCallback(async (portPath: string, baudRate: number = 115200) => {
    try {
      setLoading(true)
      setError(null)
      await serialAPI.connect(portPath, baudRate)
      setConnected(true)
      // Query current device name, BLE toggle state, and BLE status after connecting
      await serialAPI.send('N')
      await serialAPI.send('T')
      await serialAPI.send('S')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const disconnect = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      await serialAPI.disconnect()
      setConnected(false)
      setReceivedData([])
      setDeviceName('')
      setBleEnabled(true)
      setBleStatus('unknown')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disconnect')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const send = useCallback(async (data: string) => {
    try {
      setError(null)
      await serialAPI.send(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send data')
      throw err
    }
  }, [])

  const checkConnection = useCallback(async () => {
    try {
      const isConnected = await serialAPI.isConnected()
      setConnected(isConnected)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check connection')
    }
  }, [])

  useEffect(() => {
    let lineBuffer = ''

    serialAPI.onData((data: string) => {
      lineBuffer += data
      const lines = lineBuffer.split(/\r?\n/)
      // Keep the last incomplete line in the buffer
      lineBuffer = lines.pop() || ''

      for (const raw of lines) {
        const line = raw.trim()
        if (!line) continue

        if (line.startsWith('STATUS:')) {
          const status = line.substring(7)
          if (status === 'CONNECTED') setBleStatus('connected')
          else if (status === 'ADVERTISING') setBleStatus('advertising')
          else if (status === 'DISCONNECTED') setBleStatus('advertising')
          else if (status === 'PAIRED') setBleStatus('paired')
          else if (status === 'PAIR_FAIL') setBleStatus('pair_fail')
          else if (status === 'OFF') setBleStatus('off')
        } else if (line.startsWith('NAME:')) {
          setDeviceName(line.substring(5))
        } else if (line === 'BLE:ON') {
          setBleEnabled(true)
          setBleStatus('advertising')
        } else if (line === 'BLE:OFF') {
          setBleEnabled(false)
          setBleStatus('off')
        } else if (line === 'OK') {
          setLastCommandResult({ status: 'ok', message: 'OK', timestamp: Date.now() })
        } else if (line.startsWith('ERR:')) {
          setLastCommandResult({ status: 'error', message: line, timestamp: Date.now() })
        } else {
          setReceivedData(prev => [...prev, line])
        }
      }
    })

    listPorts()
    checkConnection()
  }, [checkConnection, listPorts])

  return {
    ports,
    connected,
    loading,
    error,
    receivedData,
    deviceName,
    lastCommandResult,
    bleEnabled,
    bleStatus,
    listPorts,
    refreshPorts,
    connect,
    disconnect,
    send,
    checkConnection
  }
}
