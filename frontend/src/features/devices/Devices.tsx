import { useState } from 'react'
import { Activity, Archive, Bell, BellOff, Check, Cpu, Download, Gauge, Info, Plus, RotateCcw, Search, Vibrate } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ConfigEditor } from './ConfigEditor'
import { Connection, Empty, LevelLabel, Modal, RangeRuler, TimeSeries } from '../../components/instruments'
import { useDashboard } from '../../app/DashboardProvider'
import { connections, deviceReading, downloadCsv, history, number, qualities, simulatedGps, simulatedPower, timeLabel, type Device, type LogEntry } from '../../simulation/model'

export function Devices() {
  const { devices, account, registerDevice, preferences } = useDashboard()
  const [query, setQuery] = useSearchParams()
  const [search, setSearch] = useState('')
  const [register, setRegister] = useState(false)
  const [error, setError] = useState('')
  const filter = query.get('status') ?? 'all'
  const visible = devices.filter(device => {
    const statusMatches = filter === 'archived' ? device.archived : !device.archived && (filter === 'all' || device.connectivity === filter)
    return statusMatches && (device.id + ' ' + device.name + ' ' + device.description).toLowerCase().includes(search.trim().toLowerCase())
  })
  return <>
    <div className="page-head"><div><h1>Perangkat</h1><p>Unit terdaftar di gateway lokal</p></div>
      {account?.role === 'admin' && <button className="button primary" onClick={() => { setRegister(true); setError('') }}><Plus size={17} /> Daftarkan perangkat</button>}
    </div>
    <section className="surface">
      <div className="table-tools">
        <label className="search"><Search size={17} /><input type="search" aria-label="Cari perangkat" placeholder="Cari perangkat" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <select aria-label="Status perangkat" value={filter} onChange={event => setQuery(event.target.value === 'all' ? {} : { status: event.target.value })}>
          <option value="all">Semua perangkat aktif</option>{Object.entries(connections).map(([key, label]) => <option value={key} key={key}>{label}</option>)}<option value="archived">Diarsipkan</option>
        </select>
      </div>
      {visible.length ? <div className="table-scroll"><table><thead><tr><th>Perangkat</th><th>Status</th><th>Terakhir terlihat</th><th>Konfigurasi</th></tr></thead><tbody>
        {visible.map(device => <tr key={device.id}>
          <td><Link className="device-ident" to={'/devices/' + device.id}><span className="device-icon"><Cpu size={17} /></span><span><strong>{device.name}</strong><small>{device.id}</small></span></Link></td>
          <td>{device.archived ? <span className="status">Diarsipkan</span> : <Connection state={device.connectivity} />}</td>
          <td>{device.lastSeen === null ? '—' : device.connectivity === 'online' && !device.archived ? 'Baru saja' : timeLabel(device.lastSeen, preferences.zone)}</td>
          <td>{device.activeVersion === device.version ? 'Tersinkron v' + device.version : 'Menunggu v' + device.version}</td>
        </tr>)}
      </tbody></table></div> : <Empty title="Tidak ada perangkat yang cocok" text="Ubah pencarian atau filter status." />}
    </section>
    {register && <Modal title="Daftarkan perangkat" onClose={() => setRegister(false)}>
      <form onSubmit={event => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const id = String(fields.get('id')).trim()
        const name = String(fields.get('name')).trim()
        if (!/^[a-z][a-z0-9-]{2,31}$/.test(id) || ['gateway', 'broker', 'system', 'all'].includes(id)) return setError('Gunakan ID 3–32 karakter yang dimulai dengan huruf kecil.')
        if (devices.some(device => device.id === id)) return setError('ID sudah terdaftar. Gunakan ID yang berbeda.')
        if (!name) return setError('Isi nama perangkat.')
        registerDevice(id, name, String(fields.get('description')).trim())
        setRegister(false)
        setQuery({})
        setSearch('')
      }}>
        <div className="form-flow">
          <label className="field"><span>ID perangkat</span><input name="id" required maxLength={32} placeholder="sightx-04" /></label>
          <label className="field"><span>Nama perangkat</span><input name="name" required maxLength={80} placeholder="Unit uji 04" /></label>
          <label className="field"><span>Deskripsi</span><textarea name="description" rows={2} maxLength={240} /></label>
          {error && <p className="field-error" role="alert">{error}</p>}
        </div>
        <div className="modal-actions"><button type="button" className="button" onClick={() => setRegister(false)}>Batal</button><button className="button primary">Daftarkan perangkat</button></div>
      </form>
    </Modal>}
  </>
}

const tabs = [
  ['live', 'Langsung'], ['history', 'Riwayat'], ['config', 'Konfigurasi'],
  ['commands', 'Perintah'], ['events', 'Event'], ['health', 'Kesehatan'],
]

export function DeviceDetail() {
  const { deviceId } = useParams()
  const { devices, account, setArchived, logs } = useDashboard()
  const [query, setQuery] = useSearchParams()
  const [archive, setArchive] = useState(false)
  const device = devices.find(item => item.id === deviceId)
  const tab = query.get('tab') ?? 'live'
  if (!device) return <Empty title="Perangkat tidak ditemukan" action={<Link className="button" to="/devices">Lihat perangkat</Link>} />
  const events = logs.filter(log => log.deviceId === deviceId && !log.audit)
  return <>
    <div className="page-head detail-head">
      <div><Link className="text-link breadcrumb" to="/devices">Perangkat</Link><h1>{device.name}</h1><p>{device.id}{device.description && ' · ' + device.description}</p></div>
      <div className="head-actions">
        {device.archived ? <span className="status">Diarsipkan</span> : <Connection state={device.connectivity} />}
        <span className="status status-sync">{device.activeVersion === device.version ? <><Check size={15} /> Tersinkron v{device.version}</> : <>Menunggu v{device.version}</>}</span>
        {account?.role === 'admin' && <button className="button" onClick={() => setArchive(true)}>{device.archived ? <RotateCcw size={16} /> : <Archive size={16} />}{device.archived ? 'Aktifkan' : 'Arsipkan'}</button>}
      </div>
    </div>
    <div className="tabs" aria-label="Data perangkat">{tabs.map(([key, label]) => <button key={key} className={tab === key ? 'active' : ''} aria-pressed={tab === key} onClick={() => setQuery({ tab: key })}>{label}</button>)}</div>
    {tab === 'live' && <Live device={device} events={events} />}
    {tab === 'history' && <HistoryView device={device} events={events} />}
    {tab === 'config' && <ConfigEditor key={device.id} device={device} />}
    {tab === 'commands' && <div className="detail-grid"><section className="surface"><div className="panel-head"><h2>Riwayat perintah</h2></div><CommandHistory device={device} /></section><CommandPanel device={device} /></div>}
    {tab === 'events' && <section className="surface"><div className="panel-head"><h2>Event perangkat</h2></div><EventList events={events} /></section>}
    {tab === 'health' && <DeviceHealth device={device} />}
    {archive && <Modal title={device.archived ? 'Aktifkan ' + device.name + '?' : 'Arsipkan ' + device.name + '?'} onClose={() => setArchive(false)}>
      <p className="modal-copy">{device.archived ? 'Perangkat akan tampil kembali pada daftar unit aktif.' : 'Perangkat dihapus dari daftar aktif. Riwayat pembacaan tetap tersedia.'}</p>
      <div className="modal-actions"><button className="button" onClick={() => setArchive(false)}>Batal</button><button className="button primary" onClick={() => { setArchived(device, !device.archived); setArchive(false) }}>{device.archived ? 'Aktifkan perangkat' : 'Arsipkan perangkat'}</button></div>
    </Modal>}
  </>
}

function Live({ device, events }: { device: Device; events: LogEntry[] }) {
  const { paused, step, now, preferences } = useDashboard()
  const { value, level, state } = deviceReading(device, step, paused)
  const samples = history(device, 300_000, now)
  if (state === 'live' && samples.length) samples[samples.length - 1].value = value
  return <div className="detail-grid">
    <div className="stack">
      <section className="surface">
        <div className="panel-head"><h2>Jarak terukur</h2><span className="caption">VL53L1X</span></div>
        <div className="instrument">
          <div className="instrument-head"><div className={state === 'offline' || state === 'stale' ? 'muted-reading' : ''}><strong>{value === null ? '—' : number(value)}</strong>{value !== null && <span>mm</span>}</div>{level && <LevelLabel level={level} />}</div>
          <RangeRuler config={device.activeConfig} value={value} state={state} showLegend />
          <p className="instrument-caption"><Info size={16} />{state === 'offline' ? 'Bacaan terakhir yang diketahui.' : state === 'empty' ? 'Menunggu pembacaan pertama.' : state === 'stale' ? 'Pembaruan pembacaan dijeda.' : qualities[device.quality]}</p>
        </div>
      </section>
      <div className="hardware-row"><HardwarePanels device={device} /></div>
      <section className="surface"><div className="panel-head"><h2>Jarak 5 menit terakhir</h2><Link className="text-link" to="?tab=history">Lihat riwayat</Link></div><div className="chart-panel"><TimeSeries samples={samples} config={device.activeConfig} zone={preferences.zone} events={events.map(event => ({ time: event.time, label: event.message }))} /></div></section>
      <section className="surface"><div className="panel-head"><h2>Event terbaru</h2></div><EventList events={events.slice(0, 4)} /></section>
    </div>
    <div className="stack"><CommandPanel device={device} /><Diagnostics device={device} /></div>
  </div>
}

function CommandPanel({ device }: { device: Device }) {
  const { account, commands, runCommand, paused, step } = useDashboard()
  const [duration, setDuration] = useState(1000)
  const [intensity, setIntensity] = useState(60)
  const [confirm, setConfirm] = useState(false)
  const [armed, setArmed] = useState(false)
  const phase = commands.find(item => item.deviceId === device.id)
  const busy = phase?.status === 'sent' || phase?.status === 'accepted'
  const blocked = account?.role === 'viewer' || device.archived || device.connectivity !== 'online' || paused || busy
  const activeAlert = deviceReading(device, step, paused).level !== 'clear'
  const disabled = blocked || activeAlert
  const help = account?.role === 'viewer' ? 'Peran Pengamat hanya dapat memantau perangkat.'
    : device.archived ? 'Perangkat telah diarsipkan.' : device.connectivity !== 'online' ? 'Sambungkan perangkat untuk mengirim perintah.'
      : paused ? 'Lanjutkan pembaruan untuk mengirim perintah.' : busy ? 'Menunggu hasil perintah.' : activeAlert ? 'Uji aktuator dan mulai ulang tersedia saat zona Bebas.' : ''
  return <section className="surface">
    <div className="panel-head"><h2>Uji perangkat</h2><span className="caption">Simulasi</span></div>
    <div className="panel-body command-panel">
      {help && <div className="inline-note"><Info size={16} />{help}</div>}
      <form onSubmit={event => {
        event.preventDefault()
        runCommand(device, 'Uji getaran', 'Uji getaran ' + number(duration) + ' ms pada ' + intensity + '%.')
      }}>
        <div className="form-grid pair">
          <label className="field"><span>Durasi (ms)</span><input required type="number" min={100} max={3000} value={duration || ''} onChange={event => setDuration(Number(event.target.value))} /></label>
          <label className="field"><span>Intensitas (%)</span><input required type="number" min={10} max={100} value={intensity || ''} onChange={event => setIntensity(Number(event.target.value))} /></label>
        </div>
        <button className="button full" disabled={disabled}><Vibrate size={16} />Uji getaran</button>
      </form>
      <button className="button full" disabled={disabled} onClick={() => runCommand(device, 'Uji buzzer', 'Uji buzzer 1.000 ms selesai.')}><Bell size={16} />Uji buzzer</button>
      <button className="button full" disabled={blocked} onClick={() => runCommand(device, device.muted ? 'Aktifkan buzzer' : 'Bisukan buzzer', '', !device.muted)}><BellOff size={16} />{device.muted ? 'Aktifkan buzzer' : 'Bisukan buzzer'}</button>
      <button className="button full" disabled={disabled} onClick={() => runCommand(device, 'Temukan perangkat')}><Cpu size={16} />Temukan perangkat</button>
      <button className="button full" disabled={blocked} onClick={() => runCommand(device, 'Minta status', 'Status terakhir simulator tersedia di tab Kesehatan.')}><Activity size={16} />Minta status</button>
      <button className="button full" disabled={disabled} onClick={() => { setConfirm(true); setArmed(false) }}><RotateCcw size={16} />Mulai ulang</button>
      {phase && <div className="command-result" role="status"><strong>{phase.name} · {commandStatus[phase.status]}</strong><span>{phase.detail}</span></div>}
    </div>
    {confirm && <Modal title={'Mulai ulang ' + device.name + '?'} onClose={() => setConfirm(false)}>
      <div className="form-flow"><p className="modal-copy">Pada perangkat fisik, peringatan jarak berhenti sementara selama proses mulai ulang.</p>
        <label className="checkbox"><input type="checkbox" checked={armed} onChange={event => setArmed(event.target.checked)} /> Saya memahami dampaknya</label></div>
      <div className="modal-actions"><button className="button" onClick={() => setConfirm(false)}>Batal</button><button className="button primary" disabled={!armed || disabled} onClick={() => { runCommand(device, 'Mulai ulang'); setConfirm(false) }}>Mulai ulang perangkat</button></div>
    </Modal>}
  </section>
}

const commandStatus = { sent: 'Dikirim', accepted: 'Diterima', completed: 'Selesai', rejected: 'Ditolak' }

function CommandHistory({ device }: { device: Device }) {
  const { commands, preferences } = useDashboard()
  const rows = commands.filter(item => item.deviceId === device.id)
  if (!rows.length) return <Empty title="Belum ada perintah" text="Perintah yang dijalankan akan muncul di sini." />
  return <ul className="timeline">{rows.map(item => <li key={item.id}><time>{timeLabel(item.time, preferences.zone)}</time><div><strong>{item.name} · {commandStatus[item.status]}</strong><small>{item.detail}</small></div></li>)}</ul>
}

function EventList({ events }: { events: LogEntry[] }) {
  const { preferences } = useDashboard()
  if (!events.length) return <Empty title="Belum ada event pada rentang ini" />
  return <ul className="timeline">{events.map(event => <li key={event.id}><time>{timeLabel(event.time, preferences.zone)}</time><div><strong>{event.message}</strong><small>{event.source}</small></div></li>)}</ul>
}

function HistoryView({ device, events }: { device: Device; events: LogEntry[] }) {
  const { now, preferences } = useDashboard()
  const [range, setRange] = useState(3_600_000)
  const [resolution, setResolution] = useState('auto')
  const points = resolution === 'raw' ? 180 : resolution === '5m' ? Math.max(2, Math.min(180, Math.ceil(range / 300_000))) : 90
  const samples = history(device, range, now, points)
  const within = events.filter(event => event.time >= now - range)
  const values = samples.flatMap(sample => sample.value === null ? [] : [sample.value])
  const average = values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null
  return <div className="stack">
    <section className="surface">
      <div className="panel-head"><div><h2>Riwayat jarak</h2><p>Sampel simulasi dalam rentang terpilih</p></div><button className="button" disabled={!values.length} onClick={() => downloadCsv(device.id + '-telemetri.csv', ['timestamp_utc', 'distance_mm'], samples.map(sample => [new Date(sample.time).toISOString(), sample.value]))}><Download size={17} />Unduh CSV</button></div>
      <div className="table-tools"><div className="segmented" role="group" aria-label="Rentang riwayat">
        {[[900_000, '15 mnt'], [3_600_000, '1 jam'], [21_600_000, '6 jam'], [86_400_000, '24 jam'], [604_800_000, '7 hari']].map(([value, label]) => <button key={value} aria-pressed={range === value} onClick={() => setRange(Number(value))}>{label}</button>)}
      </div><select aria-label="Resolusi riwayat" value={resolution} onChange={event => setResolution(event.target.value)}><option value="auto">Resolusi otomatis</option><option value="raw">Sampel rapat</option><option value="5m">Interval 5 menit</option></select></div>
      <div className="chart-panel"><TimeSeries samples={samples} config={device.activeConfig} zone={preferences.zone} events={within.map(event => ({ time: event.time, label: event.message }))} /></div>
    </section>
    <div className="detail-grid equal"><section className="surface"><div className="panel-head"><h2>Statistik rentang</h2></div><dl className="facts">
      <div><dt>Sampel dengan jarak</dt><dd>{number(values.length)}</dd></div>
      <div><dt>Jarak rata-rata</dt><dd>{average === null ? '—' : number(average) + ' mm'}</dd></div>
      <div><dt>Jarak minimum / maksimum</dt><dd>{values.length ? number(Math.min(...values)) + ' / ' + number(Math.max(...values)) + ' mm' : '—'}</dd></div>
    </dl></section><section className="surface"><div className="panel-head"><h2>Event pada rentang ini</h2></div><EventList events={within} /></section></div>
  </div>
}

function HardwarePanels({ device }: { device: Device }) {
  const { step } = useDashboard()
  const gps = simulatedGps(device, step)
  const power = simulatedPower(device, step)
  const hw = device.hardware
  const live = device.connectivity === 'online' && !device.archived
  return <>
    {hw && <section className="surface"><div className="panel-head"><h2>Perangkat keras</h2><Cpu size={17} /></div><dl className="facts">
      <div><dt>Pengendali</dt><dd>{hw.board}</dd></div>
      <div><dt>Sensor jarak</dt><dd>{hw.sensor}</dd></div>
      <div><dt>Sensor sentuh</dt><dd>{hw.touch}</dd></div>
      <div><dt>Aktuator</dt><dd>{hw.actuators}</dd></div>
      <div><dt>Pengisi daya</dt><dd>{hw.charger}</dd></div>
      <div><dt>Penaik tegangan</dt><dd>{hw.boost}</dd></div>
    </dl></section>}
    {gps && <section className="surface"><div className="panel-head"><h2>Lokasi GPS</h2><span className="caption">Data dummy · NEO-M8N</span></div><dl className="facts">
      <div><dt>Status fix</dt><dd>{gps.fix ? (live ? 'Terkunci' : 'Terakhir diketahui') : 'Belum terkunci'}</dd></div>
      <div><dt>Koordinat</dt><dd>{gps.fix ? gps.lat.toFixed(5) + ', ' + gps.lng.toFixed(5) : '—'}</dd></div>
      <div><dt>Satelit</dt><dd>{gps.satellites}</dd></div>
      <div><dt>HDOP</dt><dd>{gps.fix ? gps.hdop.toFixed(1) : '—'}</dd></div>
      <div><dt>Ketinggian</dt><dd>{gps.fix ? number(gps.altitude) + ' m' : '—'}</dd></div>
      <div><dt>Kecepatan</dt><dd>{gps.fix ? gps.speed.toFixed(1) + ' m/s' : '—'}</dd></div>
    </dl>{gps.fix && <p className="panel-body muted"><a className="text-link" target="_blank" rel="noreferrer" href={'https://www.openstreetmap.org/?mlat=' + gps.lat + '&mlon=' + gps.lng + '#map=18/' + gps.lat + '/' + gps.lng}>Buka di peta</a></p>}</section>}
    {power && <section className="surface"><div className="panel-head"><h2>Daya</h2><span className="caption">Data dummy</span></div><dl className="facts">
      <div><dt>Baterai</dt><dd>{power.battery}%{power.battery <= 20 ? ' · rendah' : ''}</dd></div>
      <div><dt>Tegangan baterai</dt><dd>{power.voltage.toFixed(2)} V</dd></div>
      <div><dt>Sumber</dt><dd>{power.source === 'baterai' ? 'Baterai' : power.source === 'usb-c' ? 'USB Type-C' : 'Micro USB'}</dd></div>
      <div><dt>Pengisian</dt><dd>{power.charging ? 'Mengisi' : 'Tidak mengisi'}</dd></div>
      <div><dt>Keluaran boost</dt><dd>{power.boostOut.toFixed(2)} V</dd></div>
    </dl></section>}
  </>
}

function Diagnostics({ device }: { device: Device }) {
  const { preferences } = useDashboard()
  return <section className="surface"><div className="panel-head"><h2>Diagnostik</h2><Gauge size={17} /></div><dl className="facts">
    <div><dt>Firmware</dt><dd>{device.lastSeen ? 'sim-0.1.0' : '—'}</dd></div>
    <div><dt>RSSI</dt><dd>{device.rssi === null ? 'Tidak terbaca' : device.rssi + ' dBm'}</dd></div>
    <div><dt>IP lokal</dt><dd>{device.ip ?? '—'}</dd></div>
    <div><dt>Terakhir terlihat</dt><dd>{device.connectivity === 'online' && !device.archived ? 'Baru saja' : device.lastSeen ? timeLabel(device.lastSeen, preferences.zone) : '—'}</dd></div>
    <div><dt>Status buzzer</dt><dd>{device.muted ? 'Dibisukan' : 'Aktif'}</dd></div>
    <div><dt>Kualitas sensor</dt><dd>{device.lastSeen ? qualities[device.quality] : '—'}</dd></div>
  </dl></section>
}

function DeviceHealth({ device }: { device: Device }) {
  const { account, setScenario } = useDashboard()
  return <div className="detail-grid equal">
    <div className="stack"><Diagnostics device={device} /><HardwarePanels device={device} /></div>
    <section className="surface"><div className="panel-head"><h2>Skenario perangkat</h2></div><div className="panel-body form-flow">
      <p className="muted">Ubah kondisi simulator untuk meninjau tampilan telemetri, gangguan, dan kontrol perangkat.</p>
      <label className="field"><span>Kondisi simulasi</span><select disabled={account?.role === 'viewer' || device.archived}
        value={device.connectivity === 'offline' ? 'offline' : device.connectivity === 'unknown' ? 'unknown' : device.quality === 'error' ? 'fault' : device.quality === 'no_target' ? 'no_target' : (device.distance ?? 0) > (device.activeConfig.caution + 70) ? 'clear' : 'near'}
        onChange={event => setScenario(device, event.target.value)}>
        <option value="unknown" disabled>Belum terhubung</option><option value="clear">Objek di luar zona waspada</option><option value="near">Objek mendekat</option><option value="no_target">Tidak ada pantulan</option><option value="fault">Sensor gagal</option><option value="offline">Tidak terhubung</option>
      </select></label>
    </div></section>
  </div>
}
