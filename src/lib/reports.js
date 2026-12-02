import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'

const NAVY = [30, 42, 102]
const CRIMSON = [176, 32, 62]
const GOLD = [239, 182, 39]

let cachedLogoDataUrl = null

function preloadLogo() {
  if (typeof window === 'undefined' || cachedLogoDataUrl) return
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.onload = () => {
    try {
      const size = 256
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      ctx.beginPath()
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
      ctx.closePath()
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.clip()

      const pad = 6
      const maxDim = size - pad * 2
      const scale = Math.min(maxDim / img.naturalWidth, maxDim / img.naturalHeight)
      const w = img.naturalWidth * scale
      const h = img.naturalHeight * scale
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)

      cachedLogoDataUrl = canvas.toDataURL('image/png')
    } catch {
      cachedLogoDataUrl = null
    }
  }
  img.src = '/icons/Logo.png'
}

preloadLogo()

function fmtFecha(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString('es-AR')
}
function fmtHora(iso) {
  const d = new Date(iso)
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
}

function institHeader(doc, subtitle) {
  doc.setFillColor(...NAVY)
  doc.rect(0, 0, 210, 26, 'F')
  doc.setFillColor(...GOLD)
  doc.rect(0, 26, 210, 1.6, 'F')
  doc.setFillColor(...CRIMSON)
  doc.rect(0, 27.6, 210, 1, 'F')

  let textX = 14
  if (cachedLogoDataUrl) {
    doc.addImage(cachedLogoDataUrl, 'PNG', 12, 3, 20, 20)
    textX = 36
  }

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text('Instituto San Juan Pablo II', textX, 12)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text('Control de ingreso de vehículos', textX, 19)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text(subtitle, 196, 15, { align: 'right' })
  doc.setTextColor(20, 20, 30)
}

function footer(doc) {
  const pageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(120, 120, 130)
    doc.text(
      `Generado el ${new Date().toLocaleString('es-AR')} — página ${i} de ${pageCount}`,
      14,
      289
    )
  }
}

export function pdfReporteGeneral(rows, mesLabel) {
  const doc = new jsPDF()
  institHeader(doc, `Reporte mensual — ${mesLabel}`)
  autoTable(doc, {
    startY: 34,
    head: [['Apellido y nombre', 'Patente', 'Teléfono', 'Días ingresados']],
    body: rows.map(r => [`${r.apellido}, ${r.nombre}`, r.patente, r.telefono || '—', String(r.dias)]),
    headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [246, 244, 238] },
    styles: { fontSize: 9, cellPadding: 3 },
    margin: { top: 34 },
  })
  footer(doc)
  doc.save(`reporte_mensual_${mesLabel.replace(/\s/g, '_')}.pdf`)
}

export function excelReporteGeneral(rows, mesLabel) {
  const data = rows.map(r => ({
    Apellido: r.apellido,
    Nombre: r.nombre,
    Patente: r.patente,
    Teléfono: r.telefono || '',
    'Días ingresados': r.dias,
  }))
  const ws = XLSX.utils.json_to_sheet(data)
  ws['!cols'] = [{ wch: 18 }, { wch: 18 }, { wch: 12 }, { wch: 15 }, { wch: 16 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Reporte mensual')
  XLSX.writeFile(wb, `reporte_mensual_${mesLabel.replace(/\s/g, '_')}.xlsx`)
}

export function pdfReporteIndividual(persona, ingresos, mesLabel) {
  const doc = new jsPDF()
  institHeader(doc, `Resumen individual — ${mesLabel}`)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text(`${persona.apellido}, ${persona.nombre}`, 14, 38)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(`Patente: ${persona.patente}   ·   Vehículo: ${persona.vehiculo_marca || '—'} ${persona.vehiculo_modelo || ''}   ·   Tel: ${persona.telefono || '—'}`, 14, 44)
  doc.text(`Total de días ingresados en el mes: ${ingresos.length}`, 14, 50)

  autoTable(doc, {
    startY: 56,
    head: [['Fecha', 'Hora de ingreso']],
    body: ingresos.map(i => [fmtFecha(i.fecha_hora_ingreso), fmtHora(i.fecha_hora_ingreso)]),
    headStyles: { fillColor: CRIMSON, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [246, 244, 238] },
    styles: { fontSize: 9, cellPadding: 3 },
  })
  footer(doc)
  doc.save(`resumen_${persona.apellido}_${mesLabel.replace(/\s/g, '_')}.pdf`)
  return doc
}

export function pdfReporteIndividualBlob(persona, ingresos, mesLabel) {
  const doc = new jsPDF()
  institHeader(doc, `Resumen individual — ${mesLabel}`)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text(`${persona.apellido}, ${persona.nombre}`, 14, 38)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(`Patente: ${persona.patente}   ·   Vehículo: ${persona.vehiculo_marca || '—'} ${persona.vehiculo_modelo || ''}   ·   Tel: ${persona.telefono || '—'}`, 14, 44)
  doc.text(`Total de días ingresados en el mes: ${ingresos.length}`, 14, 50)
  autoTable(doc, {
    startY: 56,
    head: [['Fecha', 'Hora de ingreso']],
    body: ingresos.map(i => [fmtFecha(i.fecha_hora_ingreso), fmtHora(i.fecha_hora_ingreso)]),
    headStyles: { fillColor: CRIMSON, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [246, 244, 238] },
    styles: { fontSize: 9, cellPadding: 3 },
  })
  footer(doc)
  return doc.output('blob')
}

export function excelReporteIndividual(persona, ingresos, mesLabel) {
  const data = ingresos.map(i => ({
    Fecha: fmtFecha(i.fecha_hora_ingreso),
    Hora: fmtHora(i.fecha_hora_ingreso),
  }))
  const ws = XLSX.utils.json_to_sheet(data)
  ws['!cols'] = [{ wch: 14 }, { wch: 12 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Detalle')
  XLSX.writeFile(wb, `resumen_${persona.apellido}_${mesLabel.replace(/\s/g, '_')}.xlsx`)
}
