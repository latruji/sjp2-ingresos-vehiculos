import { useState, useRef } from 'react'
import { supabase } from '../lib/supabase'

const empty = { nombre: '', apellido: '', telefono: '', vehiculo_marca: '', vehiculo_modelo: '', patente: '' }

export default function RegistrarTab({ portero }) {
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState(null)
  const [lookupState, setLookupState] = useState('idle')
  const [nameQuery, setNameQuery] = useState('')
  const [nameResults, setNameResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [dupInfo, setDupInfo] = useState(null)
  const [confirmDup, setConfirmDup] = useState(false)
  const nameTimer = useRef(null)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const checkDuplicateToday = async (patente) => {
    if (!patente) { setDupInfo(null); return }
    const now = new Date()
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString()
    const { data } = await supabase
      .from('ingresos')
      .select('fecha_hora_ingreso')
      .eq('patente', patente)
      .gte('fecha_hora_ingreso', start)
      .lt('fecha_hora_ingreso', end)
      .order('fecha_hora_ingreso', { ascending: false })
      .limit(1)
      .maybeSingle()
    setDupInfo(data || null)
    setConfirmDup(false)
  }

  const onPatenteBlur = async () => {
    const patente = form.patente.trim().toUpperCase()
    if (!patente) return
    const { data } = await supabase.from('personas').select('*').eq('patente', patente).maybeSingle()
    if (data) {
      setForm({
        nombre: data.nombre,
        apellido: data.apellido,
        telefono: data.telefono || '',
        vehiculo_marca: data.vehiculo_marca || '',
        vehiculo_modelo: data.vehiculo_modelo || '',
        patente: data.patente,
      })
      setLookupState('found')
    } else {
      setLookupState('notfound')
    }
    checkDuplicateToday(patente)
  }

  const onNameQueryChange = (e) => {
    const val = e.target.value
    setNameQuery(val)
    clearTimeout(nameTimer.current)
    if (val.trim().length < 2) {
      setNameResults([])
      return
    }
    nameTimer.current = setTimeout(async () => {
      setSearching(true)
      const term = val.trim()
      const { data } = await supabase
        .from('personas')
        .select('*')
        .or(`nombre.ilike.%${term}%,apellido.ilike.%${term}%`)
        .order('actualizado_en', { ascending: false })
        .limit(8)
      setNameResults(data || [])
      setSearching(false)
    }, 300)
  }

  const pickPersona = (data) => {
    setForm({
      nombre: data.nombre,
      apellido: data.apellido,
      telefono: data.telefono || '',
      vehiculo_marca: data.vehiculo_marca || '',
      vehiculo_modelo: data.vehiculo_modelo || '',
      patente: data.patente,
    })
    setLookupState('found')
    setNameQuery('')
    setNameResults([])
    checkDuplicateToday(data.patente)
  }

  const submit = async (e) => {
    e.preventDefault()

    if (dupInfo && !confirmDup) {
      setConfirmDup(true)
      return
    }

    setSaving(true)
    setMsg(null)
    const patente = form.patente.trim().toUpperCase()
    const payload = { ...form, patente }

    try {
      const { data: persona, error: errPersona } = await supabase
        .from('personas')
        .upsert(
          { ...payload, actualizado_en: new Date().toISOString() },
          { onConflict: 'patente' }
        )
        .select()
        .single()
      if (errPersona) throw errPersona

      const { error: errIngreso } = await supabase.from('ingresos').insert({
        persona_id: persona.id,
        nombre: payload.nombre,
        apellido: payload.apellido,
        telefono: payload.telefono,
        vehiculo_marca: payload.vehiculo_marca,
        vehiculo_modelo: payload.vehiculo_modelo,
        patente: payload.patente,
        registrado_por: portero.id,
      })
      if (errIngreso) throw errIngreso

      setMsg({ type: 'ok', text: `Ingreso registrado — ${payload.nombre} ${payload.apellido} · ${payload.patente}` })
      setForm(empty)
      setLookupState('idle')
      setDupInfo(null)
      setConfirmDup(false)
    } catch (err) {
      setMsg({ type: 'error', text: 'No se pudo registrar el ingreso. Verificá la conexión e intentá de nuevo.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ padding: '18px 16px 90px' }}>
      <h2 style={{ fontSize: 19, margin: '4px 0 2px' }}>Registrar ingreso</h2>
      <p style={{ color: 'var(--ink-soft)', fontSize: 13, margin: '0 0 18px' }}>
        {new Date().toLocaleString('es-AR', { dateStyle: 'full', timeStyle: 'short' })}
      </p>

      <div style={{ marginBottom: 14, position: 'relative' }}>
        <Field label="Buscar persona por nombre o apellido">
          <input
            value={nameQuery}
            onChange={onNameQueryChange}
            placeholder="Ej: Rodríguez, Martín…"
            style={inputStyle}
            autoComplete="off"
          />
        </Field>
        {searching && (
          <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 6 }}>Buscando…</div>
        )}
        {nameResults.length > 0 && (
          <div style={resultsBox}>
            {nameResults.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => pickPersona(p)}
                style={resultItem}
              >
                <span>
                  <strong>{p.apellido}, {p.nombre}</strong>
                  <span style={{ color: 'var(--ink-soft)', fontSize: 12.5 }}>
                    {' '}· {p.vehiculo_marca || ''} {p.vehiculo_modelo || ''}
                  </span>
                </span>
                <span className="mono" style={{ fontSize: 12, color: 'var(--navy)', fontWeight: 700 }}>{p.patente}</span>
              </button>
            ))}
          </div>
        )}
        {nameQuery.trim().length >= 2 && !searching && nameResults.length === 0 && (
          <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 6 }}>
            No se encontraron personas con ese nombre — completa los datos abajo.
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '4px 0 14px' }}>
        <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
        <span style={{ fontSize: 11.5, color: 'var(--ink-soft)', fontWeight: 600 }}>O completa manualmente</span>
        <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Patente" required>
          <input
            value={form.patente}
            onChange={(e) => {
              set('patente')(e)
              setDupInfo(null)
              setConfirmDup(false)
            }}
            onBlur={onPatenteBlur}
            placeholder="AA123BB"
            required
            style={{ ...inputStyle, textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', letterSpacing: 1 }}
          />
        </Field>
        {lookupState === 'found' && (
          <div style={pillOk}>Datos encontrados y precargados para esta patente</div>
        )}
        {lookupState === 'notfound' && (
          <div style={pillNew}>Patente nueva — completa los datos de la persona</div>
        )}
        {dupInfo && (
          <div style={pillWarn}>
            ⚠️ Usuario ya registrado hoy a las{' '}
            {new Date(dupInfo.fecha_hora_ingreso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          <Field label="Nombre" required style={{ flex: 1 }}>
            <input value={form.nombre} onChange={set('nombre')} required style={inputStyle} />
          </Field>
          <Field label="Apellido" required style={{ flex: 1 }}>
            <input value={form.apellido} onChange={set('apellido')} required style={inputStyle} />
          </Field>
        </div>

        <Field label="Teléfono">
          <input value={form.telefono} onChange={set('telefono')} placeholder="+54 9 11 ..." style={inputStyle} inputMode="tel" />
        </Field>

        <div style={{ display: 'flex', gap: 10 }}>
          <Field label="Marca del vehículo" style={{ flex: 1 }}>
            <input value={form.vehiculo_marca} onChange={set('vehiculo_marca')} style={inputStyle} />
          </Field>
          <Field label="Modelo" style={{ flex: 1 }}>
            <input value={form.vehiculo_modelo} onChange={set('vehiculo_modelo')} style={inputStyle} />
          </Field>
        </div>

        {msg && (
          <div style={msg.type === 'ok' ? pillOk : pillErr}>{msg.text}</div>
        )}

        <button type="submit" disabled={saving} style={confirmDup ? confirmBtn : submitBtn}>
          {saving ? 'Guardando…' : confirmDup ? 'Registrar de todos modos' : 'Registrar ingreso'}
        </button>
      </form>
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

const pillOk = {
  background: '#E7F4EC',
  color: 'var(--ok)',
  padding: '9px 12px',
  borderRadius: 9,
  fontSize: 13,
  fontWeight: 600,
}
const pillNew = {
  background: '#FDF2DC',
  color: '#8A6413',
  padding: '9px 12px',
  borderRadius: 9,
  fontSize: 13,
  fontWeight: 600,
}
const pillWarn = {
  background: '#FDF2DC',
  color: '#8A6413',
  border: '1.5px solid #EFB627',
  padding: '10px 12px',
  borderRadius: 9,
  fontSize: 13.5,
  fontWeight: 700,
}
const confirmBtn = {
  marginTop: 6,
  background: 'var(--crimson)',
  color: '#fff',
  border: 'none',
  borderRadius: 12,
  padding: '15px 18px',
  fontSize: 16,
  fontWeight: 700,
  boxShadow: 'var(--shadow)',
}
const resultsBox = {
  marginTop: 8,
  background: '#fff',
  border: '1.5px solid var(--line)',
  borderRadius: 12,
  overflow: 'hidden',
  boxShadow: 'var(--shadow)',
}

const resultItem = {
  width: '100%',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 8,
  padding: '11px 14px',
  background: '#fff',
  border: 'none',
  borderBottom: '1px solid var(--line)',
  textAlign: 'left',
  fontSize: 13.5,
}

const pillErr = {
  background: '#FBE7EA',
  color: 'var(--crimson)',
  padding: '9px 12px',
  borderRadius: 9,
  fontSize: 13,
  fontWeight: 600,
}