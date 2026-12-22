import { useState } from 'react'
import { Activity, AlertTriangle, Battery, BatteryCharging, Cable, MapPin, CircleCheck, Clock3, Cpu, Database, Radio, ScanLine, Server, Thermometer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Connection, Empty, LevelLabel, RangeRuler, SparkTrace } from '../../components/instruments'
import { useDashboard } from '../../app/DashboardProvider'
import { alertTypes, deviceReading, history, number, simulatedGps, simulatedPower, timeLabel, type Device } from '../../simulation/model'

export function Overview() {
  const { devices, alerts, now, paused, preferences } = useDashboard()
  const [filter, setFilter] = useState('all')
  const activeDevices = devices.filter(device => !device.archived)
  const online = activeDevices.filter(device => device.connectivity === 'online').length
  const open = alerts.filter(alert => alert.state !== 'resolved')
  const visible = activeDevices.filter(device => filter === 'all' || device.connectivity === filter)
  const date = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: preferences.zone }).format(now)

  return <>
    <div className="page-head overview-head">
      <div><div className="page-date"><Clock3 size={14} aria-hidden="true" />{date}</div><h1>Ringkasan</h1></div>
      <div className="overview-time"><span className={'signal-dot' + (paused ? ' is-paused' : '')} />{paused ? 'Pembaruan dijeda' : 'Pembaruan langsung'}</div>
    </div>
    <section className="summary" aria-label="Ringkasan jaringan">
      <Link to="/devices" className="summary-item"><div className="summary-icon"><Cpu size={19} /></div><div><span className="summary-label">Perangkat terdaftar</span><strong>{number(activeDevices.length)}</strong></div></Link>
      <Link to="/devices?status=online" className="summary-item"><div className="summary-icon tone-green"><Radio size={19} /></div><div><span className="summary-label">Terhubung</span><strong>{number(online)} <small>/ {number(activeDevices.length)}</small></strong></div></Link>
      <Link to="/alerts" className="summary-item"><div className="summary-icon tone-amber"><AlertTriangle size={19} /></div><div><span className="summary-label">Peringatan terbuka</span><strong>{number(open.length)}</strong></div></Link>
    </section>

    <div className="overview-grid">
      <section className="surface rack" aria-labelledby="rack-title">
        <div className="panel-head">
          <div><h2 id="rack-title">Perangkat</h2><p>Pembacaan jarak dan status koneksi</p></div>
          <Link className="text-link" to="/devices">Lihat semua</Link>
        </div>
        <div className="rack-toolbar">
          <div className="segmented" role="group" aria-label="Filter konektivitas">
            {[['all', 'Semua'], ['online', 'Terhubung'], ['offline', 'Tidak terhubung']].map(([key, label]) => <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}
          </div>
          <span className="toolbar-note"><Activity size={14} /> 60 dtk terakhir</span>
        </div>
        {visible.length ? visible.map(device => <DeviceStrip key={device.id} device={device} />) : <Empty title="Tidak ada perangkat pada filter ini" text="Ubah filter konektivitas untuk melihat perangkat lain." />}
        <div className="rack-legend" aria-label="Legenda zona jarak">
          <span><i className="zone-danger" />Bahaya</span><span><i className="zone-warning" />Peringatan</span>
          <span><i className="zone-caution" />Waspada</span><span><i className="zone-clear" />Bebas</span>
        </div>
      </section>
      <aside className="overview-side" aria-label="Status sistem">
        <section className="surface">
          <div className="panel-head aside-head"><h2>Peringatan sistem</h2><span className="count-pill">{open.length}</span></div>
          <div className="alert-mini-list">
            {open.length ? open.slice(0, 3).map(alert => <Link className="alert-mini" key={alert.id} to={'/alerts?id=' + alert.id}>
              <span className={'alert-mini-icon tone-' + (alert.severity === 'critical' ? 'red' : alert.severity === 'warning' ? 'amber' : 'blue')}>
                {alert.code === 'DEVICE_OFFLINE' ? <Cable size={17} /> : <AlertTriangle size={17} />}
              </span>
              <span><strong>{alertTypes[alert.code].title}</strong><small>{alert.deviceId} · {timeLabel(alert.time, preferences.zone).slice(0, 5)}</small></span>
              <span className={'severity severity-' + alert.severity}>{alert.severity === 'critical' ? 'Kritis' : alert.severity === 'warning' ? 'Waspada' : 'Info'}</span>
            </Link>) : <Empty title="Tidak ada peringatan terbuka" />}
          </div>
          <Link to="/alerts" className="panel-link">Buka pusat peringatan</Link>
        </section>
        <section className="surface">
          <div className="panel-head aside-head"><h2>Gateway</h2><span className="caption">Raspberry Pi 5</span></div>
          <div className="gateway-mini">
            <div><Server size={16} /><span>Broker MQTT</span><strong className="ok"><CircleCheck size={14} /> Terhubung</strong></div>
            <div><Database size={16} /><span>Database</span><strong className="ok"><CircleCheck size={14} /> Siap</strong></div>
            <div><Clock3 size={16} /><span>Waktu lokal</span><strong className="ok"><CircleCheck size={14} /> Sinkron</strong></div>
            <div><Thermometer size={16} /><span>Suhu CPU</span><strong>52 °C</strong></div>
          </div>
          <Link to="/system" className="panel-link">Diagnostik gateway</Link>
        </section>
      </aside>
    </div>
  </>
}

function DeviceStrip({ device }: { device: Device }) {
  const { step, paused, now, preferences } = useDashboard()
  const { value, level, state } = deviceReading(device, step, paused)
  const samples = history(device, 60_000, now, 39)
  const gps = simulatedGps(device, step)
  const power = simulatedPower(device, step)
  return <article className="device-strip">
    <div className="device-strip-head">
      <Link className="device-ident" to={'/devices/' + device.id}>
        <span className="device-icon"><Cpu size={18} /></span>
        <span><strong>{device.name}</strong><small>{device.id}</small></span>
      </Link>
      <Connection state={device.connectivity} />
      <Link to={'/devices/' + device.id} className="icon-button device-open" aria-label={'Buka ' + device.name}><ScanLine size={17} /></Link>
    </div>
    <div className="device-strip-body">
      <div className={'strip-reading' + (state === 'offline' || state === 'stale' ? ' muted-reading' : '')}>
        <div><strong>{value === null ? '—' : number(value)}</strong>{value !== null && <span>mm</span>}</div>
        {level ? <LevelLabel level={level} /> : <small>{device.quality === 'no_target' && state === 'live' ? 'Tanpa pantulan' : device.lastSeen ? 'Terakhir ' + timeLabel(device.lastSeen, preferences.zone).slice(0, 5) : 'Menunggu data'}</small>}
      </div>
      <RangeRuler config={device.activeConfig} value={value} state={state} />
      <div className="strip-trace"><SparkTrace samples={samples} color={state === 'offline' || paused ? 'gray' : 'blue'} /></div>
    </div>
    {(power || gps) && <div className={'strip-meta' + (device.connectivity === 'online' ? '' : ' is-muted')}>
      {power && <span className={power.battery <= 20 ? 'meta-low' : ''}>{power.charging ? <BatteryCharging size={14} /> : <Battery size={14} />}Baterai {power.battery}%{power.charging ? ' · mengisi' : ''} · {power.voltage.toFixed(2)} V</span>}
      {gps && <span><MapPin size={14} />{gps.fix ? 'GPS ' + gps.lat.toFixed(4) + ', ' + gps.lng.toFixed(4) + ' · ' + gps.satellites + ' sat' : 'GPS belum terkunci'}</span>}
      {device.hardware && <span><Cpu size={14} />{device.hardware.board}</span>}
    </div>}
  </article>
}
