import { useState } from 'react'
import { Plus, Save } from 'lucide-react'
import { alertTypes, newId, roleNames, severityNames, type Alert, type Role, type Severity } from '../../simulation/model'
import { useDashboard, type Account, type Preferences } from '../../app/DashboardProvider'

export function Settings() {
  const { account } = useDashboard()
  const [tab, setTab] = useState('notifications')
  const admin = account?.role === 'admin'
  return <>
    <div className="page-head"><div><h1>Pengaturan</h1><p>Preferensi sesi dan konfigurasi simulator</p></div></div>
    <div className="tabs">{[['notifications', 'Notifikasi saya'], ...(admin ? [['users', 'Pengguna'], ['rules', 'Aturan peringatan'], ['system', 'Sistem']] : [])].map(([id, label]) => <button key={id} aria-pressed={id === tab} className={id === tab ? 'active' : ''} onClick={() => setTab(id)}>{label}</button>)}</div>
    {tab === 'notifications' && <PreferenceForm mode="notifications" />}
    {admin && tab === 'users' && <Accounts />}
    {admin && tab === 'rules' && <Rules />}
    {admin && tab === 'system' && <PreferenceForm mode="system" />}
  </>
}

function PreferenceForm({ mode }: { mode: 'notifications' | 'system' }) {
  const { preferences, savePreferences } = useDashboard()
  const [draft, setDraft] = useState(preferences)
  const [saved, setSaved] = useState(false)
  function update<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    setSaved(false)
    setDraft(current => ({ ...current, [key]: value }))
  }
  return <form className="surface settings-panel" onSubmit={event => { event.preventDefault(); savePreferences(draft); setSaved(true) }}>
    <div className="panel-head"><h2>{mode === 'notifications' ? 'Pemberitahuan' : 'Pengaturan gateway simulasi'}</h2></div>
    <div className="panel-body form-flow">
      {mode === 'notifications' ? <>
        <label className="checkbox"><input type="checkbox" checked={draft.toasts} onChange={event => update('toasts', event.target.checked)} /> Tampilkan pemberitahuan di layar</label>
        <label className="checkbox"><input type="checkbox" checked={draft.sound} onChange={event => update('sound', event.target.checked)} /> Bunyi untuk peringatan kritis</label>
        <label className="field"><span>Tingkat minimum</span><select value={draft.minimum} onChange={event => update('minimum', event.target.value as Severity)}>{Object.entries(severityNames).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
      </> : <div className="form-grid pair">
        <label className="field"><span>Zona waktu</span><select value={draft.zone} onChange={event => update('zone', event.target.value)}><option value="Asia/Jakarta">Jakarta (WIB)</option><option value="Asia/Makassar">Makassar (WITA)</option><option value="Asia/Jayapura">Jayapura (WIT)</option><option value="UTC">UTC</option></select></label>
        <label className="field"><span>Retensi data mentah (hari)</span><input type="number" min={1} max={31} required value={draft.retention || ''} onChange={event => update('retention', Number(event.target.value))} /></label>
        <label className="field"><span>Batas waktu offline (dtk)</span><input type="number" min={15} max={600} required value={draft.timeout || ''} onChange={event => update('timeout', Number(event.target.value))} /></label>
        <label className="field"><span>Interval simpan (ms)</span><input type="number" min={200} max={10000} required value={draft.storage || ''} onChange={event => update('storage', Number(event.target.value))} /></label>
      </div>}
      <div className="form-actions"><span role="status">{saved ? 'Pengaturan disimpan.' : ''}</span><button className="button primary"><Save size={16} />Simpan pengaturan</button></div>
    </div>
  </form>
}

function Rules() {
  const { rules, saveRules } = useDashboard()
  const [draft, setDraft] = useState(rules)
  const [saved, setSaved] = useState(false)
  function change(code: Alert['code'], update: Partial<(typeof rules)[Alert['code']]>) {
    setSaved(false)
    setDraft(current => ({ ...current, [code]: { ...current[code], ...update } }))
  }
  return <form className="surface" onSubmit={event => { event.preventDefault(); saveRules(draft); setSaved(true) }}>
    <div className="panel-head"><h2>Aturan peringatan simulasi</h2></div>
    <div className="table-scroll"><table><thead><tr><th>Aturan</th><th>Aktif</th><th>Tingkat</th><th>Jeda ulang (dtk)</th></tr></thead><tbody>
      {(Object.keys(draft) as Alert['code'][]).map(code => <tr key={code}>
        <td><strong>{alertTypes[code].title}</strong><small className="log-code">{code}</small></td>
        <td><input type="checkbox" aria-label={'Aktifkan ' + alertTypes[code].title} checked={draft[code].enabled} onChange={event => change(code, { enabled: event.target.checked })} /></td>
        <td><select aria-label={'Tingkat ' + alertTypes[code].title} value={draft[code].severity} onChange={event => change(code, { severity: event.target.value as Severity })}>{Object.entries(severityNames).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></td>
        <td><input type="number" min={0} max={3600} required aria-label={'Jeda ulang ' + alertTypes[code].title} value={draft[code].cooldown} onChange={event => change(code, { cooldown: Number(event.target.value) })} /></td>
      </tr>)}
    </tbody></table></div>
    <div className="panel-body form-actions"><span role="status">{saved ? 'Aturan disimpan.' : ''}</span><button className="button primary"><Save size={16} />Simpan aturan</button></div>
  </form>
}

function Accounts() {
  const { account, accounts, saveAccounts } = useDashboard()
  const [draft, setDraft] = useState(accounts)
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(false)
  function update(id: string, values: Partial<Account>) {
    setSaved(false)
    setDraft(items => items.map(item => item.id === id ? { ...item, ...values } : item))
  }
  return <section className="surface">
    <div className="panel-head"><h2>Akun simulasi</h2></div>
    <div className="table-scroll"><table><thead><tr><th>Nama</th><th>Peran</th><th>Aktif</th></tr></thead><tbody>
      {draft.map(item => <tr key={item.id}><td><strong>{item.name}</strong>{item.id === account?.id && <small className="log-code">Sesi saat ini</small>}</td>
        <td><select aria-label={'Peran ' + item.name} disabled={item.id === account?.id} value={item.role} onChange={event => update(item.id, { role: event.target.value as Role })}>{Object.entries(roleNames).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></td>
        <td><input type="checkbox" aria-label={'Aktifkan ' + item.name} disabled={item.id === account?.id} checked={item.enabled} onChange={event => update(item.id, { enabled: event.target.checked })} /></td>
      </tr>)}
    </tbody></table></div>
    <div className="panel-body form-flow">
      <form className="form-actions start" onSubmit={event => {
        event.preventDefault()
        if (!name.trim()) return
        setDraft(items => [...items, { id: newId(), name: name.trim(), role: 'viewer', enabled: true }])
        setName('')
        setSaved(false)
      }}><label className="field"><span>Nama akun baru</span><input maxLength={60} required value={name} onChange={event => setName(event.target.value)} /></label><button className="button"><Plus size={16} />Tambah akun</button></form>
      <div className="form-actions"><span role="status">{saved ? 'Akun disimpan.' : ''}</span><button className="button primary" onClick={() => { saveAccounts(draft); setSaved(true) }}><Save size={16} />Simpan akun</button></div>
    </div>
  </section>
}
