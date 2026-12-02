import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

function startOfWeek(d) {
  const day = d.getDay()
  const diff = day === 0 ? 6 : day - 1
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate() - diff)
  return s
}

export default function Dashboard({ onGoRegistrar }) {
  const [loading, setLoading] = useState(true)
  const [counts, setCounts] = useState({ hoy: 0, semana: 0, mes: 0 })

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      const now = new Date()
      const startHoy = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const startSemana = startOfWeek(now)
      const startMes = new Date(now.getFullYear(), now.getMonth(), 1)

      const [hoy, semana, mes] = await Promise.all([
        supabase
          .from('ingresos')
          .select('id', { count: 'exact', head: true })
          .gte('fecha_hora_ingreso', startHoy.toISOString()),
        supabase
          .from('ingresos')
          .select('id', { count: 'exact', head: true })
          .gte('fecha_hora_ingreso', startSemana.toISOString()),
        supabase
          .from('ingresos')
          .select('id', { count: 'exact', head: true })
          .gte('fecha_hora_ingreso', startMes.toISOString()),
      ])

      setCounts({
        hoy: hoy.count || 0,
        semana: semana.count || 0,
        mes: mes.count || 0,
      })
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div style={{ padding: '20px 16px 90px' }}>
      <h2 style={{ fontSize: 20, margin: '4px 0 4px' }}>Resumen de ingresos</h2>
      <p style={{ color: 'var(--ink-soft)', fontSize: 13, margin: '0 0 20px' }}>
        {new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>

      <button onClick={onGoRegistrar} style={bigBtn}>
        <span style={{ fontSize: 26 }}>🚗</span>
        <span>Registrar ingreso</span>
      </button>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
        <StatCard label="Vehículos ingresados hoy" value={counts.hoy} loading={loading} color="var(--navy)" />
        <StatCard label="Esta semana" value={counts.semana} loading={loading} color="var(--crimson)" />
        <StatCard label="Este mes calendario" value={counts.mes} loading={loading} color="#8A6413" />
      </div>
    </div>
  )
}

function StatCard({ label, value, loading, color }) {
  return (
    <div style={statCard}>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-soft)' }}>{label}</div>
      <div style={{ fontSize: 40, fontWeight: 800, color, fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1.1, marginTop: 4 }}>
        {loading ? '—' : value}
      </div>
    </div>
  )
}

const bigBtn = {
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 10,
  background: 'var(--navy)',
  color: '#fff',
  border: 'none',
  borderRadius: 16,
  padding: '20px 18px',
  fontSize: 17,
  fontWeight: 700,
  boxShadow: 'var(--shadow-lg)',
}

const statCard = {
  background: '#fff',
  border: '1px solid var(--line)',
  borderRadius: 12,
  padding: '16px 14px',
}