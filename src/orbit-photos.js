import { element as el } from './chart.js?v=4.7.0'
import { zones, photoZone, zoneRows } from './zones.js?v=4.7.0'
import { dailyFrames } from './series.js?v=4.7.0'
import { day } from './phases.js'

// Puntos de referencia del modelo, no posiciones de cámara ni coordenadas
// de las viviendas. Los portales se sitúan en sus núcleos de cubierta.
export const spots = {
  front: { point: [0.48, -5.95, 1.88], view: [14, 8], normal: 0 },
  side: { point: [5.58, -0.2, 2.2], view: [77, 14], normal: 85 },
  rear: { point: [-0.43, 4.46, 2], view: [174, 11], normal: 162 },
  patio: { point: [-0.36, -0.16, 0.52], view: [-71, 63] },
  roof: { point: [1.7, 4.04, 4.14], view: [158, 53] },
  portal1: { point: [0.145, -3.22, 4.38], view: [19, 54] },
  portal2: { point: [3.19, 0.63, 4.38], view: [69, 53] },
  portal3: { point: [-1.2, 1.94, 4.38], view: [-123, 57] },
  parking: { point: [1.1, -4.62, -1], view: [5, 5] },
}
const names = new Map(zones.map(([id, title]) => [id, title]))
names.set('none', 'Sin ubicar')
const shortNames = new Map(
  zones.map(([id, title, , , short]) => [id, short || title]),
)
const $ = (id) => document.getElementById(id)
const countText = (n) => n + (n === 1 ? ' foto' : ' fotos')

export function photoGroups(source) {
  const groups = new Map([...names.keys()].map((id) => [id, []]))
  for (const row of source) groups.get(photoZone(row)).push(row)
  for (const [id, rows] of groups) groups.set(id, zoneRows(rows, id, true))
  return groups
}

// Cuando varios marcadores se superponen, la selección tiene prioridad.
// El selector sigue ofreciendo todas las zonas aunque queden fuera del encuadre.
export function layoutSpots(
  groups,
  selected,
  project,
  { yaw, pitch, section },
  width,
  height,
) {
  const shown = new Map()
  for (const id of new Set([selected, ...groups.keys()])) {
    const spot = spots[id]
    if (!spot || (!groups.get(id)?.length && id !== selected)) continue
    if (section !== (id === 'parking')) continue
    if (spot.normal != null) {
      if (Math.cos(((yaw - spot.normal) * Math.PI) / 180) < 0.32 || pitch > 68)
        continue
    } else if (!section && pitch < (id === 'patio' ? 48 : 24)) continue
    const [u, v] = project(spot.point)
    if (Math.abs(u) > 1 || Math.abs(v) > 1 || width < 56 || height < 46)
      continue
    const x = Math.max(28, Math.min(width - 28, ((1 + u) * width) / 2)),
      y = Math.max(23, Math.min(height - 23, ((1 - v) * height) / 2))
    if (
      [...shown.values()].some(
        (p) => Math.abs(p.x - x) < 60 && Math.abs(p.y - y) < 46,
      )
    )
      continue
    shown.set(id, { x, y })
  }
  return shown
}

export function photoLayer(gallery, focus, openMap) {
  const pins = $('photoPins'),
    select = $('spotZone'),
    photo = $('spotPhoto'),
    image = $('spotImage'),
    scrub = $('spotScrub'),
    panel = $('spotPanel')
  const buttons = new Map()
  let selected,
    groups,
    rows = [],
    frames = [],
    index = 0,
    token = 0,
    previous,
    ready,
    orbital = false
  for (const [id, title] of names) {
    select.add(new Option(title, id))
    if (id === 'none') continue
    const pin = el('button')
    pin.dataset.spot = id
    pin.append(el('span', '', 'pinCamera'), el('b'))
    pin.hidden = true
    pin.onclick = () => choose(id)
    pins.append(pin)
    buttons.set(id, pin)
  }
  function position(project, state) {
    if (!selected || !orbital || selected === 'none') return
    const visible = layoutSpots(
      groups,
      selected,
      project,
      state,
      pins.clientWidth,
      pins.clientHeight,
    )
    for (const [id, pin] of buttons) {
      const p = visible.get(id)
      pin.hidden = !p
      if (!p) continue
      pin.style.left = p.x + 'px'
      pin.style.top = p.y + 'px'
    }
  }
  function showPhoto(next) {
    const seq = ++token
    image.removeAttribute('src')
    const row = rows[next]
    $('spotContent').hidden = !row
    if (!row) return
    index = next
    const date = day(row.taken)
    const position = index + 1 + ' de ' + rows.length
    $('spotDate').dateTime = row.taken
    $('spotDate').textContent = date
    $('spotPosition').textContent = position
    $('spotPrev').disabled = index === 0
    $('spotNext').disabled = index === rows.length - 1
    $('spotNote').textContent = row.zone_note || ''
    scrub.hidden = rows.length < 2
    scrub.max = rows.length - 1
    scrub.value = index
    scrub.setAttribute('aria-valuetext', date + ' · ' + position)
    photo.setAttribute(
      'aria-label',
      'Ampliar foto · ' + names.get(selected) + ' · ' + date,
    )
    $('spotLoading').textContent = 'Cargando foto…'
    $('spotLoading').hidden = false
    gallery.thumbnail(row).then(
      (src) => {
        if (seq !== token) return
        image.src = src
        $('spotLoading').hidden = true
      },
      () => {
        if (seq === token)
          $('spotLoading').textContent = 'Sin vista previa · Abrir foto'
      },
    )
  }
  function otherZones() {
    const links = $('spotLinks')
    links.replaceChildren()
    const others = [...groups]
      .filter(([id, list]) => id !== selected && list.length)
      .sort((a, b) => b[1].at(-1).taken.localeCompare(a[1].at(-1).taken))
      .slice(0, 3)
    $('spotOthers').hidden = !others.length
    for (const [id, list] of others) {
      const button = el('button'),
        img = el('img'),
        info = el('span')
      const row = list.at(-1)
      img.alt = ''
      info.append(el('strong', names.get(id)), el('small', day(row.taken)))
      button.append(img, info, el('b', countText(list.length)))
      button.onclick = () => {
        choose(id)
        select.focus({ preventScroll: true })
      }
      links.append(button)
      gallery.thumbnail(row).then(
        (src) => {
          if (img.isConnected) img.src = src
        },
        () => {
          img.hidden = true
        },
      )
    }
  }
  function draw(keep) {
    select.value = selected
    select.setAttribute('title', names.get(selected))
    rows = groups.get(selected)
    frames = dailyFrames(rows)
    const unplaced = selected === 'none'
    $('spotActions').hidden = unplaced || frames.length < 2
    $('spotMessage').textContent = !ready
      ? 'Álbum no disponible en este momento.'
      : !rows.length
        ? 'Aún no hay fotos en esta zona.'
        : ''
    updateHelp()
    for (const [id, pin] of buttons) {
      const n = groups.get(id).length
      pin.lastElementChild.textContent = n > 99 ? '99+' : String(n)
      pin.title = names.get(id) + ' · ' + countText(n)
      pin.setAttribute('aria-label', pin.title)
      pin.setAttribute('aria-pressed', String(selected === id))
    }
    const saved = keep
      ? rows.findIndex((r) => r.taken === keep.taken && r.slot === keep.slot)
      : -1
    showPhoto(saved < 0 ? rows.length - 1 : saved)
    otherZones()
  }
  function updateHelp() {
    $('spotHelp').textContent =
      selected === 'none'
        ? 'Estas fotos no tienen una zona asignada.'
        : selected === 'parking'
          ? 'Las fotos agrupan los dos sótanos.'
          : !orbital
            ? 'Usa la lista para cambiar de zona en la vista ligera.'
            : 'Toca un marcador o elige una zona. Los puntos son orientativos.'
  }
  function choose(id) {
    if (!groups.has(id)) return
    selected = id
    draw()
    panel.closest('.explorerPanel').scrollTop = 0
    focus()
  }
  function refresh(preferred) {
    const source = gallery.rows(),
      available = gallery.ready()
    if (!preferred && previous === source && available === ready) return
    previous = source
    ready = available
    groups = photoGroups(available ? source : [])
    for (const option of select.options) {
      const n = groups.get(option.value).length
      option.textContent =
        (shortNames.get(option.value) || names.get(option.value)) +
        ' (' +
        n +
        ')'
    }
    if (!selected) {
      const first =
        [...groups]
          .filter(([id, list]) => id !== 'none' && list.length)
          .map(([, list]) => list.at(-1))
          .sort((a, b) => b.taken.localeCompare(a.taken))[0] ||
        groups.get('none').at(-1)
      selected = groups.has(preferred)
        ? preferred
        : first
          ? photoZone(first)
          : 'front'
    }
    draw(rows[index])
  }
  select.onchange = () => choose(select.value)
  $('spotPrev').onclick = () => showPhoto(index - 1)
  $('spotNext').onclick = () => showPhoto(index + 1)
  scrub.oninput = () => showPhoto(scrub.valueAsNumber)
  $('spotMap').onclick = () => openMap(selected)
  photo.onclick = () =>
    gallery.openPhasePhoto(rows[index], photo, rows, 'single', {
      title: names.get(selected),
    })
  for (const [id, mode] of [
    ['spotMovie', 'time'],
    ['spotCompare', 'pair'],
  ]) {
    $(id).onclick = () =>
      gallery.openPhasePhoto(null, $(id), frames, mode, {
        title: names.get(selected),
        play: mode === 'time',
      })
  }
  return {
    active: () => !!selected,
    view: () => spots[selected]?.view,
    zone: () => selected,
    title: () => names.get(selected),
    position,
    refresh,
    display(on) {
      orbital = on
      pins.hidden = !on || !selected || selected === 'none'
      panel.hidden = !selected
      if (selected) updateHelp()
    },
    open(preferred) {
      refresh(preferred || 'all')
    },
    close() {
      token++
      selected = previous = groups = null
      rows = frames = []
      image.removeAttribute('src')
      panel.hidden = pins.hidden = true
      $('spotNote').textContent = ''
      $('spotLinks').replaceChildren()
      select.selectedIndex = -1
      select.removeAttribute('title')
      photo.removeAttribute('aria-label')
      $('spotDate').removeAttribute('datetime')
      $('spotDate').textContent = $('spotPosition').textContent = ''
      scrub.removeAttribute('aria-valuetext')
      for (const pin of buttons.values()) {
        pin.hidden = true
        pin.setAttribute('aria-pressed', 'false')
      }
    },
  }
}
