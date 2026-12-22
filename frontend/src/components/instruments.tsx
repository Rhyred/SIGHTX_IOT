import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { AlertCircle, CircleCheck, CircleMinus, CircleHelp, Info, X } from 'lucide-react'
import {
  connections, levels, number, timeLabel, type Connectivity, type DeviceConfig, type Level, type Sample,
} from '../simulation/model'

export function Connection({ state }: { state: Connectivity }) {
  const Icon = state === 'online' ? CircleCheck : state === 'offline' ? CircleMinus : CircleHelp
  return <span className={'status status-' + state}><Icon size={14} aria-hidden="true" />{connections[state]}</span>
}

export function LevelLabel({ level }: { level: Level }) {
  return <span className={'level level-' + level}><span aria-hidden="true" />{levels[level]}</span>
}

const zones = ['danger', 'warning', 'caution', 'clear'] as const
export const zoneNames = ['Bahaya', 'Peringatan', 'Waspada', 'Bebas']

export function RangeRuler({
  config, value, state = 'live', showLegend = false,
}: {
  config: DeviceConfig
  value: number | null
  state?: 'live' | 'offline' | 'fault' | 'empty' | 'unreliable' | 'stale'
  showLegend?: boolean
}) {
  const maximum = Math.max(1, config.max)
  const limits = [0, config.danger, config.warning, config.caution, maximum]
  const validLimits = limits.every((limit, index) => index === 0 || limit >= limits[index - 1])
  const position = value === null ? null : Math.min(Math.max(value / maximum * 100, 0), 100)
  const ticks = Array.from({ length: 5 }, (_, index) => maximum * index / 4)
  const description = { live: '', offline: 'Tidak diketahui', fault: 'Sensor gagal', empty: 'Belum ada data', unreliable: 'Bacaan tidak stabil', stale: 'Data dijeda' }[state]

  return (
    <div className={'ruler ruler-' + state} role="img" aria-label={'Skala 0 hingga ' + number(maximum) + ' milimeter. ' + (description || (value === null ? 'Tidak ada penanda.' : number(value) + ' milimeter.'))}>
      <div className="ruler-track">
        {zones.map((zone, index) => <div className={'ruler-zone zone-' + zone} key={zone} style={{
          width: (validLimits ? (limits[index + 1] - limits[index]) / maximum * 100 : 25) + '%',
        }} />)}
        {state === 'fault' && <div className="ruler-overlay"><AlertCircle size={13} />Sensor gagal</div>}
        {state === 'empty' && <div className="ruler-overlay">Belum ada data</div>}
        {state === 'offline' && <div className="ruler-overlay">Bacaan terakhir</div>}
        {state === 'stale' && <div className="ruler-overlay">Pembaruan dijeda</div>}
        {position !== null && state !== 'fault' && <div className="ruler-pin" style={{ left: position + '%' }} />}
      </div>
      <div className="ruler-ticks">
        {ticks.map((tick, index) => <span key={index} style={{ left: index * 25 + '%' }}>{index === 0 ? '0' : number(Number((tick / 1000).toFixed(2))) + (index === 4 ? ' m' : '')}</span>)}
      </div>
      {showLegend && <div className="ruler-legend">{zones.map((zone, index) => <span key={zone}><i className={'zone-' + zone} />{zoneNames[index]}</span>)}</div>}
    </div>
  )
}

export function SparkTrace({ samples, color = 'blue' }: { samples: Sample[]; color?: 'blue' | 'gray' }) {
  const values = samples.flatMap(sample => sample.value === null ? [] : [sample.value])
  const min = Math.min(...values) - 32
  const max = Math.max(...values) + 32
  const lines: string[] = []
  samples.forEach((sample, index) => {
    if (sample.value === null) return
    const x = index / Math.max(1, samples.length - 1) * 123 + 1
    const y = 32 - (sample.value - min) / (max - min) * 26
    lines.push((index === 0 || samples[index - 1].value === null ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1))
  })
  return <svg viewBox="0 0 125 36" className={'spark spark-' + color} aria-hidden="true">
    <path className="spark-base" d="M0 11H125M0 24H125M0 35H125" />
    {lines.length ? <path className="spark-line" d={lines.join(' ')} /> : <path className="spark-empty" d="M4 21H121" />}
  </svg>
}

export function TimeSeries({
  samples, config, zone, events = [],
}: {
  samples: Sample[]
  config: DeviceConfig
  zone: string
  events?: { time: number; label: string }[]
}) {
  const id = useId()
  const [index, setIndex] = useState<number | null>(null)
  const bounds = { left: 50, top: 14, width: 642, height: 224 }
  const first = samples[0]?.time ?? 0
  const last = samples.at(-1)?.time ?? (first + 1)
  const span = Math.max(1, last - first)
  const top = Math.min(config.max, Math.max(2000, Math.ceil(Math.max(config.caution, ...samples.map(({ value }) => value ?? 0)) / 500) * 500))
  const x = (time: number) => bounds.left + (time - first) / span * bounds.width
  const y = (value: number) => bounds.top + bounds.height * (1 - value / top)
  const path = samples.flatMap((sample, i) => sample.value === null ? [] : [
    (i === 0 || samples[i - 1].value === null ? 'M' : 'L') + x(sample.time).toFixed(1) + ' ' + y(sample.value).toFixed(1),
  ]).join(' ')
  const selected = index === null ? null : samples[index]
  const limits = [0, config.danger, config.warning, config.caution, top]
  const ticks = Array.from({ length: 5 }, (_, i) => top * i / 4)

  const readings = samples.flatMap(sample => sample.value === null ? [] : [sample.value])
  const missing = samples.length - readings.length
  const summary = readings.length
    ? 'Ringkasan grafik: terendah ' + number(Math.min(...readings)) + ' milimeter, tertinggi ' + number(Math.max(...readings)) +
      ' milimeter, terakhir ' + number(readings[readings.length - 1]) + ' milimeter' + (missing ? ', ' + missing + ' sampel tidak tersedia.' : '.')
    : ''

  if (!path) return <div className="chart-empty"><CircleHelp size={23} /><strong>Belum ada bacaan pada rentang ini</strong><span>Pilih rentang yang lebih panjang jika perangkat pernah terhubung.</span></div>
  return <figure className="time-series">
    <svg viewBox="0 0 710 268" role="img" aria-label="Grafik jarak dalam milimeter terhadap waktu. Celah menandai sampel yang tidak tersedia." onPointerLeave={() => setIndex(null)} onPointerMove={event => {
      const rect = event.currentTarget.getBoundingClientRect()
      const coordinate = ((event.clientX - rect.left) / rect.width) * 710
      if (coordinate < bounds.left || coordinate > bounds.left + bounds.width) return setIndex(null)
      setIndex(Math.round((coordinate - bounds.left) / bounds.width * (samples.length - 1)))
    }}>
      <defs><clipPath id={id}><rect x={bounds.left} y={bounds.top} width={bounds.width} height={bounds.height} /></clipPath></defs>
      {zones.map((zone, i) => <rect key={zone} className={'chart-zone chart-' + zone} x={bounds.left} width={bounds.width} y={y(limits[i + 1])} height={Math.max(0, y(limits[i]) - y(limits[i + 1]))} />)}
      {ticks.map(value => <g key={value}><line className="chart-grid" x1={bounds.left} x2={bounds.left + bounds.width} y1={y(value)} y2={y(value)} /><text x={bounds.left - 8} y={y(value) + 4} textAnchor="end">{number(value)}</text></g>)}
      {[0, 1, 2, 3, 4].map(i => {
        const time = first + span * i / 4
        return <text key={i} x={x(time)} y="258" textAnchor={i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}>{
          span > 86_400_000 ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: zone }).format(time) : timeLabel(time, zone).slice(0, 5)
        }</text>
      })}
      <g clipPath={'url(#' + id + ')'}>
        {events.filter(event => event.time >= first && event.time <= last).map(event => <line key={event.time + event.label} className="chart-event" x1={x(event.time)} x2={x(event.time)} y1={bounds.top} y2={bounds.top + bounds.height}><title>{event.label}</title></line>)}
        <path className="chart-line" d={path} />
        {selected && <line className="chart-crosshair" x1={x(selected.time)} x2={x(selected.time)} y1={bounds.top} y2={bounds.top + bounds.height} />}
        {selected && selected.value !== null && <circle className="chart-point" cx={x(selected.time)} cy={y(selected.value)} r="4" />}
      </g>
    </svg>
    <p className="sr-only">{summary}</p>
    <figcaption>{selected ? timeLabel(selected.time, zone) + ' · ' + (selected.value === null ? 'Tidak ada data' : number(selected.value) + ' mm') : 'Jarak (mm) · ' + zone}</figcaption>
  </figure>
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return <div className="empty"><Info size={21} /><strong>{title}</strong>{text && <span>{text}</span>}{action}</div>
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const label = useId()
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return <dialog className="modal" ref={dialog} aria-labelledby={label} onCancel={event => {
    event.preventDefault()
    onClose()
  }}>
    <div className="modal-heading"><h2 id={label}>{title}</h2><button type="button" className="icon-button" aria-label="Tutup dialog" onClick={onClose}><X size={19} /></button></div>
    {children}
  </dialog>
}
