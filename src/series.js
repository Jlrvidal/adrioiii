import { zones, photoZone } from './zones.js?v=4.8.0'
import { day } from './phases.js'

export const angles = [
  ['front', 'Fachada principal'],
  ['rear', 'Fachada posterior'],
  ['side', 'Vista lateral'],
  ['inside', 'Interior'],
  ['general', 'Vista general'],
  ['parking', 'Garajes'],
]
const names = new Map([...angles, ...zones.map(([id, label]) => [id, label])])
export const seriesName = (id) =>
  id === 'all' ? 'Vistas variadas' : names.get(id) || 'Sin clasificar'
export function seriesKey(row) {
  const zone = photoZone(row)
  return zone !== 'none'
    ? zone
    : names.has(row.perspective)
      ? row.perspective
      : ''
}
export function elapsed(first, last) {
  const days = Math.round(
    (Date.parse(last.taken) - Date.parse(first.taken)) / 86400000,
  )
  return days === 0 ? 'Mismo día' : days === 1 ? '1 día' : days + ' días'
}
// Las plazas dan un orden estable dentro de una fecha, no una hora de captura.
export function dailyFrames(rows) {
  const dates = new Map()
  for (const row of rows) {
    const previous = dates.get(row.taken)
    if (!previous || row.slot < previous.slot) dates.set(row.taken, row)
  }
  return [...dates.values()].sort((a, b) => a.taken.localeCompare(b.taken))
}
export function photoSeries(rows) {
  const groups = new Map()
  for (const row of rows) {
    const id = seriesKey(row)
    if (!id) continue
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(row)
  }
  return [...groups]
    .map(([id, list]) => ({ id, frames: dailyFrames(list) }))
    .filter((group) => group.frames.length > 1)
    .sort(
      (a, b) =>
        b.frames.at(-1).taken.localeCompare(a.frames.at(-1).taken) ||
        b.frames.length - a.frames.length ||
        a.id.localeCompare(b.id),
    )
}

const $ = (id) => document.getElementById(id)
const stamp = (date) =>
  new Date(date + 'T12:00Z').toLocaleDateString('es-ES', {
    dateStyle: 'medium',
    timeZone: 'Europe/Madrid',
  })
export function evolution({ source, archive, camera }) {
  const panel = $('seriesPanel'),
    select = $('seriesSelect'),
    stage = $('seriesStage'),
    slider = $('seriesSplit')
  let groups = [],
    current,
    visible = false,
    generation = 0,
    loaded
  slider.oninput = () => {
    stage.style.setProperty('--split', slider.value + '%')
    slider.setAttribute(
      'aria-valuetext',
      slider.value + ' % antes, ' + (100 - slider.value) + ' % después',
    )
  }
  async function load() {
    if (!current || !panel.open || !visible || loaded === current) return
    const token = ++generation
    loaded = current
    const frames = current.frames
    try {
      const sources = await Promise.all(
        [frames[0], frames.at(-1)].map(async (row) => {
          const image = new Image()
          image.src = await source(row)
          await image.decode()
          return image.src
        }),
      )
      if (token !== generation) return
      $('seriesOld').src = sources[0]
      $('seriesNew').src = sources[1]
      $('seriesMessage').textContent = ''
      slider.disabled = false
      stage.classList.add('ready')
    } catch {
      if (token !== generation) return
      loaded = null
      $('seriesMessage').textContent =
        'No se pudo cargar la vista previa. Prueba a ampliar la comparación.'
    }
  }
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      load()
    },
    { rootMargin: '160px' },
  ).observe(panel)
  panel.ontoggle = load
  function selectSeries() {
    generation++
    loaded = null
    current = groups.find((g) => g.id === select.value)
    for (const id of ['seriesOld', 'seriesNew']) $(id).removeAttribute('src')
    stage.classList.remove('ready')
    if (!current) return
    const frames = current.frames,
      first = frames[0],
      last = frames.at(-1)
    slider.value = 50
    slider.disabled = true
    slider.oninput()
    $('seriesMessage').textContent = 'Preparando comparación…'
    $('seriesSummary').textContent =
      seriesName(current.id) + ' · ' + frames.length + ' fechas'
    for (const [id, row] of [
      ['seriesStart', first],
      ['seriesEnd', last],
    ]) {
      $(id).dateTime = row.taken
      $(id).textContent = stamp(row.taken)
    }
    $('seriesSpan').textContent = elapsed(first, last) + ' entre fotos'
    $('seriesInfo').textContent =
      current.id === 'all'
        ? 'Una foto por fecha. Aún no hay dos días con la misma zona o perspectiva.'
        : 'Desliza para comparar. Una foto por fecha de esta zona. El encuadre puede variar.'
    load()
  }
  select.onchange = selectSeries
  $('seriesExpand').onclick = () =>
    archive.open('pair', null, $('seriesExpand'), current.frames, {
      title: seriesName(current.id),
      split: slider.value,
    })
  $('seriesPlay').onclick = () =>
    archive.open('time', null, $('seriesPlay'), current.frames, {
      title: seriesName(current.id),
      play: true,
    })
  $('seriesCamera').onclick = () => camera.open(current.frames.at(-1))
  return (rows) => {
    const previous = select.value
    groups = photoSeries(rows)
    if (!groups.length) {
      const frames = dailyFrames(rows)
      if (frames.length > 1) groups = [{ id: 'all', frames }]
    }
    panel.hidden = !groups.length
    select.replaceChildren(
      ...groups.map(
        ({ id, frames }) =>
          new Option(seriesName(id) + ' · ' + frames.length + ' fechas', id),
      ),
    )
    if (groups.some((g) => g.id === previous)) select.value = previous
    selectSeries()
  }
}
