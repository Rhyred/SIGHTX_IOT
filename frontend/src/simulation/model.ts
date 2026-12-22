export type Level = 'clear' | 'caution' | 'warning' | 'danger' | 'sensor_fault'
export type Connectivity = 'online' | 'offline' | 'unknown'
export type Role = 'admin' | 'operator' | 'viewer'
export type Severity = 'critical' | 'warning' | 'info'
export type Quality = 'valid' | 'no_target' | 'unreliable' | 'error'

export interface DeviceConfig {
  danger: number
  warning: number
  caution: number
  hysteresis: number
  mode: 'short' | 'long'
  timing: number
  period: number
  offset: number
  min: number
  max: number
  faultTimeout: number
  unreliableHold: number
  escalate: number
  deescalate: number
  vibration: boolean
  cautionIntensity: number
  warningIntensity: number
  dangerIntensity: number
  buzzer: boolean
  frequency: number
  telemetry: number
  health: number
  tap: number
  hold: number
}

/** Data dummy modul GPS (ATGM336H / NEO-M8N). Belum terhubung ke perangkat fisik. */
export interface GpsFix {
  lat: number
  lng: number
  satellites: number
  hdop: number
  altitude: number
  speed: number
  fix: boolean
}

/** Data dummy catu daya: baterai Li-ion, modul TP4056, dan boost converter. */
export interface PowerStatus {
  battery: number
  voltage: number
  charging: boolean
  source: 'baterai' | 'usb-c' | 'micro-usb'
  boostOut: number
}

export interface Hardware {
  board: string
  sensor: string
  touch: string
  actuators: string
  charger: string
  boost: string
}

export interface Device {
  id: string
  name: string
  description: string
  connectivity: Connectivity
  quality: Quality
  distance: number | null
  lastSeen: number | null
  rssi: number | null
  ip: string | null
  gps?: GpsFix | null
  power?: PowerStatus | null
  hardware?: Hardware
  archived: boolean
  muted: boolean
  version: number
  activeVersion: number
  config: DeviceConfig
  activeConfig: DeviceConfig
  revisions: { version: number; config: DeviceConfig; time: number }[]
}

export interface Alert {
  id: string
  deviceId: string
  code: 'SENSOR_FAULT' | 'DEVICE_OFFLINE' | 'DEVICE_DATA_STALE'
  severity: Severity
  state: 'active' | 'acknowledged' | 'resolved'
  time: number
  count: number
}

export interface LogEntry {
  id: string
  time: number
  severity: 'error' | 'warning' | 'info'
  source: string
  code: string
  message: string
  deviceId?: string
  audit?: boolean
  details?: Record<string, unknown>
}

export interface Command {
  id: string
  deviceId: string
  name: string
  status: 'sent' | 'accepted' | 'completed' | 'rejected'
  time: number
  detail: string
}

export const levels: Record<Level, string> = {
  clear: 'Bebas', caution: 'Waspada', warning: 'Peringatan', danger: 'Bahaya', sensor_fault: 'Sensor gagal',
}

export const qualities: Record<Quality, string> = {
  valid: 'Terukur', no_target: 'Tidak ada pantulan', unreliable: 'Bacaan tidak stabil', error: 'Sensor gagal',
}

export const connections: Record<Connectivity, string> = {
  online: 'Terhubung', offline: 'Tidak terhubung', unknown: 'Belum terhubung',
}

export const severityNames: Record<Severity, string> = { critical: 'Kritis', warning: 'Peringatan', info: 'Info' }
export const alertStates = { active: 'Terbuka', acknowledged: 'Diakui', resolved: 'Selesai' }
export const roleNames: Record<Role, string> = { admin: 'Admin', operator: 'Operator', viewer: 'Pengamat' }

export const alertTypes = {
  SENSOR_FAULT: {
    title: 'Sensor jarak gagal',
    detail: 'Modul VL53L1X melaporkan kegagalan pembacaan jarak.',
    check: 'Periksa konektor dan catu daya sensor. Amati hasil self-test perangkat di meja uji.',
  },
  DEVICE_OFFLINE: {
    title: 'Perangkat terputus',
    detail: 'Gateway berhenti menerima pesan dari perangkat.',
    check: 'Periksa catu daya perangkat dan jangkauan Wi-Fi di lokasi pengujian.',
  },
  DEVICE_DATA_STALE: {
    title: 'Telemetri terlambat',
    detail: 'Perangkat masih tersambung, tetapi sampel jarak belum diperbarui.',
    check: 'Periksa interval telemetri dan log sensor pada perangkat.',
  },
}

export const defaults: DeviceConfig = {
  danger: 500, warning: 1000, caution: 1500, hysteresis: 100,
  mode: 'long', timing: 50, period: 100, offset: 0, min: 40, max: 4000,
  faultTimeout: 1000, unreliableHold: 500, escalate: 2, deescalate: 3,
  vibration: true, cautionIntensity: 40, warningIntensity: 70, dangerIntensity: 100,
  buzzer: true, frequency: 2700, telemetry: 200, health: 30, tap: 250, hold: 700,
}

const started = Date.now()

const dummyHardware: Hardware = {
  board: 'ESP32-C3 Super Mini',
  sensor: 'VL53L1X (ToF400C)',
  touch: 'TTP223',
  actuators: 'Motor getar + buzzer (driver TIP41C)',
  charger: 'TP4056 USB Type-C',
  boost: 'Mini boost 1,5 A (5 V)',
}

export function newDevice(id: string, name: string, description: string): Device {
  return {
    id, name, description, connectivity: 'unknown', quality: 'valid', distance: null, lastSeen: null,
    rssi: null, ip: null, archived: false, muted: false, version: 0, activeVersion: 0,
    config: { ...defaults }, activeConfig: { ...defaults },
    revisions: [{ version: 0, config: { ...defaults }, time: Date.now() }],
  }
}

export const initialDevices: Device[] = [
  {
    ...newDevice('sightx-01', 'Unit uji 01', 'Unit referensi · meja kalibrasi'),
    connectivity: 'online', distance: 842, lastSeen: started, ip: '192.168.4.21', rssi: -58,
    hardware: dummyHardware,
    gps: { lat: -6.9175, lng: 107.6191, satellites: 9, hdop: 1.1, altitude: 768, speed: 0, fix: true },
    power: { battery: 87, voltage: 4.01, charging: false, source: 'baterai', boostOut: 5.02 },
    version: 8, activeVersion: 8,
    revisions: [{ version: 8, config: { ...defaults }, time: started - 86_400_000 }, { version: 7, config: { ...defaults, warning: 1100 }, time: started - 172_800_000 }],
  },
  {
    ...newDevice('sightx-02', 'Unit uji 02', 'Pengujian jangkauan Wi-Fi'),
    connectivity: 'offline', distance: 1210, lastSeen: started - 168_000, version: 4, activeVersion: 4,
    hardware: dummyHardware,
    gps: { lat: -6.9211, lng: 107.6074, satellites: 0, hdop: 99, altitude: 771, speed: 0, fix: false },
    power: { battery: 18, voltage: 3.52, charging: false, source: 'baterai', boostOut: 4.71 },
    revisions: [{ version: 4, config: { ...defaults }, time: started - 86_400_000 }],
  },
  {
    ...newDevice('sightx-03', 'Unit uji 03', 'Pengujian pemulihan sensor'),
    connectivity: 'online', quality: 'error', lastSeen: started, ip: '192.168.4.23', rssi: -65, version: 6, activeVersion: 6,
    hardware: dummyHardware,
    gps: { lat: -6.9147, lng: 107.6098, satellites: 6, hdop: 1.8, altitude: 765, speed: 1.2, fix: true },
    power: { battery: 64, voltage: 3.86, charging: true, source: 'usb-c', boostOut: 5.01 },
    revisions: [{ version: 6, config: { ...defaults }, time: started - 86_400_000 }],
  },
]

export const initialAlerts: Alert[] = [
  { id: 'sensor', deviceId: 'sightx-03', code: 'SENSOR_FAULT', severity: 'critical', state: 'active', time: started - 84_000, count: 3 },
  { id: 'offline', deviceId: 'sightx-02', code: 'DEVICE_OFFLINE', severity: 'warning', state: 'active', time: started - 168_000, count: 1 },
  { id: 'stale', deviceId: 'sightx-01', code: 'DEVICE_DATA_STALE', severity: 'info', state: 'resolved', time: started - 3_680_000, count: 1 },
]

export const initialLogs: LogEntry[] = [
  { id: 's1', time: started - 84_000, severity: 'error', source: 'Sensor', code: 'SENSOR_FAULT', deviceId: 'sightx-03', message: 'Pembacaan jarak gagal', details: { timeouts: 3, sensor: 'VL53L1X' } },
  { id: 's2', time: started - 168_000, severity: 'warning', source: 'MQTT', code: 'DEVICE_OFFLINE', deviceId: 'sightx-02', message: 'Perangkat melewati batas waktu koneksi', details: { offline_timeout_s: 45 } },
  { id: 's3', time: started - 300_000, severity: 'info', source: 'Sensor', code: 'ALERT_LEVEL_CHANGED', deviceId: 'sightx-01', message: 'Waspada → Peringatan', details: { distance_mm: 912, level_from: 'caution', level_to: 'warning' } },
  { id: 's4', time: started - 345_000, severity: 'info', source: 'Sentuhan', code: 'TOUCH', deviceId: 'sightx-01', message: 'Ketuk singkat terdeteksi', details: { duration_ms: 113 } },
  { id: 's5', time: started - 600_000, severity: 'info', source: 'Gateway', code: 'BROKER_CONNECTED', message: 'Gateway tersambung ke broker Mosquitto' },
  { id: 's6', time: started - 720_000, severity: 'info', source: 'Sistem', code: 'AUTH_LOGIN', message: 'Sesi operator dibuka', audit: true },
]

export function simulatedDistance(device: Device, step: number) {
  if (device.distance === null || device.connectivity !== 'online') return device.distance
  return Math.max(device.activeConfig.min, Math.min(device.activeConfig.max, Math.round(
    device.distance + device.activeConfig.offset + 26 * Math.sin(step / 5) + 13 * Math.sin(step / 2.7),
  )))
}

/** Melengkapi perangkat tersimpan (localStorage lama) dengan data dummy GPS, daya, dan perangkat keras. */
export function withDummyHardware(devices: Device[]): Device[] {
  return devices.map(device => {
    const seed = initialDevices.find(item => item.id === device.id)
    if (!seed) return device
    return { ...device, gps: device.gps ?? seed.gps, power: device.power ?? seed.power, hardware: device.hardware ?? seed.hardware }
  })
}

/** Variasi kecil data dummy GPS agar terlihat hidup. Perangkat offline memakai nilai terakhir. */
export function simulatedGps(device: Device, step: number): GpsFix | null {
  const gps = device.gps
  if (!gps) return null
  if (device.connectivity !== 'online' || !gps.fix) return gps
  return {
    ...gps,
    lat: gps.lat + 0.000012 * Math.sin(step / 9),
    lng: gps.lng + 0.000012 * Math.cos(step / 9),
    satellites: Math.max(4, gps.satellites + Math.round(Math.sin(step / 13))),
    hdop: Math.round((gps.hdop + 0.1 * Math.sin(step / 7)) * 10) / 10,
  }
}

/** Baterai dummy: turun atau naik sangat pelan sesuai status pengisian. */
export function simulatedPower(device: Device, step: number): PowerStatus | null {
  const power = device.power
  if (!power) return null
  if (device.connectivity !== 'online') return power
  const battery = Math.max(0, Math.min(100, power.battery + (power.charging ? 1 : -1) * Math.floor(step / 40)))
  return { ...power, battery, voltage: Math.round((3.3 + battery * 0.009) * 100) / 100 }
}

export function getLevel(device: Device, distance: number | null): Level | null {
  if (device.connectivity !== 'online' || device.archived) return null
  if (device.quality === 'error') return 'sensor_fault'
  if (distance === null) return null
  const { danger, warning, caution } = device.activeConfig
  if (distance <= danger) return 'danger'
  if (distance <= warning) return 'warning'
  if (distance <= caution) return 'caution'
  return 'clear'
}

export function deviceReading(device: Device, step: number, paused: boolean) {
  const value = simulatedDistance(device, step)
  const level = getLevel(device, value)
  const state = device.connectivity === 'unknown' ? 'empty'
    : device.connectivity === 'offline' || device.archived ? 'offline'
      : paused ? 'stale' : device.quality === 'error' ? 'fault' : device.quality === 'unreliable' ? 'unreliable' : 'live'
  return { value, level, state } as const
}

export function newId() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0'),
  ).join('')
}

export interface Sample {
  time: number
  value: number | null
}

export function history(device: Device, duration: number, end: number, count = 90): Sample[] {
  const start = end - duration
  return Array.from({ length: count }, (_, index) => {
    const progress = index / (count - 1)
    const time = start + progress * duration
    const noHistory = device.lastSeen === null || device.distance === null
    const disconnected = device.connectivity === 'offline' && device.lastSeen !== null && time > device.lastSeen
    const gap = duration > 900_000 && progress > 0.33 && progress < 0.39
    const value = noHistory || disconnected || gap ? null : Math.max(0, Math.round(
      (device.distance ?? 0) + 180 * Math.sin((time - started) / (duration / 10)) +
      80 * Math.sin((time - started) / (duration / 28)),
    ))
    return { time, value }
  })
}

export const number = (value: number) => new Intl.NumberFormat('id-ID').format(value)
export const timeLabel = (value: number, zone = 'Asia/Jakarta') => new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZone: zone,
}).format(value).replaceAll('.', ':')

export function downloadCsv(filename: string, columns: string[], rows: (string | number | null)[][]) {
  function cell(value: string | number | null) {
    const text = typeof value === 'string' && /^[\s]*[=+@-]/.test(value) ? "'" + value : String(value ?? '')
    return '"' + text.replaceAll('"', '""') + '"'
  }
  const content = [columns, ...rows].map(row => row.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
