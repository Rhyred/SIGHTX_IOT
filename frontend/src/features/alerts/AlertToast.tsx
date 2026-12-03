import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDashboard } from '../../app/DashboardProvider'
import { alertTypes, type Severity } from '../../simulation/model'

const rank: Record<Severity, number> = { info: 0, warning: 1, critical: 2 }

function playCriticalTone() {
  if (!window.AudioContext) return
  const audio = new AudioContext()
  const oscillator = audio.createOscillator()
  const gain = audio.createGain()
  oscillator.frequency.value = 660
  gain.gain.value = 0.06
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start()
  oscillator.stop(audio.currentTime + 0.18)
  window.setTimeout(() => { void audio.close().catch(() => {}) }, 400)
}

export function AlertToast() {
  const { alerts, preferences } = useDashboard()
  const seen = useRef(new Set(alerts.map(alert => alert.id)))
  const [active, setActive] = useState<string | null>(null)
  const toast = alerts.find(alert => alert.id === active && alert.state === 'active')

  useEffect(() => {
    const latest = alerts.filter(alert => !seen.current.has(alert.id) && alert.state === 'active' &&
      rank[alert.severity] >= rank[preferences.minimum],
    ).sort((a, b) => rank[b.severity] - rank[a.severity])[0]
    alerts.forEach(alert => seen.current.add(alert.id))
    if (!latest) return
    if (preferences.sound && latest.severity === 'critical') playCriticalTone()
    if (preferences.toasts) setActive(latest.id)
  }, [alerts, preferences])

  useEffect(() => {
    if (!toast || toast.severity === 'critical') return
    const timeout = window.setTimeout(() => setActive(null), 8000)
    return () => window.clearTimeout(timeout)
  }, [toast])

  if (!toast || !preferences.toasts) return null
  return <div className={'toast toast-' + toast.severity} role={toast.severity === 'critical' ? 'alert' : 'status'}>
    <AlertTriangle size={18} aria-hidden="true" />
    <div><strong>{alertTypes[toast.code].title}</strong><p>{toast.deviceId}</p><Link className="text-link" to={'/alerts?id=' + toast.id} onClick={() => setActive(null)}>Lihat peringatan</Link></div>
    <button className="icon-button" type="button" aria-label="Tutup pemberitahuan" onClick={() => setActive(null)}><X size={16} /></button>
  </div>
}
