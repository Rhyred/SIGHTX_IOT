import { useState } from 'react'
import { AlertTriangle, Check } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Empty } from '../../components/instruments'
import { alertStates, alertTypes, severityNames, timeLabel } from '../../simulation/model'
import { useDashboard } from '../../app/DashboardProvider'

export function Alerts() {
  const { account, alerts, devices, preferences, setAlertState } = useDashboard()
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState('open')
  const [severity, setSeverity] = useState('all')
  const [device, setDevice] = useState('all')
  const visible = alerts.filter(alert =>
    (filter === 'all' || (filter === 'open' ? alert.state !== 'resolved' : alert.state === filter)) &&
    (severity === 'all' || alert.severity === severity) && (device === 'all' || alert.deviceId === device),
  )
  const selected = alerts.find(alert => alert.id === params.get('id')) ?? visible[0]
  const canChange = account?.role !== 'viewer'
  return <>
    <div className="page-head"><div><h1>Peringatan sistem</h1><p>Gangguan perangkat dan koneksi yang perlu ditinjau</p></div></div>
    <div className="detail-grid alert-grid">
      <section className="surface">
        <div className="table-tools">
          <select aria-label="Status peringatan" value={filter} onChange={event => { setFilter(event.target.value); setParams({}) }}><option value="open">Belum selesai</option><option value="active">Terbuka</option><option value="acknowledged">Diakui</option><option value="resolved">Selesai</option><option value="all">Semua status</option></select>
          <select aria-label="Tingkat peringatan" value={severity} onChange={event => { setSeverity(event.target.value); setParams({}) }}><option value="all">Semua tingkat</option>{Object.entries(severityNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          <select aria-label="Perangkat peringatan" value={device} onChange={event => { setDevice(event.target.value); setParams({}) }}><option value="all">Semua perangkat</option>{devices.map(item => <option key={item.id} value={item.id}>{item.id}</option>)}</select>
        </div>
        {visible.length ? <div className="table-scroll"><table><thead><tr><th>Peringatan</th><th>Perangkat</th><th>Status</th><th>Waktu</th></tr></thead><tbody>
          {visible.map(alert => <tr key={alert.id} className={selected?.id === alert.id ? 'selected-row' : ''}>
            <td><button type="button" className="table-link" onClick={() => setParams({ id: alert.id })} aria-pressed={selected?.id === alert.id}>{alertTypes[alert.code].title}</button><span className={'severity severity-' + alert.severity}>{severityNames[alert.severity]}</span></td>
            <td><Link className="text-link" to={'/devices/' + alert.deviceId}>{alert.deviceId}</Link></td><td>{alertStates[alert.state]}</td><td>{timeLabel(alert.time, preferences.zone)}</td>
          </tr>)}
        </tbody></table></div> : <Empty title="Tidak ada peringatan pada filter ini" />}
      </section>
      <section className="surface">
        <div className="panel-head"><h2>Detail peringatan</h2><AlertTriangle size={18} /></div>
        {selected ? <div className="panel-body form-flow">
          <div><span className={'severity severity-' + selected.severity}>{severityNames[selected.severity]}</span><h3>{alertTypes[selected.code].title}</h3><p>{alertTypes[selected.code].detail}</p></div>
          <dl className="facts compact"><div><dt>Kode</dt><dd>{selected.code}</dd></div><div><dt>Kejadian</dt><dd>{selected.count}</dd></div><div><dt>Status</dt><dd>{alertStates[selected.state]}</dd></div></dl>
          <div className="inline-note">{alertTypes[selected.code].check}</div>
          {canChange && selected.state !== 'resolved' && <div className="form-actions">
            <button className="button" disabled={selected.state === 'acknowledged'} onClick={() => setAlertState(selected, 'acknowledged')}>Akui</button>
            <button className="button primary" onClick={() => setAlertState(selected, 'resolved')}><Check size={16} />Selesaikan</button>
          </div>}
        </div> : <Empty title="Pilih peringatan untuk melihat detail" />}
      </section>
    </div>
  </>
}
