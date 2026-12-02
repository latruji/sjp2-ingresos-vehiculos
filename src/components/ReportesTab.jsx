import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  pdfReporteGeneral, excelReporteGeneral,
  pdfReporteIndividual, excelReporteIndividual, pdfReporteIndividualBlob,
} from '../lib/reports'

function monthOptions() {
  const opts = []
  const now = new Date()
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    opts.push({
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }),
    })
  }
  return opts
}

export default function ReportesTab() {
  const opts = useMemo(monthOptions, [])
  const [mes, setMes] = useState(opts[0].value)
  const [loading, setLoading] = useState(true)
  const [ingresosMes, setIngresosMes] = useState([])
  const [modo, setModo] = useState('general')
  const [personaSel, setPersonaSel] = useState(null)

  const mesLabel = opts.find((o) => o.value === mes)?.label || mes

  useEffect(() => {
    const [y, m] = mes.split('-').map(Number)
    const start = new Date(y, m - 1, 1).toISOString()
    const end = new Date(y, m, 1).toISOString()
    setLoading(true)
    setPersonaSel(null)
    supabase
      .from('ingresos')
      .select('*')
      .gte('fecha_hora_ingreso', start)
      .lt('fecha_hora_ingreso', end)
      .order('fecha_hora_ingreso', { ascending: true })
      .then(({ data }) => {
        setIngresosMes(data || [])
        setLoading(false)
      })
  }, [mes])

  const general = useMemo(() => {
    const map = new Map()
    for (const r of ingresosMes) {
      const dia = new Date(r.fecha_hora_ingreso).toDateString()
      if (!map.has(r.patente)) {
        map.set(r.patente, { ...r, diasSet: new Set() })
      }
      map.get(r.patente).diasSet.add(dia)
    }
    return [...map.values()]
      .map((p) => ({ ...p, dias: p.diasSet.size }))
      .sort((a, b) => b.dias - a.dias)
  }, [ingresosMes])

  const ingresosPersona = useMemo(() => {
    if (!personaSel) return []
    return ingresosMes.filter((r) => r.patente === personaSel.patente)
  }, [ingresosMes, personaSel])

  const shareWhatsapp = async (persona, ingresos) => {
    const dias = new Set(ingresos.map((i) => new Date(i.fecha_hora_ingreso).toDateString())).size
    const texto = `Hola ${persona.nombre}, este es el resumen del mes de ${mesLabel} del estacionamiento del Instituto San Juan Pablo II: ingresaste ${dias} día(s). ¡Gracias!`

    if (persona.telefono && navigator.canShare) {
      try {
        const blob = pdfReporteIndividualBlob(persona, ingresos, mesLabel)
        const file = new File([blob], `resumen_${persona.apellido}.pdf`, { type: 'application/pdf' })
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text: texto, title: 'Resumen mensual' })
          return
        }
      } catch (e) { }
    }
    const phone = (persona.telefono || '').replace(/[^\d]/g, '')
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(texto)}`
    window.open(url, '_blank')
  }

  return (
    <div style={{ padding: '18px 16px 90px' }}>
      <h2 style={{ fontSize: 19, margin: '4px 0 14px' }}>Reportes mensuales</h2>

      <select value={mes} onChange={(e) => setMes(e.target.value)} style={selectStyle}>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>

      <div style={{ display: 'flex', gap: 8, margin: '14px 0' }}>
        <button onClick={() => setModo('general')} style={modo === 'general' ? tabBtnActive : tabBtn}>General</button>
        <button onClick={() => setModo('individual')} style={modo === 'individual' ? tabBtnActive : tabBtn}>Por persona</button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--ink-soft)', fontSize: 13 }}>Cargando…</p>
      ) : modo === 'general' ? (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <button style={exportBtn} onClick={() => pdfReporteGeneral(general, mesLabel)} disabled={!general.length}>Exportar PDF</button>
            <button style={exportBtnAlt} onClick={() => excelReporteGeneral(general, mesLabel)} disabled={!general.length}>Exportar Excel</button>
          </div>
          {general.length === 0 ? (
            <p style={{ color: 'var(--ink-soft)', fontSize: 13 }}>Sin ingresos registrados en {mesLabel}.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {general.map((p) => (
                <div key={p.patente} style={card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong style={{ fontSize: 14 }}>{p.apellido}, {p.nombre}</strong>
                      <div className="mono" style={{ fontSize: 12, color: 'var(--navy)' }}>{p.patente}</div>
                    </div>
                    <div style={diasPill}>{p.dias} día{p.dias !== 1 ? 's' : ''}</div>
                  </div>
                  <button
                    style={{ ...linkBtn, marginTop: 8 }}
                    onClick={() => { setModo('individual'); setPersonaSel(p) }}
                  >
                    Ver detalle →
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {!personaSel ? (
            <>
              <p style={{ color: 'var(--ink-soft)', fontSize: 13, marginBottom: 10 }}>Elegí una persona:</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {general.map((p) => (
                  <button key={p.patente} style={{ ...card, textAlign: 'left', width: '100%' }} onClick={() => setPersonaSel(p)}>
                    <strong style={{ fontSize: 14 }}>{p.apellido}, {p.nombre}</strong>{' '}
                    <span className="mono" style={{ fontSize: 12, color: 'var(--navy)' }}>· {p.patente}</span>
                  </button>
                ))}
                {general.length === 0 && <p style={{ color: 'var(--ink-soft)', fontSize: 13 }}>No hay ingresos en {mesLabel}.</p>}
              </div>
            </>
          ) : (
            <>
              <button onClick={() => setPersonaSel(null)} style={{ ...linkBtn, marginBottom: 12 }}>← Volver a la lista</button>
              <div style={card}>
                <strong style={{ fontSize: 15 }}>{personaSel.apellido}, {personaSel.nombre}</strong>
                <div className="mono" style={{ fontSize: 12, color: 'var(--navy)', marginTop: 2 }}>{personaSel.patente}</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 6 }}>
                  {personaSel.telefono ? `Tel: ${personaSel.telefono}` : 'Sin teléfono cargado'}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, margin: '12px 0' }}>
                <button style={exportBtn} onClick={() => pdfReporteIndividual(personaSel, ingresosPersona, mesLabel)}>PDF</button>
                <button style={exportBtnAlt} onClick={() => excelReporteIndividual(personaSel, ingresosPersona, mesLabel)}>Excel</button>
                <button style={waBtn} onClick={() => shareWhatsapp(personaSel, ingresosPersona)}>WhatsApp</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                {ingresosPersona.map((i) => (
                  <div key={i.id} style={{ ...card, padding: '10px 14px', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{new Date(i.fecha_hora_ingreso).toLocaleDateString('es-AR', { weekday: 'short', day: '2-digit', month: 'short' })}</span>
                    <span className="mono" style={{ color: 'var(--navy)' }}>{new Date(i.fecha_hora_ingreso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

const selectStyle = {
  width: '100%',
  border: '1.5px solid var(--line)',
  borderRadius: 10,
  padding: '12px 14px',
  fontSize: 14,
  background: '#fff',
  textTransform: 'capitalize',
}

const tabBtn = {
  flex: 1,
  background: '#fff',
  border: '1.5px solid var(--line)',
  borderRadius: 10,
  padding: '9px 0',
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--ink-soft)',
}
const tabBtnActive = { ...tabBtn, background: 'var(--navy)', color: '#fff', borderColor: 'var(--navy)' }

const card = {
  background: '#fff',
  border: '1px solid var(--line)',
  borderRadius: 12,
  padding: '12px 14px',
}

const diasPill = {
  background: 'var(--gold-soft)',
  color: '#6B4E0A',
  fontWeight: 700,
  fontSize: 12.5,
  padding: '5px 10px',
  borderRadius: 20,
}

const linkBtn = {
  background: 'none',
  border: 'none',
  color: 'var(--crimson)',
  fontSize: 12.5,
  fontWeight: 700,
  padding: 0,
}

const exportBtn = {
  flex: 1,
  background: 'var(--navy)',
  color: '#fff',
  border: 'none',
  borderRadius: 10,
  padding: '11px 0',
  fontSize: 13.5,
  fontWeight: 700,
}
const exportBtnAlt = { ...exportBtn, background: '#fff', color: 'var(--navy)', border: '1.5px solid var(--navy)' }
const waBtn = { ...exportBtn, background: '#1EA952' }