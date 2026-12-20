import { element as el } from './chart.js?v=4.8.0'
import { day } from './phases.js'

// Posiciones en la proyección aérea fija a 45°, viewBox 590 × 424.
// Las fachadas y el garaje usan líneas de llamada fuera de la planta.
export const zones = [
  ['portal1', 'Portal 1', 255, 301],
  ['portal2', 'Portal 2', 413, 226],
  ['portal3', 'Portal 3', 202, 142],
  ['patio', 'Patio', 265, 222],
  ['roof', 'Cubierta y piscina', 354, 72, 'Cubierta'],
  ['front', 'Fachada principal', 330, 389, 'Principal'],
  ['side', 'Fachada lateral', 503, 152, 'Lateral'],
  ['rear', 'Fachada posterior', 104, 60, 'Posterior'],
  ['parking', 'Garajes', 95, 322],
]
const names = new Map(zones.map(([id, name]) => [id, name]))
const direct = new Set(['front', 'rear', 'side', 'parking'])
export function photoZone(row) {
  if (names.has(row.zone_id)) return row.zone_id
  return direct.has(row.perspective) ? row.perspective : 'none'
}
export function zoneRows(rows, zone, oldest = false) {
  const list = rows.filter((row) => zone === 'all' || photoZone(row) === zone)
  list.sort((a, b) => a.taken.localeCompare(b.taken) || a.slot - b.slot)
  return oldest ? list : list.reverse()
}
const $ = (id) => document.getElementById(id)
export function photoMap(gallery, book) {
  const select = $('zoneSelect'),
    list = $('zoneList'),
    panel = $('zonePanel').parentElement
  const options = [['all', 'Todas las fotos'], ...zones, ['none', 'Sin ubicar']]
  for (const [id, title] of options) select.add(new Option(title, id))
  const floors = {
    ground: [
      'Planta baja · Z00P00',
      'En azul, el bajo B del portal 1 (V2D.01) y el bajo A del portal 2 (V2D.03). La puerta del garaje está a la derecha de la fachada que da a la calle. El lateral derecho da a la plaza.',
    ],
    b1: [
      'Sótano −1 · Primer garaje',
      'Sección orientativa. Aún no disponemos del plano de esta planta. Las fotos corresponden al conjunto de los dos garajes.',
    ],
    b2: [
      'Sótano −2 · 1.552,60 m²',
      'Esquema del plano Z00PS2. En azul, las plazas de aparcamiento. En verde claro, los tres núcleos de comunicación. Las fotos agrupan ambos sótanos.',
    ],
  }
  let floor = 'site'
  const floorButtons = [...$('floorSwitch').children]
  const groundPins = [...$('floorPins').children]
  function setFloor(value) {
    floor = value
    const site = floor === 'site'
    $('explorerStage').dataset.floor = floor
    $('floorDrawing').hidden = $('floorInfo').hidden = site
    $('floorPins').hidden = floor !== 'ground'
    for (const img of $('floorDrawing').querySelectorAll('img'))
      img.hidden = img.dataset.plan !== floor
    for (const button of floorButtons)
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.floor === floor),
      )
    $('floorTitle').textContent = floors[floor]?.[0] || ''
    $('floorDescription').textContent = floors[floor]?.[1] || ''
  }
  for (const button of floorButtons)
    button.onclick = () => {
      const target = button.dataset.floor
      setFloor(target)
      choose(
        target === 'b1' || target === 'b2'
          ? 'parking'
          : target === 'ground' &&
              !groundPins.some((b) => b.dataset.zone === select.value)
            ? 'all'
            : select.value,
      )
    }
  for (const pin of groundPins)
    pin.onclick = () =>
      choose(select.value === pin.dataset.zone ? 'all' : pin.dataset.zone)
  setFloor('site')
  let oldest = false,
    rows = [],
    drawn = 0,
    lastRows,
    lastBook,
    lastReady
  const pins = zones.map(([id, title, x, y, short]) => {
    const button = el('button', short || title)
    const count = el('b')
    button.append(count)
    button.dataset.zone = id
    button.style.left = (x / 590) * 100 + '%'
    button.style.top = (y / 424) * 100 + '%'
    button.onclick = () => choose(select.value === id ? 'all' : id)
    $('zonePins').append(button)
    return { button, count, id, title }
  })
  function choose(id) {
    if (
      (floor === 'ground' &&
        id !== 'all' &&
        !groundPins.some((b) => b.dataset.zone === id)) ||
      ((floor === 'b1' || floor === 'b2') && id !== 'parking')
    )
      setFloor('site')
    select.value = id
    draw()
    panel.scrollTop = 0
  }
  select.onchange = () => choose(select.value)
  $('zoneOrder').onclick = () => {
    oldest = !oldest
    draw()
  }
  const action = (id, mode) => {
    $(id).onclick = () => gallery.openPhasePhoto(rows[0], $(id), rows, mode)
  }
  action('zoneMovie', 'time')
  action('zoneCompare', 'pair')
  function append() {
    const links = new Map()
    for (const entry of book.rows) {
      if (!entry.photo) continue
      if (!links.has(entry.photo)) links.set(entry.photo, [])
      links.get(entry.photo).push(entry)
    }
    const next = rows.slice(drawn, drawn + 6)
    for (const row of next) {
      const card = el('article'),
        button = el('button'),
        img = el('img'),
        info = el('span')
      const date = day(row.taken)
      img.alt = ''
      const area = names.get(photoZone(row)) || 'Sin ubicar'
      const label =
        area +
        (row.zone_id
          ? ' · Asignada'
          : photoZone(row) === 'none'
            ? ''
            : ' · Por perspectiva')
      info.append(el('strong', date), el('small', label))
      if (row.zone_note) info.append(el('span', row.zone_note, 'zoneComment'))
      button.append(img, info)
      button.onclick = () => gallery.openPhasePhoto(row, button, rows)
      card.append(button)
      const path = row.legacy || row.taken + '/' + row.slot + '.jpg'
      for (const entry of links.get(path) || []) {
        const details = el('details')
        details.append(
          el('summary', 'Diario · ' + entry.title),
          el('small', day(entry.observed)),
          el('p', entry.body),
        )
        card.append(details)
      }
      list.append(card)
      gallery.thumbnail(row).then(
        (src) => {
          if (img.isConnected) img.src = src
        },
        () => {
          img.alt = 'Sin miniatura'
        },
      )
    }
    drawn += next.length
    $('zoneMore').hidden = drawn >= rows.length
  }
  $('zoneMore').onclick = append
  function draw() {
    const id = select.value
    const source = gallery.rows()
    const counts = new Map([['all', source.length]])
    for (const row of source) {
      const key = photoZone(row)
      counts.set(key, (counts.get(key) || 0) + 1)
    }
    for (const [i, [key, title]] of options.entries())
      select.options[i].textContent =
        title + ' (' + (counts.get(key) || 0) + ')'
    for (const pin of groundPins)
      pin.setAttribute('aria-pressed', String(pin.dataset.zone === id))
    for (const pin of pins) {
      const n = counts.get(pin.id) || 0
      pin.count.textContent = n
      pin.button.classList.toggle('hasPhotos', n > 0)
      pin.button.setAttribute(
        'aria-label',
        pin.title + ', ' + n + (n === 1 ? ' foto' : ' fotos'),
      )
      pin.button.setAttribute('aria-pressed', String(pin.id === id))
    }
    $('zoneOrder').textContent = oldest
      ? 'Antiguas primero ↑'
      : 'Recientes primero ↓'
    rows = zoneRows(source, id, oldest)
    $('zoneCompare').hidden =
      rows.length < 2 || rows[0].taken === rows.at(-1).taken
    $('zoneMovie').hidden = rows.length < 2
    $('zoneStatus').textContent = !gallery.ready()
      ? 'Álbum no disponible en este momento.'
      : !rows.length
        ? 'Aún no hay fotos en esta zona.'
        : id === 'all'
          ? 'Elige una zona en el edificio o en la lista.'
          : id === 'none'
            ? 'Estas fotos aún no tienen una ubicación precisa.'
            : ''
    list.replaceChildren()
    drawn = 0
    append()
  }
  return {
    locate(zone, plan = 'site') {
      setFloor(plan)
      choose(zone)
      select.focus({ preventScroll: true })
    },
    refresh(force = false) {
      const source = gallery.rows(),
        entries = book.rows,
        ready = gallery.ready()
      if (
        !force &&
        source === lastRows &&
        entries === lastBook &&
        ready === lastReady
      )
        return
      lastRows = source
      lastBook = entries
      lastReady = ready
      draw()
    },
    clear() {
      lastRows = lastBook = null
      rows = []
      list.replaceChildren()
      select.value = 'all'
      for (const pin of pins) pin.button.setAttribute('aria-pressed', 'false')
      for (const pin of groundPins) pin.setAttribute('aria-pressed', 'false')
      $('zoneStatus').textContent = ''
      oldest = false
      setFloor('site')
      $('zonePlans').open = false
    },
  }
}
