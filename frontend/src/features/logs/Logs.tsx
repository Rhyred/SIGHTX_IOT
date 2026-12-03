import { Fragment, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { Empty } from '../../components/instruments'
import { downloadCsv, timeLabel } from '../../simulation/model'
import { useDashboard } from '../../app/DashboardProvider'

const logLevels = { error: 'Galat', warning: 'Peringatan', info: 'Info' }

export function Logs() {
  const { account, logs, devices, preferences, now } = useDashboard()
  const [audit, setAudit] = useState(false)
  const [search, setSearch] = useState('')
  const [severity, setSeverity] = useState('all')
  const [device, setDevice] = useState('all')
  const [source, setSource] = useState('all')
  const [range, setRange] = useState('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  if (account?.role === 'viewer') return <Empty title="Log hanya tersedia untuk Operator dan Admin" />
  const allowedLogs = logs.filter(item => Boolean(item.audit) === audit)
  const sources = [...new Set(allowedLogs.map(item => item.source))]
  const visible = allowedLogs.filter(item =>
    (severity === 'all' || item.severity === severity) && (device === 'all' || item.deviceId === device) && (source === 'all' || item.source === source) &&
    (range === 'all' || item.time >= now - Number(range)) &&
    [item.code, item.message, item.source, item.deviceId].join(' ').toLowerCase().includes(search.trim().toLowerCase()),
  )
  return <>
    <div className="page-head"><div><h1>Log</h1><p>Riwayat aktivitas perangkat dan gateway</p></div>
      <button className="button" disabled={!visible.length} onClick={() => downloadCsv('sightx-log-' + (audit ? 'audit' : 'sistem') + '.csv', ['timestamp_utc', 'level', 'source', 'event_code', 'device_id', 'message'], visible.map(item => [new Date(item.time).toISOString(), item.severity, item.source, item.code, item.deviceId ?? null, item.message]))}><Download size={17} />Unduh CSV</button>
    </div>
    {account?.role === 'admin' && <div className="tabs"><button aria-pressed={!audit} className={!audit ? 'active' : ''} onClick={() => { setAudit(false); setSource('all') }}>Sistem</button><button aria-pressed={audit} className={audit ? 'active' : ''} onClick={() => { setAudit(true); setSource('all') }}>Audit</button></div>}
    <section className="surface">
      <div className="table-tools">
        <label className="search"><Search size={17} /><input type="search" aria-label="Cari log" placeholder="Cari pesan atau kode" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <select aria-label="Tingkat log" value={severity} onChange={event => setSeverity(event.target.value)}><option value="all">Semua tingkat</option>{Object.entries(logLevels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
        <select aria-label="Sumber log" value={source} onChange={event => setSource(event.target.value)}><option value="all">Semua sumber</option>{sources.map(item => <option key={item}>{item}</option>)}</select>
        <select aria-label="Perangkat log" value={device} onChange={event => setDevice(event.target.value)}><option value="all">Semua perangkat</option>{devices.map(item => <option key={item.id}>{item.id}</option>)}</select>
        <select aria-label="Rentang log" value={range} onChange={event => setRange(event.target.value)}><option value="all">Semua waktu</option><option value="900000">15 menit terakhir</option><option value="3600000">1 jam terakhir</option><option value="86400000">24 jam terakhir</option></select>
      </div>
      {visible.length ? <div className="table-scroll"><table><thead><tr><th>Waktu</th><th>Tingkat</th><th>Sumber</th><th>Perangkat</th><th>Pesan</th></tr></thead><tbody>
        {visible.map(item => <Fragment key={item.id}>
          <tr><td>{timeLabel(item.time, preferences.zone)}</td><td><span className={'severity severity-' + (item.severity === 'error' ? 'critical' : item.severity)}>{logLevels[item.severity]}</span></td>
            <td>{item.source}</td><td>{item.deviceId ?? '—'}</td><td><button type="button" className="table-link" aria-expanded={expanded === item.id} onClick={() => setExpanded(expanded === item.id ? null : item.id)}>{item.message}</button><small className="log-code">{item.code}</small></td></tr>
          {expanded === item.id && <tr className="log-detail"><td colSpan={5}><pre>{JSON.stringify({ event_code: item.code, ...item.details }, null, 2)}</pre></td></tr>}
        </Fragment>)}
      </tbody></table></div> : <Empty title="Tidak ada log yang cocok" text="Ubah rentang atau kata kunci pencarian." />}
    </section>
  </>
}
