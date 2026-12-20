import { element as el } from './chart.js?v=4.6.0'
import { phases, format, monthISO } from './schedule.js'
import { descriptions, day } from './phases.js'
import { angles } from './viewer.js?v=4.6.0'
import { chapters, totals } from './chronicle.js?v=4.6.0'

const $ = (id) => document.getElementById(id)
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\d]+/gu, ' ')
    .trim()
const types = ['Todo', 'Fases', 'Fotos', 'Diario', 'Comentarios']
const monthName = (month) =>
  new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
    .format(new Date(month + '-01T12:00Z'))
    .replace(/^./, (c) => c.toUpperCase())
const phaseTitle = (id) => phases.find((p) => p[0] === id)?.[1] || ''
const photoTitle = (row) =>
  angles.find((pair) => pair[0] === row.perspective)?.[1] || 'Foto de obra'
export function records({ gallery, book, notes, schedule }) {
  const list = []
  function add(type, title, description, date, target, extra = '') {
    const dates = date
      ? [date, day(date), date.split('-').reverse().join('/')].join(' ')
      : ''
    list.push({
      type,
      title,
      description,
      target,
      date,
      search: normalize(
        [types[type], title, description, dates, extra].join(' '),
      ),
    })
  }
  phases.forEach(([id, title], i) => {
    const phase = schedule().plans.pesimista[i]
    add(
      1,
      title,
      'Realista · ' + format(phase.s) + ' – ' + format(phase.s + phase.d),
      '',
      i,
      descriptions[i].slice(0, 3).join(' ') +
        ' ' +
        monthISO(phase.s) +
        ' ' +
        monthISO(phase.s + phase.d),
    )
  })
  for (const row of gallery.rows()) {
    const phase = row.phase_id
      ? phaseTitle(row.phase_id)
      : phases
          .filter((_, i) => gallery.inPhase(row, i))
          .map((p) => p[1])
          .join(' · ')
    add(
      2,
      photoTitle(row),
      day(row.taken) + ' · Foto ' + row.slot + (phase ? ' · ' + phase : ''),
      row.taken,
      row,
    )
  }
  for (const row of book.rows)
    add(
      3,
      row.title,
      day(row.observed) + ' · ' + row.body,
      row.observed,
      'observacion-' + row.id,
      phaseTitle(row.phase) + ' ' + (row.caption || ''),
    )
  for (const row of notes.items())
    add(
      4,
      'Comentario · ' + day(row.posted_on),
      row.body,
      row.posted_on,
      'comentario-' + row.id,
    )
  return list.sort((a, b) => b.date.localeCompare(a.date))
}
export function lookup(index, query, type = 0) {
  const needle = normalize(query)
  const words = needle.split(' ').filter(Boolean)
  const matched = index.filter(
    (r) =>
      (!type || r.type === type) &&
      words.every((part) => r.search.includes(part)),
  )
  if (!needle) return matched
  // Una coincidencia directa de título precede a las fotos que mencionan la fase.
  const direct = [],
    rest = []
  for (const record of matched)
    (normalize(record.title).startsWith(needle) ? direct : rest).push(record)
  return direct.concat(rest)
}
export function portalTools(access) {
  const { gallery, book, notes, schedule, store, openPhase } = access
  const finder = $('finder'),
    query = $('query'),
    results = $('findResults')
  let index = [],
    kind = 0,
    matches = [],
    limit
  function go(r) {
    finder.close()
    if (r.type === 1) return openPhase(r.target)
    if (r.type === 2) return gallery.openPhoto(r.target)
    $('filter').value = ''
    $('filter').dispatchEvent(new Event('change'))
    const target = $(r.target)
    if (!target) return
    target.closest('.chapter').open = true
    target.tabIndex = -1
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'center' })
  }
  function more() {
    for (const result of matches.slice(limit, limit + 16)) {
      const button = el('button', '', 'findItem')
      const body = el('span')
      body.append(el('strong', result.title), el('small', result.description))
      button.append(el('b', types[result.type]), body, el('span', '↗'))
      button.onclick = () => go(result)
      results.append(button)
    }
    limit += 16
    $('moreResults').hidden = limit >= matches.length
  }
  function search() {
    limit = 0
    results.replaceChildren()
    matches = lookup(index, query.value, kind)
    $('findCount').textContent = matches.length
      ? matches.length + (matches.length === 1 ? ' resultado' : ' resultados')
      : 'Sin resultados. Prueba otra fecha o palabra.'
    for (const [i, b] of [...$('findFilters').children].entries())
      b.setAttribute('aria-pressed', String(i === kind))
    more()
  }
  types.forEach((name, i) => {
    const button = el('button', name)
    button.onclick = () => {
      kind = i
      search()
    }
    $('findFilters').append(button)
  })
  query.oninput = search
  query.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      results.firstElementChild?.click()
    }
  }
  $('moreResults').onclick = more
  $('findOpen').onclick = () => {
    index = records(access)
    kind = 0
    query.value = ''
    search()
    finder.showModal()
    finder.scrollTop = 0
    query.focus()
  }
  finder.onclose = () => {
    index = []
    matches = []
    results.replaceChildren()
  }
  document.addEventListener('keydown', (e) => {
    if (
      (e.metaKey || e.ctrlKey) &&
      e.key.toLowerCase() === 'k' &&
      !document.querySelector('dialog[open]') &&
      !document.body.classList.contains('calendarOpen')
    ) {
      e.preventDefault()
      $('findOpen').click()
    }
  })
  const popup = $('reportDialog'),
    period = $('reportMonth'),
    choices = $('photoChoices'),
    status = $('reportStatus'),
    download = $('makeReport')
  let data,
    photos,
    selected,
    generation = 0
  const previews = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries)
        if (isIntersecting && target.isConnected) {
          previews.unobserve(target)
          gallery.thumbnail(target.row).then(
            (src) => {
              if (target.isConnected) target.src = src
            },
            () => {
              target.alt = 'Sin vista previa'
            },
          )
        }
    },
    { root: popup, rootMargin: '80px' },
  )
  function pick() {
    generation++
    previews.disconnect()
    choices.replaceChildren()
    status.textContent = ''
    download.disabled = false
    const chapter = data.find((c) => c.key === period.value)
    $('reportSummary').textContent = chapter
      ? totals(chapter)
      : 'Sin publicaciones este mes. Se incluirá el calendario vigente.'
    photos = gallery
      .rows()
      .filter((row) => row.taken.startsWith(period.value + '-'))
    selected = new Set(photos.slice(0, Math.min(photos.length, 4)))
    $('pickHint').hidden = !photos.length
    const update = () => {
      $('pickHint').textContent =
        'Fotos seleccionadas · ' + selected.size + ' de 4'
      for (const check of choices.querySelectorAll('input'))
        check.disabled = !check.checked && selected.size >= 4
    }
    for (const row of photos) {
      const label = el('label'),
        check = el('input'),
        img = el('img')
      check.type = 'checkbox'
      check.checked = selected.has(row)
      check.setAttribute(
        'aria-label',
        photoTitle(row) + ' del ' + day(row.taken) + ', plaza ' + row.slot,
      )
      check.onchange = () => {
        if (check.checked) selected.add(row)
        else selected.delete(row)
        update()
      }
      img.alt = ''
      img.row = row
      label.append(
        img,
        check,
        el('span', row.taken.slice(-2) + ' · ' + row.slot),
      )
      choices.append(label)
      previews.observe(img)
    }
    update()
  }
  period.onchange = pick
  popup.onclose = () => {
    generation++
    previews.disconnect()
    choices.replaceChildren()
    data = photos = selected = null
  }
  $('openReport').onclick = () => {
    const now = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' })
      .format(new Date())
      .slice(0, 7)
    const feed = [
      ...book.rows.map((row) => ({ date: row.observed, row })),
      ...notes.items().map((item) => ({ date: item.posted_on, item })),
    ]
    data = chapters(gallery.rows(), feed, book.revisions)
    const months = [...new Set([now, ...data.map((c) => c.key)])]
      .sort()
      .reverse()
    period.replaceChildren(...months.map((m) => new Option(monthName(m), m)))
    period.value = data[0]?.key || now
    choices.inert = false
    period.disabled = false
    pick()
    popup.showModal()
    popup.scrollTop = 0
  }
  download.onclick = async () => {
    const seq = generation
    const month = period.value,
      chapter = data.find((c) => c.key === month)
    const planned = schedule()
    const shots = photos.filter((row) => selected.has(row)).reverse()
    status.textContent = 'Preparando el informe…'
    download.disabled = period.disabled = true
    choices.inert = true
    try {
      const { monthlyPDF } = await import('./report.js?v=4.6.0')
      const result = await monthlyPDF({
        title: monthName(month),
        month,
        chapter,
        state: planned,
        stamp: store()?.stamp,
        partial: !(
          gallery.ready() &&
          notes.ready() &&
          book.available &&
          store()?.source === 'remote'
        ),
        shots,
        source: gallery.source,
        photoTitle,
        cancelled: () => generation !== seq,
      })
      if (seq !== generation || !popup.open) return
      const link = el('a')
      link.href = URL.createObjectURL(
        new Blob([result.bytes], { type: 'application/pdf' }),
      )
      link.download = 'Adrio-III-' + month + '.pdf'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 60000)
      status.textContent = result.skipped
        ? 'PDF preparado. Fotos no disponibles: ' + result.skipped + '.'
        : 'PDF preparado.'
    } catch {
      if (seq === generation)
        status.textContent =
          'No se pudo crear el informe. Comprueba la conexión e inténtalo de nuevo.'
    } finally {
      if (seq === generation) download.disabled = period.disabled = false
      choices.inert = false
    }
  }
}
