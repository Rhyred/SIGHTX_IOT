import { useState } from 'react'
import { AlertTriangle, RotateCcw, Save } from 'lucide-react'
import { Modal, RangeRuler } from '../../components/instruments'
import { number, timeLabel, type Device, type DeviceConfig } from '../../simulation/model'
import { useDashboard } from '../../app/DashboardProvider'

type NumericKey = { [K in keyof DeviceConfig]: DeviceConfig[K] extends number ? K : never }[keyof DeviceConfig]
const thresholds = [
  { key: 'danger', label: 'Bahaya', color: 'danger' },
  { key: 'warning', label: 'Peringatan', color: 'warning' },
  { key: 'caution', label: 'Waspada', color: 'caution' },
] as const

const units: Record<string, string> = { hysteresis: 'Histeresis', period: 'Jeda antarukur', timing: 'Anggaran waktu', offset: 'Offset', telemetry: 'Interval telemetri' }

export function ConfigEditor({ device }: { device: Device }) {
  const { account, publishConfig, preferences } = useDashboard()
  const [draft, setDraft] = useState(device.config)
  const [confirm, setConfirm] = useState<'save' | 'rollback' | null>(null)
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null)
  const [report, setReport] = useState('')
  const readonly = account?.role === 'viewer' || device.archived
  const changed = (Object.keys(draft) as (keyof DeviceConfig)[]).filter(key => draft[key] !== device.config[key])
  const previous = device.revisions.find(revision => revision.version === selectedVersion && revision.version !== device.version)
  const errors = validate(draft)
  const reducedMargin = thresholds.some(({ key }) => draft[key] < device.config[key]) ||
    draft.dangerIntensity < device.config.dangerIntensity || (device.config.buzzer && !draft.buzzer)

  function update<K extends keyof DeviceConfig>(key: K, value: DeviceConfig[K]) {
    setDraft(current => ({ ...current, [key]: value }))
    setReport('')
  }

  function input(key: NumericKey, label: string, min: number, max: number) {
    return <label className="field"><span>{label}</span><input type="number" min={min} max={max} required value={Number.isNaN(draft[key]) ? '' : draft[key]} onChange={event => update(key, event.target.valueAsNumber)} /></label>
  }

  function publish(config: DeviceConfig) {
    publishConfig(device, config)
    setDraft(config)
    setConfirm(null)
    setReport('Konfigurasi v' + (device.version + 1) + ' diterbitkan ke simulator.')
  }

  return <div className="stack">
    <form className="stack" onSubmit={event => {
      event.preventDefault()
      if (readonly || !changed.length || errors.length) return
      if (reducedMargin) setConfirm('save')
      else publish(draft)
    }}>
      <section className="surface">
        <div className="panel-head"><div><h2>Ambang zona</h2><p>Konfigurasi aktif v{device.activeVersion} · versi terbaru v{device.version}</p></div><span className="caption">Milimeter</span></div>
        <fieldset disabled={readonly} className="panel-body configuration-controls">
          <RangeRuler config={Number.isFinite(draft.max) && draft.max > 0 ? draft : device.config} value={null} showLegend />
          <div className="form-grid four">
            {thresholds.map(({ key, label, color }, index) => {
              const min = index === 0 ? draft.min : draft[thresholds[index - 1].key] + draft.hysteresis
              const max = index === 2 ? draft.max : draft[thresholds[index + 1].key] - draft.hysteresis
              const validRange = Number.isFinite(min) && Number.isFinite(max) && max >= min && Number.isFinite(draft[key])
              return <div className={'threshold-control threshold-' + color} key={key}>
                {input(key, label + ' (mm)', 40, 4000)}
                <input type="range" aria-label={'Geser ambang ' + label} aria-valuetext={number(draft[key]) + ' milimeter'} min={validRange ? min : 40} max={validRange ? max : 4000} step={10}
                  value={Number.isFinite(draft[key]) ? draft[key] : device.config[key]} disabled={!validRange}
                  onChange={event => update(key, event.target.valueAsNumber)} onKeyDown={event => {
                    if (!event.shiftKey || !['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
                    event.preventDefault()
                    const step = ['ArrowRight', 'ArrowUp'].includes(event.key) ? 100 : -100
                    update(key, Math.min(max, Math.max(min, draft[key] + step)))
                  }} />
              </div>
            })}
            {input('hysteresis', 'Histeresis (mm)', 10, 500)}
          </div>
        </fieldset>
      </section>
      <div className="detail-grid equal">
        <section className="surface"><div className="panel-head"><h2>Sensor</h2></div><fieldset disabled={readonly} className="panel-body form-grid pair">
          <label className="field"><span>Mode jarak</span><select value={draft.mode} onChange={event => update('mode', event.target.value === 'short' ? 'short' : 'long')}><option value="long">Jauh</option><option value="short">Dekat</option></select></label>
          {input('timing', 'Anggaran waktu (ms)', 20, 500)}
          {input('period', 'Jeda antarukur (ms)', 20, 2000)}
          {input('offset', 'Offset (mm)', -200, 200)}
          {input('min', 'Jarak valid minimum (mm)', 40, 3990)}
          {input('max', 'Jarak valid maksimum (mm)', 50, 4000)}
          {input('faultTimeout', 'Batas waktu gagal (ms)', 100, 10000)}
          {input('unreliableHold', 'Tahan data tidak stabil (ms)', 100, 10000)}
          {input('escalate', 'Sampel untuk naik zona', 1, 20)}
          {input('deescalate', 'Sampel untuk turun zona', 1, 20)}
        </fieldset></section>
        <div className="stack">
          <section className="surface"><div className="panel-head"><h2>Umpan balik</h2></div><fieldset disabled={readonly} className="panel-body form-grid pair">
            <label className="checkbox"><input type="checkbox" checked={draft.vibration} onChange={event => update('vibration', event.target.checked)} /> Getaran aktif</label>
            <label className="checkbox"><input type="checkbox" checked={draft.buzzer} onChange={event => update('buzzer', event.target.checked)} /> Buzzer aktif</label>
            {input('cautionIntensity', 'Getaran waspada (%)', 0, 100)}
            {input('warningIntensity', 'Getaran peringatan (%)', 0, 100)}
            {input('dangerIntensity', 'Getaran bahaya (%)', 50, 100)}
            {input('frequency', 'Frekuensi buzzer (Hz)', 100, 5000)}
          </fieldset></section>
          <section className="surface"><div className="panel-head"><h2>Telemetri dan sentuhan</h2></div><fieldset disabled={readonly} className="panel-body form-grid pair">
            {input('telemetry', 'Interval telemetri (ms)', 100, 10000)}
            {input('health', 'Interval kesehatan (dtk)', 5, 300)}
            {input('tap', 'Batas ketuk (ms)', 50, 1000)}
            {input('hold', 'Tekan lama (ms)', 100, 5000)}
          </fieldset></section>
        </div>
      </div>
      <section className="surface panel-body form-flow">
        {changed.length > 0 && <div className="config-diff"><strong>Perubahan konfigurasi</strong><ul>{changed.map(key => <li key={key}>{thresholds.find(item => item.key === key)?.label ?? units[key] ?? fieldNames[key]}: {display(device.config[key])} → {display(draft[key])}</li>)}</ul></div>}
        {errors.length > 0 && <ul className="field-errors">{errors.map(error => <li key={error}>{error}</li>)}</ul>}
        {reducedMargin && <div className="inline-note note-warning"><AlertTriangle size={17} />Perubahan mengurangi jarak peringatan, membatasi getaran, atau menonaktifkan buzzer.</div>}
        <div className="form-actions"><span role="status">{report || (readonly ? 'Konfigurasi hanya-baca.' : device.activeVersion !== device.version ? 'Menunggu perangkat menerapkan versi terbaru.' : 'Konfigurasi tersinkron.')}</span>
          <button type="button" className="button" disabled={!changed.length} onClick={() => { setDraft(device.config); setReport('') }}>Batalkan perubahan</button>
          <button className="button primary" disabled={readonly || !changed.length || errors.length > 0}><Save size={16} />Simpan konfigurasi</button>
        </div>
      </section>
    </form>
    <section className="surface"><div className="panel-head"><h2>Riwayat versi</h2></div><div className="panel-body form-actions">
      <label className="field"><span>Versi sebelumnya</span><select disabled={readonly || device.revisions.length < 2} value={selectedVersion ?? ''} onChange={event => setSelectedVersion(event.target.value === '' ? null : Number(event.target.value))}>
        <option value="">Pilih versi</option>{device.revisions.filter(item => item.version !== device.version).map(item => <option key={item.version} value={item.version}>v{item.version} · {new Date(item.time).toLocaleDateString('id-ID')} {timeLabel(item.time, preferences.zone)}</option>)}
      </select></label>
      <button className="button" disabled={readonly || !previous} onClick={() => setConfirm('rollback')}><RotateCcw size={16} />Pulihkan versi</button>
    </div></section>
    {confirm && <Modal title={confirm === 'save' ? 'Kirim konfigurasi ini?' : 'Pulihkan konfigurasi v' + selectedVersion + '?'} onClose={() => setConfirm(null)}>
      <p className="modal-copy">{confirm === 'save' ? 'Perubahan ini dapat memperlambat atau mengurangi umpan balik. Konfirmasi untuk menerbitkannya ke simulator.' : 'Pengaturan lama akan diterbitkan kembali sebagai versi v' + (device.version + 1) + '.'}</p>
      <div className="modal-actions"><button className="button" onClick={() => setConfirm(null)}>Kembali</button><button className="button primary" onClick={() => {
        if (confirm === 'save') publish(draft)
        else if (previous) publish(previous.config)
      }}>{confirm === 'save' ? 'Tetap kirim konfigurasi' : 'Terbitkan versi baru'}</button></div>
    </Modal>}
  </div>
}

function validate(config: DeviceConfig) {
  const errors: string[] = []
  if (Object.values(config).some(value => typeof value === 'number' && !Number.isFinite(value))) errors.push('Lengkapi semua nilai konfigurasi.')
  if (!(config.danger >= config.min && config.warning - config.danger >= config.hysteresis &&
    config.caution - config.warning >= config.hysteresis && config.caution <= config.max)) {
    errors.push('Urutkan Bahaya, Peringatan, dan Waspada sesuai rentang sensor dengan selisih minimal sebesar histeresis.')
  }
  if (config.period < config.timing || (config.mode === 'long' && config.timing < 33)) errors.push('Sesuaikan anggaran waktu dengan mode sensor dan jeda antarukur.')
  if (!config.vibration || config.dangerIntensity < 50) errors.push('Getaran bahaya harus aktif dengan intensitas minimal 50%.')
  if (config.tap >= config.hold) errors.push('Durasi tekan lama harus lebih besar dari batas ketuk.')
  return errors
}

const fieldNames: Partial<Record<keyof DeviceConfig, string>> = {
  mode: 'Mode jarak', min: 'Jarak minimum', max: 'Jarak maksimum', faultTimeout: 'Batas waktu gagal',
  unreliableHold: 'Tahan data tidak stabil', escalate: 'Sampel naik zona', deescalate: 'Sampel turun zona',
  vibration: 'Getaran', cautionIntensity: 'Getaran waspada', warningIntensity: 'Getaran peringatan',
  dangerIntensity: 'Getaran bahaya', buzzer: 'Buzzer', frequency: 'Frekuensi buzzer',
  health: 'Interval kesehatan', tap: 'Batas ketuk', hold: 'Tekan lama',
}

function display(value: DeviceConfig[keyof DeviceConfig]) {
  if (typeof value === 'number') return number(value)
  if (typeof value === 'boolean') return value ? 'Aktif' : 'Nonaktif'
  return value === 'long' ? 'Jauh' : 'Dekat'
}
