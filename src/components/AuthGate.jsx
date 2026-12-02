import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function AuthGate({ children }) {
  const [session, setSession] = useState(undefined)
  const [portero, setPortero] = useState(undefined)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session === undefined) return
    if (session === null) { setPortero(null); return }
    setChecking(true)
    supabase
      .from('porteros')
      .select('*')
      .eq('user_id', session.user.id)
      .eq('activo', true)
      .maybeSingle()
      .then(({ data }) => {
        setPortero(data || null)
        setChecking(false)
      })
  }, [session])

  const login = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
  }

  const logout = async () => {
    await supabase.auth.signOut()
    setPortero(undefined)
  }

  if (session === undefined || (session && checking)) {
    return (
      <div style={screenCenter}>
        <div className="mono" style={{ color: 'var(--ink-soft)', fontSize: 13 }}>Cargando…</div>
      </div>
    )
  }

  if (!session) {
    return (
      <div style={screenCenter}>
        <div style={{ textAlign: 'center', maxWidth: 340, padding: 24 }}>
          <Crest />
          <h1 style={{ fontSize: 22, margin: '18px 0 4px' }}>Instituto San Juan Pablo II</h1>
          <p style={{ color: 'var(--ink-soft)', fontSize: 14, margin: '0 0 28px' }}>
            Control de ingreso de vehículos
          </p>
          <button onClick={login} style={googleBtn}>
            <GoogleIcon />
            Ingresar con Google
          </button>
          <p style={{ color: 'var(--ink-soft)', fontSize: 12, marginTop: 18, lineHeight: 1.5 }}>
            Acceso exclusivo para personal de portería y seguridad autorizado.
          </p>
        </div>
      </div>
    )
  }

  if (!portero) {
    return (
      <div style={screenCenter}>
        <div style={{ textAlign: 'center', maxWidth: 320, padding: 24 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔒</div>
          <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Cuenta no autorizada</h2>
          <p style={{ color: 'var(--ink-soft)', fontSize: 14, lineHeight: 1.5 }}>
            {session.user.email} no está habilitado para operar esta aplicación.
            Contactá a la administración del instituto para solicitar acceso.
          </p>
          <button onClick={logout} style={{ ...ghostBtn, marginTop: 20 }}>Cerrar sesión</button>
        </div>
      </div>
    )
  }

  return children({ portero, session, logout })
}

const screenCenter = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'linear-gradient(180deg, var(--navy-deep) 0%, var(--navy) 55%, var(--paper) 55%)',
}

const googleBtn = {
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 10,
  background: '#fff',
  color: 'var(--ink)',
  border: '1px solid var(--line)',
  borderRadius: 12,
  padding: '13px 18px',
  fontSize: 15,
  fontWeight: 600,
  boxShadow: 'var(--shadow)',
}

const ghostBtn = {
  background: 'transparent',
  color: 'var(--crimson)',
  border: '1.5px solid var(--crimson)',
  borderRadius: 10,
  padding: '9px 16px',
  fontSize: 13,
  fontWeight: 600,
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 01-1.8 2.72v2.26h2.9c1.7-1.57 2.7-3.88 2.7-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.96v2.33A9 9 0 009 18z" />
      <path fill="#FBBC05" d="M3.95 10.7A5.4 5.4 0 013.68 9c0-.59.1-1.17.27-1.7V4.97H.96A9 9 0 000 9c0 1.45.35 2.83.96 4.03l2.99-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 00.96 4.97l2.99 2.33C4.66 5.17 6.65 3.58 9 3.58z" />
    </svg>
  )
}

function Crest() {
  return (
    <svg width="72" height="72" viewBox="0 0 100 100" style={{ margin: '0 auto' }}>
      <circle cx="50" cy="50" r="48" fill="none" stroke="var(--crimson)" strokeWidth="3" />
      <path d="M32 26h36v34c0 14-9 24-18 30-9-6-18-16-18-30V26z" fill="var(--navy)" />
      <rect x="47.5" y="26" width="5" height="60" fill="var(--gold)" />
      <rect x="32" y="40" width="36" height="5" fill="var(--gold)" />
      <text x="50" y="66" fontFamily="Space Grotesk, sans-serif" fontWeight="700" fontSize="18" fill="var(--gold)" textAnchor="middle">M</text>
    </svg>
  )
}