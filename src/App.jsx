import { useState } from 'react'
import AuthGate from './components/AuthGate'
import Dashboard from './components/Dashboard'
import RegistrarTab from './components/RegistrarTab'
import HistorialTab from './components/HistorialTab'
import ReportesTab from './components/ReportesTab'
import PersonasTab from './components/PersonasTab'

const TABS = [
  { id: 'inicio', label: 'Inicio', icon: '🏠' },
  { id: 'registrar', label: 'Registrar', icon: '🚗' },
  { id: 'personas', label: 'Personas', icon: '👤' },
  { id: 'historial', label: 'Historial', icon: '📋' },
  { id: 'reportes', label: 'Reportes', icon: '📊' },
]

export default function App() {
  const [tab, setTab] = useState('inicio')

  return (
    <AuthGate>
      {({ portero, logout }) => (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <header style={headerStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <MiniCrest />
              <div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 14, color: '#fff' }}>
                  San Juan Pablo II
                </div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>
                  {portero.nombre || portero.email}
                </div>
              </div>
            </div>
            <button onClick={logout} style={logoutBtn}>Salir</button>
          </header>

          <main style={{ flex: 1, background: 'var(--paper)' }}>
            {tab === 'inicio' && <Dashboard onGoRegistrar={() => setTab('registrar')} />}
            {tab === 'registrar' && <RegistrarTab portero={portero} />}
            {tab === 'personas' && <PersonasTab />}
            {tab === 'historial' && <HistorialTab />}
            {tab === 'reportes' && <ReportesTab />}
          </main>

          <nav style={navStyle}>
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={tab === t.id ? navBtnActive : navBtn}
              >
                <span style={{ fontSize: 16 }}>{t.icon}</span>
                <span style={{ fontSize: 9.5, fontWeight: 600 }}>{t.label}</span>
              </button>
            ))}
          </nav>
        </div>
      )}
    </AuthGate>
  )
}

function MiniCrest() {
  return (
    <svg width="30" height="30" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="48" fill="none" stroke="var(--crimson)" strokeWidth="4" />
      <path d="M32 26h36v34c0 14-9 24-18 30-9-6-18-16-18-30V26z" fill="#fff" />
      <rect x="47.5" y="26" width="5" height="60" fill="var(--gold)" />
      <rect x="32" y="40" width="36" height="5" fill="var(--gold)" />
    </svg>
  )
}

const headerStyle = {
  background: 'var(--navy-deep)',
  padding: '14px 16px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  borderBottom: '3px solid var(--gold)',
  position: 'sticky',
  top: 0,
  zIndex: 10,
}

const logoutBtn = {
  background: 'rgba(255,255,255,0.08)',
  color: '#fff',
  border: '1px solid rgba(255,255,255,0.25)',
  borderRadius: 8,
  padding: '7px 12px',
  fontSize: 12,
  fontWeight: 600,
}

const navStyle = {
  position: 'sticky',
  bottom: 0,
  display: 'flex',
  background: '#fff',
  borderTop: '1px solid var(--line)',
  boxShadow: '0 -4px 16px rgba(18,25,63,0.08)',
  paddingBottom: 'env(safe-area-inset-bottom)',
}

const navBtn = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 3,
  padding: '10px 0 8px',
  background: 'none',
  border: 'none',
  color: 'var(--ink-soft)',
}
const navBtnActive = { ...navBtn, color: 'var(--crimson)' }