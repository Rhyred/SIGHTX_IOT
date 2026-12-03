import { Activity, Check, Clock3, Cpu, Database, HardDrive, Radio, Server, Thermometer } from 'lucide-react'
import { SparkTrace } from '../../components/instruments'
import { number } from '../../simulation/model'
import { useDashboard } from '../../app/DashboardProvider'

export function System() {
  const { devices, step, preferences, paused } = useDashboard()
  const cpu = 22 + Math.round(Math.sin(step / 7) * 4)
  const temperature = 52 + Math.round(Math.sin(step / 15))
  const clients = devices.filter(device => !device.archived && device.connectivity === 'online').length + 1
  const metrics = [
    { icon: Server, name: 'Backend', value: 'Siap', limit: 'FastAPI' },
    { icon: Radio, name: 'Broker MQTT', value: 'Terhubung', limit: 'Mosquitto' },
    { icon: Database, name: 'Database', value: 'Siap', limit: 'PostgreSQL' },
    { icon: Clock3, name: 'Sinkron waktu', value: 'Sinkron', limit: preferences.zone },
    { icon: Cpu, name: 'Beban CPU', value: cpu + '%', limit: 'Target 30%', trace: cpu },
    { icon: Activity, name: 'Memori', value: '1,2 / 4 GB', limit: 'Target 2 GB', trace: 30 },
    { icon: HardDrive, name: 'Penyimpanan', value: '28%', limit: 'Ambang 95%', trace: 28 },
    { icon: Thermometer, name: 'Suhu CPU', value: temperature + ' °C', limit: 'Target 70 °C', trace: temperature },
    { icon: Server, name: 'Antrean ingest', value: '0 pesan', limit: 'Batas 10.000' },
    { icon: Radio, name: 'Klien broker', value: number(clients), limit: 'Perangkat dan backend', trace: clients },
  ]
  return <>
    <div className="page-head"><div><h1>Sistem</h1><p>Diagnostik gateway dan layanan lokal</p></div><span className="status status-online"><Check size={15} /> {paused ? 'Snapshot simulasi' : 'Gateway simulasi'}</span></div>
    <section className="surface">
      <div className="panel-head"><div><h2>Kesehatan gateway</h2><p>Raspberry Pi 5 · 192.168.4.1</p></div></div>
      <div className="table-scroll"><table className="system-table"><thead><tr><th>Pemeriksaan</th><th>Nilai</th><th>Acuan</th><th>Tren 1 jam</th></tr></thead><tbody>
        {metrics.map(({ icon: Icon, name, value, limit, trace }) => <tr key={name}>
          <td><span className="metric-name"><Icon size={18} />{name}</span></td><td><strong>{value}</strong></td><td className="muted">{limit}</td>
          <td>{trace === undefined ? <span className="muted">—</span> : <SparkTrace samples={Array.from({ length: 30 }, (_, i) => ({ time: i, value: trace + 4 * Math.sin((i + step) / 4) + 2 * Math.sin(i * 1.6) }))} />}</td>
        </tr>)}
      </tbody></table></div>
    </section>
  </>
}
