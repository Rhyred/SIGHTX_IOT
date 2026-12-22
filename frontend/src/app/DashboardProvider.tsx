import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  alertTypes, getLevel, initialAlerts, initialDevices, initialLogs, newDevice, newId, simulatedDistance, withDummyHardware,
  type Alert, type Command, type Device, type DeviceConfig, type LogEntry, type Role, type Severity,
} from '../simulation/model'

export interface Preferences {
  toasts: boolean
  sound: boolean
  minimum: Severity
  zone: string
  timeout: number
  storage: number
  retention: number
}

export interface Account {
  id: string
  name: string
  role: Role
  enabled: boolean
}

export interface AlertRule {
  enabled: boolean
  severity: Severity
  cooldown: number
}

const initialPreferences: Preferences = {
  toasts: true, sound: false, minimum: 'warning', zone: 'Asia/Jakarta', timeout: 45, storage: 1000, retention: 7,
}
const initialAccounts: Account[] = [
  { id: 'admin', name: 'Admin simulasi', role: 'admin', enabled: true },
  { id: 'operator', name: 'Operator', role: 'operator', enabled: true },
  { id: 'viewer', name: 'Pengamat', role: 'viewer', enabled: true },
]
const initialRules: Record<Alert['code'], AlertRule> = {
  SENSOR_FAULT: { enabled: true, severity: 'critical', cooldown: 60 },
  DEVICE_OFFLINE: { enabled: true, severity: 'warning', cooldown: 60 },
  DEVICE_DATA_STALE: { enabled: true, severity: 'info', cooldown: 60 },
}

function useStored<T>(key: string, fallback: T, migrate: (value: T) => T = value => value) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem('sightx.v1.' + key)
      return saved === null ? fallback : migrate(JSON.parse(saved) as T)
    } catch {
      return fallback
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem('sightx.v1.' + key, JSON.stringify(value))
    } catch {
      // The simulation still works in memory when browser storage is disabled.
    }
  }, [key, value])
  return [value, setValue] as const
}

interface DashboardStore {
  account: Account | null
  accounts: Account[]
  devices: Device[]
  alerts: Alert[]
  logs: LogEntry[]
  commands: Command[]
  rules: Record<Alert['code'], AlertRule>
  preferences: Preferences
  now: number
  step: number
  paused: boolean
  togglePause: () => void
  signIn: (id: string) => void
  signOut: () => void
  registerDevice: (id: string, name: string, description: string) => void
  setArchived: (device: Device, value: boolean) => void
  setScenario: (device: Device, value: string) => void
  setAlertState: (alert: Alert, state: Alert['state']) => void
  runCommand: (device: Device, label: string, detail?: string, muted?: boolean) => void
  publishConfig: (device: Device, config: DeviceConfig) => void
  savePreferences: (value: Preferences) => void
  saveRules: (value: Record<Alert['code'], AlertRule>) => void
  saveAccounts: (value: Account[]) => void
}

const DashboardContext = createContext<DashboardStore | null>(null)

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useStored('accounts', initialAccounts)
  const [accountId, setAccountId] = useStored<string | null>('account', 'operator')
  const [devices, setDevices] = useStored('devices', initialDevices, withDummyHardware)
  const [alerts, setAlerts] = useStored('alerts', initialAlerts)
  const [logs, setLogs] = useStored('logs', initialLogs)
  const [commands, setCommands] = useStored<Command[]>('commands', [])
  const [preferences, setPreferences] = useStored('preferences', initialPreferences)
  const [rules, setRules] = useStored('rules', initialRules)
  const [clock, setClock] = useState({ now: Date.now(), step: 0 })
  const [paused, setPaused] = useState(false)
  const account = accounts.find(item => item.id === accountId && item.enabled) ?? null
  const timers = useRef<number[]>([])

  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setClock(current => ({ now: Date.now(), step: current.step + 1 }))
    }, 1300)
    return () => window.clearInterval(timer)
  }, [paused])

  useEffect(() => () => timers.current.forEach(timer => window.clearTimeout(timer)), [])

  function later(callback: () => void, delay: number) {
    const timer = window.setTimeout(() => {
      timers.current = timers.current.filter(id => id !== timer)
      callback()
    }, delay)
    timers.current.push(timer)
  }

  function audit(code: string, message: string, deviceId?: string, details?: Record<string, unknown>) {
    const entry: LogEntry = {
      id: newId(), time: Date.now(), severity: 'info', source: 'Sistem',
      code, message, deviceId, details, audit: true,
    }
    setLogs(items => [entry, ...items].slice(0, 300))
  }

  function updateDevice(id: string, update: (device: Device) => Device) {
    setDevices(items => items.map(item => item.id === id ? update(item) : item))
  }

  const store: DashboardStore = {
    account, accounts, devices, alerts, logs, commands, rules, preferences, paused, ...clock,
    togglePause: () => {
      if (paused) setClock(current => ({ now: Date.now(), step: current.step + 1 }))
      setPaused(!paused)
    },
    signIn: id => {
      const selected = accounts.find(item => item.id === id && item.enabled)
      if (!selected) return
      setAccountId(id)
      audit('AUTH_LOGIN', 'Sesi ' + selected.name + ' dibuka')
    },
    signOut: () => {
      audit('AUTH_LOGOUT', 'Sesi simulasi ditutup')
      setAccountId(null)
    },
    registerDevice: (id, name, description) => {
      if (account?.role !== 'admin') return
      const device = newDevice(id, name, description)
      setDevices(items => items.some(item => item.id === id) ? items : [...items, device])
      audit('DEVICE_REGISTERED', 'Perangkat didaftarkan', id)
    },
    setArchived: (device, archived) => {
      if (account?.role !== 'admin') return
      updateDevice(device.id, current => ({ ...current, archived }))
      if (archived) setAlerts(items => items.map(item => item.deviceId === device.id ? { ...item, state: 'resolved' } : item))
      audit(archived ? 'DEVICE_ARCHIVED' : 'DEVICE_ACTIVATED', archived ? 'Perangkat diarsipkan' : 'Perangkat diaktifkan', device.id)
    },
    setScenario: (device, scenario) => {
      if (!account || account.role === 'viewer' || device.archived) return
      const time = Date.now()
      const distance = scenario === 'fault' || scenario === 'no_target' ? null
        : scenario === 'offline' ? device.distance : scenario === 'clear' ? 2400 : 842
      const code = scenario === 'fault' ? 'SENSOR_FAULT' : scenario === 'offline' ? 'DEVICE_OFFLINE' : null
      const message = code ? alertTypes[code].title : 'Skenario pembacaan diperbarui'
      updateDevice(device.id, current => ({
        ...current,
        connectivity: scenario === 'offline' ? 'offline' : 'online',
        quality: scenario === 'fault' ? 'error' : scenario === 'no_target' ? 'no_target' : 'valid',
        distance,
        lastSeen: time,
        ip: scenario === 'offline' ? null : current.ip ?? '192.168.4.30',
        rssi: scenario === 'offline' ? null : current.rssi ?? -62,
        activeVersion: scenario === 'offline' ? current.activeVersion : current.version,
        activeConfig: scenario === 'offline' ? current.activeConfig : current.config,
      }))
      const alertId = newId()
      setAlerts(items => {
        const next = items.map(alert => alert.deviceId === device.id && alert.code !== code ? { ...alert, state: 'resolved' as const } : alert)
        if (!code || !rules[code].enabled || next.some(alert => alert.deviceId === device.id && alert.code === code && alert.state !== 'resolved')) return next
        const previous = next.find(alert => alert.deviceId === device.id && alert.code === code)
        if (previous && time - previous.time < rules[code].cooldown * 1000) return next
        return [{ id: alertId, deviceId: device.id, code, severity: rules[code].severity, state: 'active', time, count: 1 }, ...next]
      })
      const entry: LogEntry = {
        id: newId(), time, severity: code === 'SENSOR_FAULT' ? 'error' : code ? 'warning' : 'info',
        source: 'Simulator', code: code ?? 'DEVICE_SCENARIO', message, deviceId: device.id, details: { scenario },
      }
      setLogs(items => [entry, ...items].slice(0, 300))
    },
    setAlertState: (alert, state) => {
      if (!account || account.role === 'viewer') return
      setAlerts(items => items.map(item => item.id === alert.id && item.state !== 'resolved' ? { ...item, state } : item))
      audit(state === 'resolved' ? 'ALERT_RESOLVED' : 'ALERT_ACKNOWLEDGED', alertTypes[alert.code].title, alert.deviceId)
    },
    runCommand: (device, name, detail = '', muted) => {
      if (!account || account.role === 'viewer' || device.connectivity !== 'online' || device.archived || paused) return
      if (commands.some(item => item.deviceId === device.id && (item.status === 'sent' || item.status === 'accepted'))) return
      const id = newId()
      const requiresClear = ['Uji getaran', 'Uji buzzer', 'Temukan perangkat', 'Mulai ulang'].includes(name)
      const rejected = requiresClear && getLevel(device, simulatedDistance(device, clock.step)) !== 'clear'
      const updateStatus = (status: Command['status'], report: string) =>
        setCommands(items => items.map(command => command.id === id ? { ...command, status, detail: report } : command))
      setCommands(items => [{ id, deviceId: device.id, name, status: 'sent' as const, time: Date.now(), detail: 'Perintah dikirim ke simulator.' }, ...items].slice(0, 100))
      audit('COMMAND_REQUESTED', name, device.id, { command_id: id })
      later(() => {
        if (rejected) {
          updateStatus('rejected', 'Perangkat sedang melaporkan peringatan jarak atau gangguan sensor.')
          return
        }
        updateStatus('accepted', 'Simulator menerima perintah.')
        later(() => {
          if (muted !== undefined) updateDevice(device.id, current => ({ ...current, muted }))
          updateStatus('completed', detail || 'Perintah simulasi selesai.')
        }, 700)
      }, 350)
    },
    publishConfig: (device, config) => {
      if (!account || account.role === 'viewer' || device.archived) return
      const version = device.version + 1
      updateDevice(device.id, current => ({
        ...current, version, config, revisions: [{ version, config, time: Date.now() }, ...current.revisions],
      }))
      audit('CONFIG_PUBLISHED', 'Konfigurasi v' + version + ' diterbitkan', device.id)
      if (device.connectivity === 'online') {
        later(() => updateDevice(device.id, current => current.version === version ? {
          ...current, activeVersion: version, activeConfig: config,
        } : current), 1100)
      }
    },
    savePreferences: value => {
      setPreferences(value)
      audit('PREFERENCES_UPDATED', 'Pengaturan dashboard diperbarui')
    },
    saveRules: value => {
      if (account?.role !== 'admin') return
      setRules(value)
      audit('ALERT_RULES_UPDATED', 'Aturan peringatan diperbarui')
    },
    saveAccounts: value => {
      if (account?.role !== 'admin') return
      setAccounts(value)
      audit('ACCOUNTS_UPDATED', 'Akun simulasi diperbarui')
    },
  }

  return <DashboardContext.Provider value={store}>{children}</DashboardContext.Provider>
}

export function useDashboard() {
  const value = useContext(DashboardContext)
  if (!value) throw new Error('DashboardProvider is required')
  return value
}
