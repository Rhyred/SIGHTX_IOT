import { useEffect, useRef, useState } from 'react'
import { Activity, Bell, ChevronDown, Cpu, FlaskConical, Glasses, Info, LayoutGrid, List, LogOut, Menu, Pause, Play, Server, Settings2, TriangleAlert, X } from 'lucide-react'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Empty } from '../components/instruments'
import { Alerts } from '../features/alerts/Alerts'
import { AlertToast } from '../features/alerts/AlertToast'
import { DeviceDetail, Devices } from '../features/devices/Devices'
import { Logs } from '../features/logs/Logs'
import { Overview } from '../features/overview/Overview'
import { Settings } from '../features/settings/Settings'
import { System } from '../features/system/System'
import { connections, getLevel, levels, roleNames } from '../simulation/model'
import { useDashboard } from './DashboardProvider'

const navigation = [
  { path: '/', label: 'Ringkasan', icon: LayoutGrid },
  { path: '/devices', label: 'Perangkat', icon: Cpu },
  { path: '/alerts', label: 'Peringatan', icon: TriangleAlert },
  { path: '/logs', label: 'Log', icon: List },
  { path: '/system', label: 'Sistem', icon: Activity },
  { path: '/settings', label: 'Pengaturan', icon: Settings2 },
]

function Brand() {
  return <Link to="/" className="brand" aria-label="SIGHTX, ringkasan"><span className="brand-mark"><Glasses size={23} strokeWidth={1.8} /></span><span><strong>SIGHT<span>X</span></strong><small>MEJA UJI IoT</small></span></Link>
}

function Shell() {
  const { account, alerts, devices, paused, togglePause, signOut } = useDashboard()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [menu, setMenu] = useState(false)
  const [profile, setProfile] = useState(false)
  const open = alerts.filter(alert => alert.state !== 'resolved').length
  const current = navigation.find(item => item.path === '/' ? pathname === '/' : pathname.startsWith(item.path))?.label ?? 'Dashboard'

  const first = useRef(true)
  const previous = useRef<Record<string, string>>({})
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    setMenu(false)
    setProfile(false)
    window.scrollTo(0, 0)
    document.title = current + ' · SIGHTX'
    // Pindahkan fokus ke konten setelah pindah halaman agar pembaca layar membacakan halaman baru.
    if (first.current) first.current = false
    else document.getElementById('content')?.focus({ preventScroll: true })
  }, [pathname, current])

  // Umumkan perubahan level jarak (bukan setiap nilai) lewat live region sopan.
  useEffect(() => {
    const changes: string[] = []
    for (const device of devices) {
      const level = getLevel(device, device.distance)
      const text = level ? levels[level] : device.connectivity === 'online' ? 'Belum ada bacaan' : connections[device.connectivity]
      if (previous.current[device.id] !== undefined && previous.current[device.id] !== text && !device.archived) changes.push(device.name + ': ' + text)
      previous.current[device.id] = text
    }
    if (changes.length) setAnnouncement(changes.join('. '))
  }, [devices])

  if (!account) return <Navigate to="/login" replace />
  return <div className="shell">
    <a className="skip-link" href="#content">Lompat ke konten</a>
    {menu && <button className="scrim" onClick={() => setMenu(false)} aria-label="Tutup navigasi" />}
    <aside className={'sidebar' + (menu ? ' is-open' : '')}>
      <div className="sidebar-brand"><Brand /><button className="mobile-close icon-button" onClick={() => setMenu(false)} aria-label="Tutup navigasi"><X size={20} /></button></div>
      <nav aria-label="Navigasi utama">
        {navigation.filter(item => item.path !== '/logs' || account.role !== 'viewer').map(({ path, label, icon: Icon }) => (
          <NavLink key={path} to={path} end={path === '/'}><Icon size={19} strokeWidth={1.8} /><span>{label}</span>{path === '/alerts' && open > 0 && <small>{open}</small>}</NavLink>
        ))}
      </nav>
      <Link to="/system" className="sidebar-gateway">
        <div className="sidebar-server"><Server size={17} /></div>
        <div><strong>Gateway lokal</strong><span><i className="signal-dot" />Terhubung</span></div>
      </Link>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="topbar-location">
          <button className="mobile-trigger icon-button" type="button" aria-expanded={menu} aria-label="Buka navigasi" onClick={() => setMenu(true)}><Menu size={22} /></button>
          <span className="topbar-root">Meja uji</span><span className="topbar-divider" aria-hidden="true">/</span><strong>{current}</strong>
        </div>
        <div className="topbar-actions">
          <span className="simulation-label" title="Data dan aksi berjalan di simulator browser"><FlaskConical size={15} />Simulasi</span>
          <button type="button" className="icon-button live-toggle" aria-pressed={paused} onClick={togglePause} aria-label="Jeda pembaruan langsung" title={paused ? 'Lanjutkan pembaruan' : 'Jeda pembaruan'}>{paused ? <Play size={17} /> : <Pause size={17} />}</button>
          <Link className="icon-button bell-link" to="/alerts" aria-label={'Peringatan sistem, ' + open + ' terbuka'}><Bell size={19} />{open > 0 && <i />}</Link>
          <div className="profile" onKeyDown={event => { if (event.key === 'Escape') setProfile(false) }}>
            <button type="button" className="profile-trigger" aria-expanded={profile} onClick={() => setProfile(!profile)}>
              <span className="avatar">{account.name.slice(0, 2).toUpperCase()}</span><span className="profile-name">{account.name}</span><ChevronDown size={14} />
            </button>
            {profile && <div className="profile-popover"><div><strong>{account.name}</strong><small>{roleNames[account.role]} · sesi simulasi</small></div>
              <Link to="/settings" onClick={() => setProfile(false)}><Settings2 size={16} />Pengaturan</Link>
              <button type="button" onClick={() => { signOut(); navigate('/login') }}><LogOut size={16} />Keluar / ganti peran</button>
            </div>}
          </div>
        </div>
      </header>
      {paused && <div className="connection-banner" role="status"><Pause size={16} /> Pembaruan dijeda. Angka di layar adalah data terakhir yang diketahui. <button className="text-link" type="button" onClick={togglePause}>Lanjutkan</button></div>}
      <main id="content" className="content" tabIndex={-1}><Outlet /></main>
      <footer className="safety"><Info size={17} aria-hidden="true" /><p>Dashboard memantau dan mengatur. Peringatan jarak dijalankan oleh perangkat. Saat perangkat terputus, kondisinya tidak dapat dipastikan dari sini.</p></footer>
    </div>
    <AlertToast />
    <div className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</div>
  </div>
}

function Login() {
  const { accounts, signIn } = useDashboard()
  const navigate = useNavigate()
  const [id, setId] = useState('')
  const enabled = accounts.filter(account => account.enabled)
  const selected = enabled.find(account => account.id === id) ?? enabled[0]
  return <main className="login">
    <div className="login-panel">
      <Brand />
      <form className="surface" onSubmit={event => {
        event.preventDefault()
        if (!selected) return
        signIn(selected.id)
        navigate('/', { replace: true })
      }}>
        <span className="simulation-label"><FlaskConical size={15} />Simulasi</span>
        <h1>Masuk ke SIGHTX</h1>
        <p>Pilih akun simulasi untuk membuka meja uji dengan izin sesuai perannya.</p>
        <label className="field"><span>Akun</span><select value={selected?.id ?? ''} onChange={event => setId(event.target.value)}>
          {enabled.map(account => <option key={account.id} value={account.id}>{account.name} · {roleNames[account.role]}</option>)}
        </select></label>
        <button className="button primary" disabled={!selected}>Masuk</button>
      </form>
    </div>
  </main>
}

export function App() {
  return <Routes>
    <Route path="/login" element={<Login />} />
    <Route element={<Shell />}>
      <Route index element={<Overview />} />
      <Route path="devices" element={<Devices />} />
      <Route path="devices/:deviceId" element={<DeviceDetail />} />
      <Route path="alerts" element={<Alerts />} />
      <Route path="logs" element={<Logs />} />
      <Route path="system" element={<System />} />
      <Route path="settings" element={<Settings />} />
      <Route path="*" element={<Empty title="Halaman tidak ditemukan" action={<Link className="button" to="/">Kembali ke ringkasan</Link>} />} />
    </Route>
  </Routes>
}
