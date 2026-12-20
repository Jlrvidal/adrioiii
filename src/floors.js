import { garageDoor, outline, sitePoint, elevations } from './site.js?v=4.6.1'
import { element } from './chart.js?v=4.6.1'
import { photoZone } from './zones.js?v=4.6.1'

export const storeys = [
  [
    '−2',
    'Sótano −2',
    'Segundo garaje · 1.552,60 m². El dibujo de las plazas corresponde al plano Z00PS2.',
    'parking',
    'b2',
  ],
  [
    '−1',
    'Sótano −1',
    'Primer garaje. Los portales se proyectan desde la planta baja. Falta el plano de este nivel.',
    'parking',
    'b1',
  ],
  [
    'PB',
    'Planta baja',
    'El patio conecta los tres portales. En azul se señalan el bajo B del portal 1 y el bajo A del portal 2.',
    'all',
    'ground',
  ],
  [
    '1ª',
    'Primera planta',
    'Los marcadores sitúan los tres núcleos de acceso de forma orientativa.',
  ],
  [
    '2ª',
    'Segunda planta',
    'El portal 1 da acceso al 2.º C. La posición de los núcleos es orientativa.',
  ],
  [
    'ÁT',
    'Ático',
    'El ático B pertenece al portal 2. La posición de los núcleos es orientativa.',
  ],
  [
    'C',
    'Cubierta',
    'Piscina y zona de descanso comunitarias. Su posición es aproximada.',
    'roof',
    'site',
  ],
]
const key = 'adrio:portal'
const $ = (id) => document.getElementById(id)
const clamp = (v, min, max) => Math.max(min, Math.min(v, max))
const cores = [
  [568, 880],
  [799, 588],
  [466, 489],
]
// Los núcleos del segundo garaje se toman del plano específico Z00PS2.
const parkingCores = [
  [573, 876],
  [756, 644],
  [499, 492],
]
const lot = outline.slice(0, 4)
const xy = ([x, y]) => [(x - 557) / 75.8, (y - 636) / 75.8]
const points = (vertices) => vertices.map((p) => p.join(',')).join(' ')
function node(parent, tag, attrs = {}) {
  const n = document.createElementNS(parent.namespaceURI, tag)
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
  parent.append(n)
  return n
}
const box = (g, x, y, width, height, fill) =>
  node(g, 'rect', { x, y, width, height, fill })
const polygon = (g, vertices, fill, stroke = 'none', width = 1) =>
  node(g, 'polygon', {
    points: points(vertices),
    fill,
    stroke,
    'stroke-width': width,
  })
function label(parent, text, x, y, size, fill) {
  const el = node(parent, 'text', {
    x,
    y,
    'text-anchor': 'middle',
    'font-size': size,
    'font-weight': 650,
    fill,
  })
  el.textContent = text
  return el
}

// Coordenadas de los esquemas de situación. Los dos dibujos de planta
// reutilizan los SVG del mapa y se alinean con los vértices del solar.
function plan(g, i) {
  const full = i <= 2
  polygon(
    g,
    full ? lot : outline,
    i === 0
      ? '#99b7c8'
      : i === 1
        ? '#8a8069'
        : i === 6
          ? 'var(--roof)'
          : '#c7d7ce',
  )
  if (i === 2 || i === 0) {
    const [x, y, size] = i === 2 ? [68, 115, 1008] : [61, 116, 1014]
    node(g, 'image', {
      x,
      y,
      width: size,
      height: size,
      href:
        i === 2 ? './assets/planta-baja.svg?v=4.6.1' : './assets/sotano-2.svg',
    })
  }
  if (i >= 3 && i <= 5) {
    // Los trazos describen zonas de paso, nunca linderos de viviendas.
    node(g, 'path', {
      d: 'M279 968H884L830 327 272 509 290 639',
      fill: 'none',
      stroke: '#9cafaa',
      'stroke-width': 32,
      'stroke-linejoin': 'round',
    })
    node(g, 'path', {
      d: 'M279 968H884L830 327 272 509 290 639',
      fill: 'none',
      stroke: '#f9f8ee',
      'stroke-width': 3,
      'stroke-dasharray': '14 12',
    })
    for (const [x, y] of cores) {
      box(g, x - 44, y - 23, 88, 84, '#547975')
      for (let j = 0; j < 6; j++)
        box(g, x - 35, y - 16 + j * 12, 43, 5, '#c7dbd1')
      box(g, x + 14, y - 14, 21, 59, '#8faba6')
    }
  }
  if (i === 6) {
    const area = (x, y, w, d, fill) =>
      polygon(
        g,
        [
          sitePoint(x, y),
          sitePoint(x + w, y),
          sitePoint(x + w, y + d),
          sitePoint(x, y + d),
        ],
        fill,
      )
    area(5.15, 0.14, 3.54, 0.99, '#fcf9e9')
    area(5.26, 0.22, 3.32, 0.81, '#21aebe')
    for (let n = 0; n < 4; n++) {
      area(5.5 + n * 0.52, 1.14, 0.32, 0.4, '#fff7e2')
      area(5.5 + n * 0.52, 1.14, 0.32, 0.09, '#c97250')
    }
    for (const [x, y] of cores) box(g, x - 46, y - 17, 96, 72, '#e1dbd1')
  }
  polygon(
    g,
    full ? lot : outline,
    'none',
    i === 0 ? '#89d8ff' : i === 1 ? '#ffe096' : '#f1f0df',
    4,
  )
}

// Cada alzado se proyecta en un plano vertical. Se mantienen los huecos,
// terrazas y paños cerámicos del mismo modelo usado en la portada.
function elevation(g, i, side) {
  const w = side ? 6 : 10
  if (i < 2) {
    const accent = i ? '#ffe096' : '#89d8ff'
    box(
      g,
      0,
      0,
      w,
      1,
      i ? (side ? '#44341f' : '#694f35') : side ? '#122f45' : '#1f4861',
    )
    box(g, 0, 0.78, w, 0.09, accent)
    for (let x = 0; x < w; x += 2) {
      box(g, x, 0, 0.14, 1, '#98ada6')
      box(g, x + 0.5, 0.18, 1, 0.05, '#fff8df')
    }
  } else if (i === 6) {
    box(g, 0, 0, w, 1, 'var(--edge)')
  } else {
    const e = elevations[Number(side)][i - 2]
    box(g, 0, 0, w, 1, side ? 'var(--return)' : 'var(--stone)')
    for (const [a, b] of e.clay)
      box(g, a, 0, b - a, 0.86, side ? 'var(--clayShade)' : 'var(--clay)')
    for (const [a, b] of e.windows)
      box(g, a, 0.13, b - a, i === 2 ? 0.52 : 0.68, 'var(--side-glass)')
    for (const [a, b] of e.bays) {
      box(g, a, 0.09, b - a, 0.74, '#283f49')
      box(g, a, 0.56, b - a, 0.28, 'var(--balustrade)')
      box(g, a, 0.52, b - a, 0.035, '#faf5dc')
    }
  }
  box(g, 0, 0.91, w, 0.09, 'var(--band)')
  if (i === 2 && !side) {
    const [l, r] = garageDoor
    box(g, l, 0.15, r - l, 0.85, '#283637')
    for (let n = 0; n < 24; n++)
      box(g, l + (n * (r - l)) / 24, 0.16, 0.022, 0.81, '#aa9b90')
    box(g, (l + r) / 2 - 0.025, 0.15, 0.05, 0.85, '#171c1c')
  }
}
function makeStorey(svg, i) {
  const group = node(svg, 'g', { 'data-storey': i })
  const sides = [false, true].map((side) => {
    const g = node(group, 'g')
    elevation(g, i, side)
    return g
  })
  const top = node(group, 'g')
  plan(top, i)
  const badge = node(group, 'g', { class: 'floorBadge' })
  node(badge, 'path', { d: 'M22 0H43', stroke: '#bed0c4', 'stroke-width': 1 })
  node(badge, 'rect', {
    x: -23,
    y: -14,
    width: 46,
    height: 28,
    rx: 9,
    stroke: '#bad1c6',
    fill: '#133b37',
  })
  label(
    badge,
    storeys[i][0],
    0,
    6,
    16,
    i === 0 ? '#89d8ff' : i === 1 ? '#ffe096' : '#f7f8e6',
  )
  return { group, top, sides, badge }
}

export function storeyExplorer(gallery, locate) {
  const svg = $('storeyModel'),
    list = $('storeyList')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let home = null
  let angle = 36,
    level = null,
    spread = true,
    portal = 0,
    frame = 0,
    active = false
  try {
    const saved = localStorage.getItem(key)
    if (/^[123]$/.test(saved)) portal = Number(saved)
  } catch {}
  const decks = storeys.map((_, i) => makeStorey(svg, i))
  const trace = node(svg, 'g', { 'pointer-events': 'none', class: 'coreTrace' })
  const route = node(trace, 'path', {
    stroke: '#e6efa9',
    'stroke-width': 2,
    'stroke-dasharray': '5 5',
    fill: 'none',
  })
  const stops = storeys.map(() =>
    node(trace, 'circle', {
      r: 5,
      stroke: '#133b37',
      'stroke-width': 1.8,
      fill: '#e6efa9',
    }),
  )
  const pins = cores.map((_, i) => {
    const g = node(svg, 'g', { 'data-core': i + 1 })
    node(g, 'path', { d: 'M0 0V-19', stroke: '#123c36', 'stroke-width': 3 })
    node(g, 'circle', {
      r: 5,
      fill: '#f1f6c7',
      stroke: '#113b35',
      'stroke-width': 2,
    })
    node(g, 'circle', {
      r: 19,
      cy: -29,
      stroke: '#eff8db',
      'stroke-width': 1.4,
      fill: '#123c36',
    })
    label(g, 'P' + (i + 1), 0, -23, 16, '#fffef3')
    return g
  })
  const buttons = storeys.map(([short, name], i) => {
    const b = element('button')
    b.setAttribute('aria-label', name)
    b.append(element('b', short), element('span', name))
    b.onclick = () => select(i)
    list.prepend(b)
    return b
  })
  // Un único bucle permite invertir o interrumpir una transición al tocar
  // otra planta. Los niveles inferiores quedan como referencia en el corte.
  const joinedRows = () =>
    storeys.map((_, i) => [201 + (3 - i) * 24 + (i === 6 ? 18 : 0), 1])
  const focused = () => home && level === home.level && portal === home.portal
  const pose = () => ({
    focus: focused() ? home.focus : [0, 0],
    tilt: level === null ? (spread ? 5.4 : 10) : focused() ? 24 : 19,
    scale: level === null ? 24 : focused() ? 34 : 28,
    rows:
      level === null && !spread
        ? joinedRows()
        : storeys.map((_, i) => {
            if (level === null) return [204 + (3 - i) * 48, 1]
            if (i === level) return [196, 1]
            return i > level
              ? [-160 - (i - level) * 50, 0]
              : [
                  196 + (level - i) * 25,
                  level - i === 1 ? 0.18 : level - i === 2 ? 0.07 : 0,
                ]
          }),
  })
  let current = pose()
  function draw() {
    const a = (angle * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a)
    const { scale: w, tilt: h } = current
    const [fx, fy] = current.focus
    const px = ([x, y]) => 311 + ((x - fx) * c - (y - fy) * s) * w
    const py = ([x, y]) => ((x - fx) * s + (y - fy) * c) * h
    const corner = lot.map(xy)
    const origin = xy([0, 0])
    for (const [i, { group, top, sides, badge }] of decks.entries()) {
      const [y, opacity] = current.rows[i]
      group.style.display = opacity <= 0.001 ? 'none' : ''
      if (opacity <= 0.001) continue
      group.setAttribute('transform', 'translate(0 ' + y + ')')
      group.setAttribute('opacity', opacity)
      group.style.pointerEvents = opacity < 0.8 ? 'none' : ''
      top.setAttribute(
        'transform',
        'matrix(' +
          [
            (c * w) / 75.8,
            (s * h) / 75.8,
            (-s * w) / 75.8,
            (c * h) / 75.8,
            px(origin),
            py(origin),
          ].join(' ') +
          ')',
      )
      for (const [k, side] of sides.entries()) {
        const from = corner[k],
          to = corner[k + 1],
          len = k ? 6 : 10
        side.setAttribute(
          'transform',
          'matrix(' +
            [
              (px(to) - px(from)) / len,
              (py(to) - py(from)) / len,
              0,
              i === 6 ? 6 : 24,
              px(from),
              py(from),
            ].join(' ') +
            ')',
        )
      }
      badge.style.display = level === null && spread ? '' : 'none'
      badge.setAttribute(
        'transform',
        'translate(' + (px(corner[0]) - 46) + ' ' + (py(corner[0]) + 6) + ')',
      )
    }
    trace.style.display = level === null && portal ? '' : 'none'
    if (level === null && portal) {
      const along = stops.map((dot, index) => {
        const pos = xy((index === 0 ? parkingCores : cores)[portal - 1])
        const x = px(pos),
          y = current.rows[index][0] + py(pos)
        dot.setAttribute('cx', x)
        dot.setAttribute('cy', y)
        return x + ',' + y
      })
      route.setAttribute('d', 'M' + along.join('L'))
    }
    for (const [i, pin] of pins.entries()) {
      pin.style.display = level === null ? 'none' : ''
      if (level === null) continue
      const position = xy((level === 0 ? parkingCores : cores)[i])
      pin.setAttribute('opacity', current.rows[level][1])
      pin.setAttribute(
        'transform',
        'translate(' +
          px(position) +
          ' ' +
          (current.rows[level][0] + py(position)) +
          ')',
      )
    }
  }
  function animate() {
    cancelAnimationFrame(frame)
    const from = current,
      to = pose(),
      start = performance.now()
    const step = (now) => {
      const t = reduced.matches
        ? 1
        : clamp((now - start) / (focused() ? 940 : 510), 0, 1)
      const lerp = (a, b) => a + (b - a) * t * t * (3 - 2 * t)
      current = {
        focus: from.focus.map((v, i) => lerp(v, to.focus[i])),
        scale: lerp(from.scale, to.scale),
        tilt: lerp(from.tilt, to.tilt),
        rows: from.rows.map((row, i) =>
          row.map((v, j) => lerp(v, to.rows[i][j])),
        ),
      }
      draw()
      frame = t < 1 ? requestAnimationFrame(step) : 0
      svg.classList.toggle('moving', t < 1)
    }
    step(start)
  }
  function photos() {
    const button = $('portalPhotos')
    button.hidden = !portal
    if (!portal) return
    const n = gallery
      .rows()
      .filter((row) => photoZone(row) === 'portal' + portal).length
    button.textContent =
      'Ver portal ' +
      portal +
      ' en el mapa' +
      (gallery.ready() ? ' · ' + n + (n === 1 ? ' foto' : ' fotos') : '')
  }
  function update() {
    svg.dataset.level =
      level === null ? (spread ? 'separated' : 'joined') : String(level)
    svg.dataset.portal = String(portal)
    for (const [i, b] of buttons.entries())
      b.setAttribute('aria-pressed', String(level === i))
    for (const [i, b] of [...$('portalChoices').children].entries()) {
      b.setAttribute('aria-pressed', String(portal === i + 1))
      pins[i].classList.toggle('picked', portal === i + 1)
    }
    $('stackFloors').textContent =
      level !== null
        ? 'Ver todas'
        : spread
          ? 'Juntar plantas'
          : 'Separar plantas'
    $('storeyName').textContent =
      level === null ? 'Adrio III · 7 niveles' : storeys[level][1]
    $('storeyNote').textContent =
      level === null
        ? 'Elige una planta para retirar las superiores y ver el interior del conjunto.'
        : storeys[level][2]
    $('modelState').textContent =
      level === null
        ? spread
          ? 'Plantas separadas'
          : 'Edificio completo'
        : storeys[level][1] + (portal ? ' · Portal ' + portal : '')
    $('portalHint').textContent = portal
      ? 'Vuelve a pulsar el portal para quitar la selección.'
      : 'Elige un portal para localizarlo. La selección se guarda en este dispositivo.'
    $('storeyMap').hidden = level === null || !storeys[level][3]
    if (level !== null)
      $('storeyMap').textContent =
        level === 6
          ? 'Ver cubierta en el mapa'
          : 'Ver ' + storeys[level][1].toLowerCase() + ' en el mapa'
    if (home) {
      const onFloor = home.level === level && home.portal === portal
      if (home.mark) home.mark.style.display = onFloor ? '' : 'none'
      if (onFloor)
        $('storeyNote').textContent = home.mark
          ? 'En ámbar, ubicación aproximada de tu vivienda.'
          : 'Se señala tu portal. La posición de la puerta no está documentada.'
      $('portalHint').textContent = 'La selección de esta vista es temporal.'
    }
    photos()
    animate()
  }
  function select(i) {
    level = level === i ? null : i
    spread = true
    update()
  }
  function pick(id) {
    portal = portal === id ? 0 : id
    if (!home)
      try {
        if (portal) localStorage.setItem(key, String(portal))
        else localStorage.removeItem(key)
      } catch {}
    if (portal && level === null) level = 2
    update()
  }
  for (const b of $('portalChoices').children)
    b.onclick = () => pick(Number(b.dataset.core))
  $('stackFloors').onclick = () => {
    spread = level !== null || !spread
    level = null
    update()
  }
  $('portalPhotos').onclick = () => locate('portal' + portal, 'ground')
  $('storeyMap').onclick = () => locate(storeys[level][3], storeys[level][4])
  return {
    enter() {
      if (active) return
      active = true
      current.rows = joinedRows()
      current.tilt = 10
      update()
    },
    locate(index, id, shape) {
      const points = (shape || [cores[id - 1]]).map(xy)
      const focus = [0, 1].map(
        (k) =>
          (points.reduce((sum, p) => sum + p[k], 0) / points.length) * 0.57,
      )
      home = { level: index, portal: id, previous: portal, focus }
      level = index
      portal = id
      spread = true
      if (shape) {
        home.mark = polygon(decks[level].top, shape, '#ffb32f', '#76370b', 7)
        home.mark.setAttribute('class', 'homeFootprint')
      }
      update()
    },
    clear() {
      level = null
      spread = true
      if (home) {
        home.mark?.remove()
        portal = home.previous
        home = null
        current = pose()
        update()
        cancelAnimationFrame(frame)
        svg.classList.remove('moving')
        if (!portal) $('portalPhotos').textContent = ''
      }
    },
    leave() {
      active = false
      cancelAnimationFrame(frame)
    },
    angle: () => angle,
    move(value) {
      angle = clamp(value, 20, 70)
      svg.dataset.angle = String(Math.round(angle))
      draw()
    },
    hit(target) {
      const pin = target.closest('[data-core]'),
        deck = target.closest('[data-storey]')
      if (pin) pick(Number(pin.dataset.core))
      else if (deck) select(Number(deck.dataset.storey))
    },
    step(delta) {
      const next =
        level === null ? (delta > 0 ? 0 : 6) : clamp(level + delta, 0, 6)
      if (next !== level) select(next)
    },
    photos,
  }
}
