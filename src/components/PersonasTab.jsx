import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const empty = { id: null, nombre: '', apellido: '', telefono: '', vehiculo_marca: '', vehiculo_modelo: '', patente: '' }

export default function PersonasTab() {
  const [q, setQ] = useState('')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState(null)

  const load = async (term) => {
    setLoading(true)
    let query = supabase.from('personas').select('*').order('apellido', { ascending: true }).limit(200)
    if (term) {
      query = query.or(`nombre.ilike.%${term}%,apellido.ilike.%${term}%,patente.ilike.%${term}%`)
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

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const openNew = () => { setForm({ ...empty }); setErr(null) }
  const openEdit = (p) => { setForm({ ...p }); setErr(null) }
  const closeForm = () => setForm(null)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErr(null)
    const patente = form.patente.trim().toUpperCase()
    const payload = {
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      telefono: form.telefono?.trim() || null,
      vehiculo_marca: form.vehiculo_marca?.trim() || null,
      vehiculo_modelo: form.vehiculo_modelo?.trim() || null,
      patente,
      actualizado_en: new Date().toISOString(),
    }
    try {
      if (form.id) {
        const { error } = await supabase.from('personas').update(payload).eq('id', form.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('personas').upsert(payload, { onConflict: 'patente' })
        if (error) throw error
      }
      setForm(null)
      load(q.trim())
    } catch (e2) {
      setErr(
        e2.code === '23505'
          ? 'Ya existe una persona registrada con esa patente.'
          : 'No se pudo guardar. Revisá los datos e intentá de nuevo.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (form) {
    return (
      <div style={{ padding: '18px 16px 90px' }}>
        <button onClick={closeForm} style={backBtn}>← Volver al listado</button>
        <h2 style={{ fontSize: 19, margin: '10px 0 18px' }}>
          {form.id ? 'Editar persona' : 'Nueva persona'}
        </h2>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Field label="Patente" required>
            <input
              value={form.patente}
              onChange={set('patente')}
              placeholder="AA123BB"
              required
              style={{ ...inputStyle, textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', letterSpacing: 1 }}
            />
          </Field>
          <div style={{ display: 'flex', gap: 10 }}>
            <Field label="Nombre" required style={{ flex: 1 }}>
              <input value={form.nombre} onChange={set('nombre')} required style={inputStyle} />
            </Field>
            <Field label="Apellido" required style={{ flex: 1 }}>
              <input value={form.apellido} onChange={set('apellido')} required style={inputStyle} />
            </Field>
          </div>
          <Field label="Teléfono">
            <input value={form.telefono || ''} onChange={set('telefono')} placeholder="+54 9 11 ..." style={inputStyle} inputMode="tel" />
          </Field>
          <div style={{ display: 'flex', gap: 10 }}>
            <Field label="Marca del vehículo" style={{ flex: 1 }}>
              <input value={form.vehiculo_marca || ''} onChange={set('vehiculo_marca')} style={inputStyle} />
            </Field>
            <Field label="Modelo" style={{ flex: 1 }}>
              <input value={form.vehiculo_modelo || ''} onChange={set('vehiculo_modelo')} style={inputStyle} />
            </Field>
          </div>
          {err && <div style={pillErr}>{err}</div>}
          <button type="submit" disabled={saving} style={submitBtn}>
            {saving ? 'Guardando…' : form.id ? 'Guardar cambios' : 'Agregar persona'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div style={{ padding: '18px 16px 90px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h2 style={{ fontSize: 19, margin: 0 }}>Personas</h2>
        <button onClick={openNew} style={addBtn}>+ Nueva</button>
      </div>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar por nombre, apellido o patente…"
        style={searchStyle}
      />

      {loading ? (
        <p style={{ color: 'var(--ink-soft)', fontSize: 13, marginTop: 20 }}>Cargando…</p>
      ) : rows.length === 0 ? (
        <p style={{ color: 'var(--ink-soft)', fontSize: 13, marginTop: 20 }}>
          No hay personas cargadas todavía. Tocá "+ Nueva" para agregar la primera.
        </p>
      ) : (
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map((p) => (
            <button key={p.id} onClick={() => openEdit(p)} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <strong style={{ fontSize: 14 }}>{p.apellido}, {p.nombre}</strong>
                <span className="mono" style={{ fontSize: 12, color: 'var(--navy)', fontWeight: 700 }}>{p.patente}</span>
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 4 }}>
                {p.vehiculo_marca || ''} {p.vehiculo_modelo || ''}
                {(p.vehiculo_marca || p.vehiculo_modelo) && p.telefono && ' · '}
                {p.telefono || ''}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Field({ label, required, children, style }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--navy-deep)', ...style }}>
      {label}{required && <span style={{ color: 'var(--crimson)' }}> *</span>}
      {children}
    </label>
  )
}

const inputStyle = {
  border: '1.5px solid var(--line)',
  borderRadius: 10,
  padding: '12px 14px',
  fontSize: 15,
  background: '#fff',
  color: 'var(--ink)',
}

const searchStyle = { ...inputStyle, width: '100%' }

const addBtn = {
  background: 'var(--navy)',
  color: '#fff',
  border: 'none',
  borderRadius: 10,
  padding: '9px 14px',
  fontSize: 13.5,
  fontWeight: 700,
}

const backBtn = {
  background: 'none',
  border: 'none',
  color: 'var(--crimson)',
  fontSize: 13,
  fontWeight: 700,
  padding: 0,
}

const submitBtn = {
  marginTop: 6,
  background: 'var(--navy)',
  color: '#fff',
  border: 'none',
  borderRadius: 12,
  padding: '15px 18px',
  fontSize: 16,
  fontWeight: 700,
  boxShadow: 'var(--shadow)',
}

const card = {
  width: '100%',
  textAlign: 'left',
  background: '#fff',
  border: '1px solid var(--line)',
  borderRadius: 12,
  padding: '12px 14px',
}

const pillErr = {
  background: '#FBE7EA',
  color: 'var(--crimson)',
  padding: '9px 12px',
  borderRadius: 9,
  fontSize: 13,
  fontWeight: 600,
}