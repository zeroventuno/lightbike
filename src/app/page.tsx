'use client'

import React, { useState, useEffect } from 'react'
import { useBluetooth } from '@/components/BluetoothProvider'
import { Activity, Lightbulb, Link as LinkIcon, Settings, Zap } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

interface PowerZone {
    min: number
    max: number
    color: { hue: number; saturation: number }
    label: string
}

const DEFAULT_ZONES: PowerZone[] = [
    { min: 0, max: 100, color: { hue: 200, saturation: 80 }, label: 'Recuperação' },
    { min: 101, max: 200, color: { hue: 120, saturation: 80 }, label: 'Endurance' },
    { min: 201, max: 300, color: { hue: 60, saturation: 90 }, label: 'Tempo' },
    { min: 301, max: 400, color: { hue: 30, saturation: 100 }, label: 'Threshold' },
    { min: 401, max: 9999, color: { hue: 0, saturation: 100 }, label: 'VO2 Max' },
]

export default function Home() {
    const { power, isConnected: isTrainerConnected, connect: connectTrainer, deviceName, error: trainerError } = useBluetooth()

    const [hubIp, setHubIp] = useState('')
    const [hubToken, setHubToken] = useState('')
    const [isHubConnecting, setIsHubConnecting] = useState(false)
    const [hubError, setHubError] = useState('')
    const [lights, setLights] = useState<any[]>([])
    const [selectedLightId, setSelectedLightId] = useState('')

    const [zones, setZones] = useState<PowerZone[]>(DEFAULT_ZONES)
    const [currentZone, setCurrentZone] = useState<PowerZone | null>(null)

    // Load hub config from local storage
    useEffect(() => {
        const savedIp = localStorage.getItem('hubIp')
        const savedToken = localStorage.getItem('hubToken')
        const savedLightId = localStorage.getItem('selectedLightId')
        if (savedIp) setHubIp(savedIp)
        if (savedToken) setHubToken(savedToken)
        if (savedLightId) setSelectedLightId(savedLightId)
    }, [])

    // Pair Hub
    const pairHub = async () => {
        setIsHubConnecting(true)
        setHubError('')
        try {
            const res = await fetch('/api/dirigera/auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ip: hubIp }),
            })
            const data = await res.json()
            if (data.token) {
                setHubToken(data.token)
                localStorage.setItem('hubIp', hubIp)
                localStorage.setItem('hubToken', data.token)
            } else {
                setHubError(data.error || 'Failed to connect')
            }
        } catch (err: any) {
            setHubError(err.message)
        } finally {
            setIsHubConnecting(false)
        }
    }

    // Fetch Lights
    useEffect(() => {
        if (hubIp && hubToken) {
            fetch(`/api/dirigera/lights?ip=${hubIp}&token=${hubToken}`)
                .then(res => res.json())
                .then(data => {
                    if (data.lights) setLights(data.lights)
                })
        }
    }, [hubIp, hubToken])

    // Update Zone based on Power
    useEffect(() => {
        const zone = zones.find(z => power >= z.min && power <= z.max)
        if (zone) {
            setCurrentZone(zone)

            // Update light if connected
            if (hubIp && hubToken && selectedLightId && isTrainerConnected) {
                fetch('/api/dirigera/lights', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ip: hubIp,
                        token: hubToken,
                        lightId: selectedLightId,
                        attributes: {
                            colorHue: zone.color.hue,
                            colorSaturation: zone.color.saturation / 100, // Dirigera uses 0-1
                            isOn: true,
                            lightLevel: 100
                        }
                    })
                })
            }
        }
    }, [power, zones, hubIp, hubToken, selectedLightId, isTrainerConnected])

    return (
        <main className="max-w-4xl mx-auto p-6 space-y-8 pb-20">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tighter flex items-center gap-2">
                        LIGHT <Zap className="text-yellow-400 fill-yellow-400" /> WATTS
                    </h1>
                    <p className="text-zinc-500 font-medium">Controle suas luzes IKEA com a potência da sua bike.</p>
                </div>
                <div className="flex gap-4">
                    <div className={cn(
                        "px-4 py-2 rounded-full border text-sm font-bold flex items-center gap-2 transition-colors",
                        isTrainerConnected ? "bg-green-500/10 border-green-500/20 text-green-400" : "bg-red-500/10 border-red-500/20 text-red-400"
                    )}>
                        <div className={cn("w-2 h-2 rounded-full", isTrainerConnected ? "bg-green-400 animate-pulse" : "bg-red-500")} />
                        {isTrainerConnected ? deviceName : 'Trainer Off'}
                    </div>
                    <div className={cn(
                        "px-4 py-2 rounded-full border text-sm font-bold flex items-center gap-2 transition-colors",
                        hubToken ? "bg-blue-500/10 border-blue-500/20 text-blue-400" : "bg-zinc-800 border-white/10 text-zinc-500"
                    )}>
                        <div className={cn("w-2 h-2 rounded-full", hubToken ? "bg-blue-400 animate-pulse" : "bg-zinc-600")} />
                        {hubToken ? 'Hub Connected' : 'Hub Off'}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Connection Panel */}
                <section className="space-y-6">
                    <div className="bg-zinc-900 border border-white/5 p-6 rounded-3xl space-y-6">
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            <LinkIcon size={20} className="text-zinc-500" /> Conexões
                        </h2>

                        {/* Trainer Connection */}
                        <div className="space-y-4">
                            <button
                                onClick={connectTrainer}
                                disabled={isTrainerConnected}
                                className="w-full h-14 bg-white text-black font-black uppercase rounded-2xl hover:bg-zinc-200 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <Activity size={20} />
                                {isTrainerConnected ? 'Trainer Conectado' : 'Conectar Smart Trainer'}
                            </button>
                        </div>

                        <div className="h-px bg-white/5" />

                        {/* Hub Connection */}
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-zinc-500">IP do Hub DIRIGERA</label>
                                <input
                                    type="text"
                                    value={hubIp}
                                    onChange={(e) => setHubIp(e.target.value)}
                                    placeholder="Ex: 192.168.1.15"
                                    className="w-full h-12 bg-black border border-white/10 rounded-xl px-4 text-white focus:border-blue-500 outline-none transition-colors"
                                />
                            </div>
                            <button
                                onClick={pairHub}
                                disabled={isHubConnecting || !hubIp}
                                className="w-full h-12 bg-zinc-800 text-white font-bold rounded-xl hover:bg-zinc-700 transition-colors disabled:opacity-50"
                            >
                                {isHubConnecting ? 'Aperte o botão no Hub...' : hubToken ? 'Atualizar Token' : 'Parear com o Hub'}
                            </button>
                            {hubError && <p className="text-red-400 text-sm">{hubError}</p>}
                        </div>

                        {/* Light Selection */}
                        {hubToken && (
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-zinc-500">Selecionar Luz</label>
                                <select
                                    value={selectedLightId}
                                    onChange={(e) => {
                                        setSelectedLightId(e.target.value)
                                        localStorage.setItem('selectedLightId', e.target.value)
                                    }}
                                    className="w-full h-12 bg-black border border-white/10 rounded-xl px-4 text-white focus:border-blue-500 outline-none transition-colors"
                                >
                                    <option value="">Selecione uma luz...</option>
                                    {lights.map(light => (
                                        <option key={light.id} value={light.id}>{light.attributes.friendlyName}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>

                    {/* Real-time Display */}
                    <div className="bg-zinc-900 border border-white/5 p-8 rounded-3xl flex flex-col items-center justify-center space-y-2 overflow-hidden relative">
                        <AnimatePresence mode='wait'>
                            {currentZone && (
                                <motion.div
                                    key={currentZone.label}
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 1.2 }}
                                    className="absolute inset-0 opacity-10 blur-3xl pointer-events-none"
                                    style={{ backgroundColor: `hsl(${currentZone.color.hue}, 100%, 50%)` }}
                                />
                            )}
                        </AnimatePresence>

                        <p className="text-sm font-black text-zinc-500 tracking-[0.2em] uppercase">Potência Atual</p>
                        <span className="text-8xl font-black tabular-nums tracking-tighter">
                            {power}
                        </span>
                        <p className="text-lg font-bold text-zinc-400">WATTS</p>

                        {currentZone && (
                            <div className="mt-4 px-6 py-2 rounded-full border border-white/10 bg-black/40 backdrop-blur-sm">
                                <p className="font-black uppercase text-sm tracking-widest transition-colors" style={{ color: `hsl(${currentZone.color.hue}, 100%, 70%)` }}>
                                    {currentZone.label}
                                </p>
                            </div>
                        )}
                    </div>
                </section>

                {/* Configuration Panel */}
                <section className="space-y-6">
                    <div className="bg-zinc-900 border border-white/5 p-6 rounded-3xl space-y-6">
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            <Settings size={20} className="text-zinc-500" /> Zonas de Potência
                        </h2>

                        <div className="space-y-3">
                            {zones.map((zone, idx) => (
                                <div key={idx} className="flex items-center gap-4 bg-black/40 p-4 rounded-2xl border border-white/5">
                                    <div className="w-12 h-12 rounded-xl flex-shrink-0" style={{ backgroundColor: `hsl(${zone.color.hue}, ${zone.color.saturation}%, 50%)` }} />
                                    <div className="flex-1">
                                        <p className="text-sm font-black uppercase tracking-tight">{zone.label}</p>
                                        <p className="text-xs text-zinc-500 font-bold">{zone.min}W {zone.max === 9999 ? '+' : `- ${zone.max}W`}</p>
                                    </div>
                                    <div className="flex flex-col items-end gap-1">
                                        <span className="text-[10px] font-black uppercase text-zinc-600">Hue</span>
                                        <input
                                            type="range"
                                            min="0"
                                            max="360"
                                            value={zone.color.hue}
                                            onChange={(e) => {
                                                const newZones = [...zones]
                                                newZones[idx].color.hue = parseInt(e.target.value)
                                                setZones(newZones)
                                            }}
                                            className="w-20 accent-white"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button
                            onClick={() => setZones(DEFAULT_ZONES)}
                            className="w-full py-3 text-xs font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-colors"
                        >
                            Resetar Padrões
                        </button>
                    </div>

                    <div className="bg-blue-600 p-8 rounded-3xl text-white space-y-4">
                        <Lightbulb size={32} />
                        <h3 className="text-xl font-black leading-tight">Como Funciona?</h3>
                        <p className="text-blue-100 text-sm font-medium leading-relaxed">
                            Este app usa a <strong>Web Bluetooth API</strong> para ler a potência do seu rolo em tempo real.
                            Cada faixa de potência é mapeada para uma cor HSL, que é enviada instantaneamente ao seu Hub IKEA via API local.
                        </p>
                    </div>
                </section>
            </div>
        </main>
    )
}
