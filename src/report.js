// Este módulo y pdf-lib solo se descargan al pedir un informe.
import { PDFDocument, StandardFonts, rgb } from '../vendor/pdf-lib-1.17.1.js'
import { phases, delivery, format, offsetOf } from './schedule.js'
import { day } from './phases.js'
import { totals } from './chronicle.js?v=4.8.0'

const green = rgb(0.055, 0.245, 0.2),
  ink = rgb(0.08, 0.17, 0.15),
  muted = rgb(0.28, 0.37, 0.34)
const wash = rgb(0.93, 0.95, 0.92),
  gold = rgb(0.72, 0.49, 0.21)
const W = 595,
  H = 842,
  left = 42,
  right = W - left,
  bottom = 775
const cap = (s) => s[0].toUpperCase() + s.slice(1)
export async function monthlyPDF({
  title,
  month,
  chapter,
  state,
  stamp,
  partial,
  shots,
  source,
  photoTitle,
  cancelled,
}) {
  const pdf = await PDFDocument.create()
  pdf.setTitle('Adrio III · ' + title)
  pdf.setAuthor('Adrio III')
  const body = await pdf.embedFont(StandardFonts.Helvetica),
    bold = await pdf.embedFont(StandardFonts.HelveticaBold),
    display = await pdf.embedFont(StandardFonts.TimesRoman)
  let page,
    y = 0,
    skipped = 0
  const box = (x, top, w, h, color) =>
    page.drawRectangle({ x, y: H - top - h, width: w, height: h, color })
  function text(s, x, top, size, font = body, color = ink) {
    page.drawText(s, { x, y: H - top - size, size, font, color })
  }
  function sheet(section) {
    page = pdf.addPage([W, H])
    box(left, 32, 5, 21, green)
    text('Adrio III', left + 13, 29, 20, display, green)
    text(
      section.toUpperCase(),
      right - bold.widthOfTextAtSize(section.toUpperCase(), 9),
      37,
      9,
      bold,
      muted,
    )
    box(left, 64, right - left, 1, green)
    y = 82
  }
  sheet('Informe mensual')
  text(title, left, y, 32, display, green)
  y += 49
  text(
    chapter ? totals(chapter) : 'Sin publicaciones registradas en este mes.',
    left,
    y,
    10,
    body,
    muted,
  )
  y += 27
  const labels = ['Entrega realista', 'Entrega optimista', 'Hitos confirmados']
  const values = [
    ...['pesimista', 'optimista'].map((k) =>
      cap(format(delivery(state.plans[k]))),
    ),
    state.completed.filter(Boolean).length + ' de 7',
  ]
  box(left, y, right - left, 62, wash)
  labels.forEach((s, i) => {
    text(s, left + 13 + 167 * i, y + 10, 9, bold, muted)
    text(values[i], left + 13 + 167 * i, y + 24, 20, display, green)
  })
  y += 80
  text('Calendario de obra', left, y, 19, display, green)
  y += 30
  text(
    stamp
      ? 'Última publicación disponible del ' +
          day(stamp) +
          '. Fechas orientativas.'
      : 'Calendario orientativo sin publicación verificada.',
    left,
    y,
    9,
    body,
    muted,
  )
  y += 22
  for (const [x, label] of [
    [left, 'Fase'],
    [218, 'Realista'],
    [346, 'Optimista'],
    [474, 'Hito'],
  ])
    text(label, x, y, 9, bold, muted)
  y += 18
  phases.forEach(([, name], i) => {
    box(left, y, right - left, 0.5, rgb(0.8, 0.85, 0.82))
    const p = state.plans.pesimista[i],
      t = offsetOf(month)
    if (p.s <= t && t < p.s + p.d) box(left - 9, y + 5, 3, 14, gold)
    text(name, left, y + 6, 10, body)
    ;['pesimista', 'optimista'].forEach((key, j) => {
      const part = state.plans[key][i]
      text(
        format(part.s) + ' – ' + format(part.s + part.d),
        218 + j * 128,
        y + 6,
        9,
      )
    })
    text(
      state.completed[i] ? 'Confirmado' : 'Pendiente',
      474,
      y + 6,
      9,
      body,
      state.completed[i] ? green : muted,
    )
    y += 24
  })
  box(left, y + 5, 4, 9, gold)
  text(
    'Fase prevista para este mes según el calendario realista actual.',
    left + 10,
    y + 4,
    9,
    body,
    muted,
  )
  y += 29
  if (partial) {
    text(
      'Datos parciales. Alguna fuente no se pudo sincronizar.',
      left,
      y,
      10,
      bold,
      green,
    )
    y += 22
  }
  const images = []
  for (const row of shots) {
    if (cancelled()) throw Error('Cancelado')
    try {
      const src = await source(row)
      const img = new Image()
      img.src = src
      await img.decode()
      const canvas = document.createElement('canvas'),
        ratio = Math.min(
          1,
          1000 / Math.max(img.naturalWidth, img.naturalHeight),
        )
      canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
      const ctx = canvas.getContext('2d', { alpha: false })
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      images.push({
        row,
        image: await pdf.embedJpg(canvas.toDataURL('image/jpeg', 0.84)),
      })
    } catch {
      skipped++
    }
  }
  if (images.length) {
    text('Registro fotográfico', left, y, 18, display, green)
    y += 28
    const cols = images.length === 1 ? 1 : 2,
      rows = Math.ceil(images.length / cols)
    const w = (right - left - 12 * (cols - 1)) / cols,
      h = (bottom - y) / rows - 26
    images.forEach(({ row, image }, i) => {
      const x = left + (i % cols) * (w + 12),
        top = y + Math.floor(i / cols) * (h + 26)
      const size = image.scaleToFit(w, h)
      box(x, top, w, h, wash)
      page.drawImage(image, {
        x: x + (w - size.width) / 2,
        y: H - top - (h + size.height) / 2,
        ...size,
      })
      text(
        row.taken.split('-').reverse().join('/') + '   ·   ' + photoTitle(row),
        x,
        top + h + 5,
        9,
        body,
        muted,
      )
    })
    y = bottom
  }
  // Las líneas con caracteres fuera de WinAnsi se dibujan con las fuentes del dispositivo.
  const ctx = document.createElement('canvas').getContext('2d')
  function width(s, font, size) {
    try {
      return font.widthOfTextAtSize(s, size)
    } catch {
      ctx.font = (font === bold ? 'bold ' : '') + size + 'px sans-serif'
      return ctx.measureText(s).width
    }
  }
  async function line(s, font, size) {
    const leading = Math.ceil(size * 1.52)
    if (y + leading > bottom) sheet(title + ' · Diario')
    try {
      text(s, left, y, size, font)
    } catch {
      const c = document.createElement('canvas')
      c.width = (right - left) * 3
      c.height = leading * 3
      const g = c.getContext('2d')
      g.scale(3, 3)
      g.font = (font === bold ? 'bold ' : '') + size + 'px sans-serif'
      g.fillStyle = '#142b26'
      g.fillText(s, 0, size, right - left)
      page.drawImage(await pdf.embedPng(c.toDataURL()), {
        x: left,
        y: H - y - leading,
        width: right - left,
        height: leading,
      })
    }
    y += leading
  }
  async function paragraph(value, font = body, size = 11) {
    for (const para of value.split(/\r?\n/)) {
      let acc = ''
      for (const word of para.split(/\s+/)) {
        if (acc && width(acc + ' ' + word, font, size) > right - left) {
          await line(acc, font, size)
          acc = ''
        }
        if (width(word, font, size) <= right - left) {
          acc += (acc ? ' ' : '') + word
          continue
        }
        for (const ch of word) {
          if (width(acc + ch, font, size) > right - left) {
            await line(acc, font, size)
            acc = ''
          }
          acc += ch
        }
      }
      await line(acc, font, size)
    }
  }
  let first = true
  for (const group of chapter?.days ?? []) {
    if (!group.posts.length && !group.plans) continue
    if (cancelled()) throw Error('Cancelado')
    if (y + 100 > bottom) sheet(title + ' · Diario')
    if (first) {
      text('Diario de obra', left, y, 21, display, green)
      y += 34
      first = false
    }
    if (y + 60 > bottom) sheet(title + ' · Diario')
    box(left, y, right - left, 1, green)
    text(cap(day(group.date)), left, y + 8, 11, bold, green)
    y += 30
    for (const { row, item } of group.posts) {
      if (y + 58 > bottom) sheet(title + ' · Diario')
      await paragraph(
        row ? row.title : 'Comentario del administrador',
        bold,
        11,
      )
      await paragraph(row?.body ?? item.body)
      y += 12
    }
    if (group.plans) {
      await paragraph(
        group.plans === 1
          ? 'Se publicó una actualización del calendario.'
          : 'Actualizaciones del calendario · ' + group.plans,
      )
      y += 9
    }
    y += 8
  }
  for (const [i, p] of pdf.getPages().entries()) {
    page = p
    box(left, 787, right - left, 0.6, muted)
    text(
      'Adrio III    /    ' +
        title +
        '    /    Seguimiento independiente de la obra',
      left,
      797,
      9,
      body,
      muted,
    )
    text(i + 1 + ' / ' + pdf.getPageCount(), right - 32, 797, 9, bold, green)
  }
  return { bytes: await pdf.save(), skipped }
}
