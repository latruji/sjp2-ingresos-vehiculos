import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function HistorialTab() {
  const [q, setQ] = useState('')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [confirmId, setConfirmId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const load = async (term) => {
    setLoading(true)
    let query = supabase
      .from('ingresos')
      .select('*')
      .order('fecha_hora_ingreso', { ascending: false })
      .limit(60)
    if (term) {
      query = query.or(
        `patente.ilike.%${term}%,nombre.ilike.%${term}%,apellido.ilike.%${term}%`
      )
    }
    const { data } = await query
    setRows(data || [])
    setLoading(false)
  }

  useEffect(() => { load('') }, [])

  useEffect(() => {
    const t = setTimeout(() => load(q.trim()), 350)
    return () => clearTimeout(t)
  }, [q])

  const handleDelete = async (id) => {
    if (confirmId !== id) {
      setConfirmId(id)
      return
    }
    setDeletingId(id)
    const { error } = await supabase.from('ingresos').delete().eq('id', id)
    if (!error) {
      setRows((prev) => prev.filter((r) => r.id !== id))
    }
    setDeletingId(null)
    setConfirmId(null)
  }

  return (
    <div style={{ padding: '18px 16px 90px' }}>
      <h2 style={{ fontSize: 19, margin: '4px 0 14px' }}>Historial de ingresos</h2>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar por patente, nombre o apellido…"
        style={searchStyle}
      />

      {loading ? (
        <p style={{ color: 'var(--ink-soft)', fontSize: 13, marginTop: 20 }}>Cargando…</p>
      ) : rows.length === 0 ? (
        <p style={{ color: 'var(--ink-soft)', fontSize: 13, marginTop: 20 }}>No se encontraron ingresos.</p>
      ) : (
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map((r) => (
            <div key={r.id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                    <strong style={{ fontSize: 14 }}>{r.apellido}, {r.nombre}</strong>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--navy)', fontWeight: 700, whiteSpace: 'nowrap' }}>{r.patente}</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 4 }}>
                    {r.vehiculo_marca || ''} {r.vehiculo_modelo || ''}
                    {(r.vehiculo_marca || r.vehiculo_modelo) && ' · '}
                    {new Date(r.fecha_hora_ingreso).toLocaleDateString('es-AR')} · {new Date(r.fecha_hora_ingreso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleDelete(r.id)}
                disabled={deletingId === r.id}
                style={confirmId === r.id ? confirmDeleteBtn : deleteBtn}
              >
                {deletingId === r.id
                  ? 'Eliminando…'
                  : confirmId === r.id
                    ? '¿Confirmar eliminación?'
                    : '🗑 Eliminar registro'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const searchStyle = {
  width: '100%',
  border: '1.5px solid var(--line)',
  borderRadius: 10,
  padding: '12px 14px',
  fontSize: 14,
  background: '#fff',
}

const card = {
  background: '#fff',
  border: '1px solid var(--line)',
  borderRadius: 12,
  padding: '12px 14px',
}

const deleteBtn = {
  marginTop: 10,
  width: '100%',
  background: 'none',
  border: '1.5px solid var(--line)',
  borderRadius: 9,
  padding: '8px 0',
  fontSize: 12.5,
  fontWeight: 600,
  color: 'var(--ink-soft)',
}

const confirmDeleteBtn = {
  ...deleteBtn,
  background: '#FBE7EA',
  border: '1.5px solid var(--crimson)',
  color: 'var(--crimson)',
}