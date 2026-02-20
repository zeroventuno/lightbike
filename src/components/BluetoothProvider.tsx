'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'

interface BluetoothContextType {
    power: number
    isConnected: boolean
    deviceName: string
    error: string | null
    connect: () => Promise<void>
    disconnect: () => void
}

const BluetoothContext = createContext<BluetoothContextType | undefined>(undefined)

export const BluetoothProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [power, setPower] = useState(0)
    const [isConnected, setIsConnected] = useState(false)
    const [deviceName, setDeviceName] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [device, setDevice] = useState<BluetoothDevice | null>(null)

    const handleCharacteristicValueChanged = (event: any) => {
        const value = event.target.value
        // Cycling Power Measurement characteristic (0x2A63)
        // Flags are in the first 2 bytes
        // Instantaneous Power is 2 bytes after flags if configured
        // For simplicity, we assume the first 2 bytes after flags are power (Uint16)
        const powerValue = value.getUint16(2, true)
        setPower(powerValue)
    }

    const connect = async () => {
        try {
            setError(null)
            const requestedDevice = await navigator.bluetooth.requestDevice({
                filters: [{ services: [0x1818] }], // Cycling Power Service
                optionalServices: [0x1826] // Fitness Machine Service
            })

            const server = await requestedDevice.gatt?.connect()
            const service = await server?.getPrimaryService(0x1818)
            const characteristic = await service?.getCharacteristic(0x2A63) // Cycling Power Measurement

            await characteristic?.startNotifications()
            characteristic?.addEventListener('characteristicvaluechanged', handleCharacteristicValueChanged)

            setDevice(requestedDevice)
            setDeviceName(requestedDevice.name || 'Unknown Trainer')
            setIsConnected(true)

            requestedDevice.addEventListener('gattserverdisconnected', () => {
                setIsConnected(false)
                setDevice(null)
            })
        } catch (err: any) {
            console.error('Bluetooth error:', err)
            setError(err.message)
        }
    }

    const disconnect = () => {
        if (device && device.gatt?.connected) {
            device.gatt.disconnect()
        }
        setIsConnected(false)
        setDevice(null)
    }

    return (
        <BluetoothContext.Provider value={{ power, isConnected, deviceName, error, connect, disconnect }}>
            {children}
        </BluetoothContext.Provider>
    )
}

export const useBluetooth = () => {
    const context = useContext(BluetoothContext)
    if (!context) throw new Error('useBluetooth must be used within a BluetoothProvider')
    return context
}
