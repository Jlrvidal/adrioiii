import { element as el } from './chart.js?v=3.3.0'
import { day } from './phases.js'

const $ = (id) => document.getElementById(id)
const madrid = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' })
const short = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Europe/Madrid',
})

// Solo los instantes reales de publicación generan novedades. Agrupar por día
// de alta y de captura permite abrir también una serie histórica recién subida.
export function newsItems(photos, entries, comments, stamp) {
  const events = [],
    groups = new Map()
  for (const row of photos) {
    const at = Date.parse(row.published_at)
    if (!Number.isFinite(at)) continue
    const key = madrid.format(at) + '/' + row.taken
    let event = groups.get(key)
    if (!event) {
      event = { type: 'photo', at, date: row.taken, times: [] }
      groups.set(key, event)
      events.push(event)
    }
    event.times.push(at)
    event.at = Math.max(at, event.at)
    const n = event.times.length
    event.label =
      n +
      (n === 1 ? ' foto' : ' fotos') +
      (row.taken === madrid.format(at)
        ? ' de la obra'
        : ' del ' + day(row.taken))
  }
  for (const entry of entries)
    events.push({
      type: 'entry',
      at: Date.parse(entry.published_at),
      id: 'observacion-' + entry.id,
      label: entry.title,
    })
  for (const row of comments)
    events.push({
      type: 'comment',
      at: Date.parse(row.created_at),
      id: 'comentario-' + row.id,
      label: 'Comentario · ' + row.body,
    })
  if (stamp)
    events.push({
      type: 'plan',
      at: Date.parse(stamp),
      label: 'Calendario actualizado',
    })
  return events.filter((e) => Number.isFinite(e.at)).sort((a, b) => b.at - a.at)
}
export function summary(items, since) {
  if (!since) return ''
  const counts = { photo: 0, comment: 0, entry: 0, plan: 0 }
  for (const e of items)
    counts[e.type] += (e.times ?? [e.at]).filter((t) => t > since).length
  const parts = []
  for (const [type, label] of [
    ['photo', 'foto'],
    ['comment', 'comentario'],
    ['entry', 'observación'],
  ]) {
    const n = counts[type]
    if (n)
      parts.push(
        n +
          ' ' +
          (n === 1 ? label : type === 'entry' ? 'observaciones' : label + 's'),
      )
  }
  if (counts.plan) parts.push('calendario actualizado')
  return parts.join(' · ')
}
export function news() {
  const started = Date.now()
  const key = 'adrio:lastVisit:' + location.pathname
  let since = 0,
    previous = [],
    recorded = false,
    events = []
  try {
    since = Number(localStorage.getItem(key)) || 0
  } catch {}
  const dialog = $('newsDialog')
  function item(e, long = false) {
    const link = el('button', '', 'newsItem')
    const date = el(
      'time',
      long ? day(madrid.format(e.at)) : short.format(e.at),
    )
    date.dateTime = new Date(e.at).toISOString()
    link.append(date, el('span', e.label), el('b', '↗'))
    link.classList.toggle('fresh', Boolean(since && e.at > since))
    link.onclick = () => {
      if (dialog.open) dialog.close()
      if (e.type === 'photo') return gallery.openDay(e.date, true)
      if (e.type === 'plan') return $('calendario').scrollIntoView()
      $('filter').value = ''
      $('filter').dispatchEvent(new Event('change'))
      const target = $(e.id) ?? $('diario')
      target.scrollIntoView({ block: 'center' })
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        target.animate(
          [{ background: 'var(--tint)' }, { background: 'transparent' }],
          { duration: 1400 },
        )
    }
    return link
  }
  let gallery
  $('moreNews').onclick = () => {
    $('newsList').replaceChildren(
      ...events.slice(0, 50).map((e) => item(e, true)),
    )
    dialog.showModal()
    dialog.scrollTop = 0
  }
  return (album, book, notes, store) => {
    gallery = album
    const inputs = [album.rows(), book.rows, notes.items(), store?.stamp]
    if (inputs.some((value, i) => value !== previous[i])) {
      previous = inputs
      events = newsItems(...inputs)
      $('news').hidden = !events.length
      $('moreNews').hidden = events.length === 1 && events[0].type === 'plan'
      $('newsPreview').replaceChildren(
        ...events.slice(0, 3).map((e) => item(e)),
      )
      const changes = summary(events, since)
      $('visitNews').hidden = !changes
      $('visitNews').textContent = changes
        ? 'Desde tu última visita · ' + changes
        : ''
    }
    // No avanzar la visita si falta alguno de los cuatro orígenes.
    if (
      !recorded &&
      !document.hidden &&
      store?.source === 'remote' &&
      album.ready() &&
      book.available &&
      notes.ready()
    ) {
      try {
        recorded = true
        localStorage.setItem(
          key,
          String(Math.max(started, Number(localStorage.getItem(key)) || 0)),
        )
      } catch {}
    }
  }
}
