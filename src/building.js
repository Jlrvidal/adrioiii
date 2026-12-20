import {
  footprint,
  plaza,
  planters,
  garageDoor,
  sitePoint,
  withinFloor,
  elevations,
} from './site.js?v=4.8.0'
import { descriptions } from './phases.js'

// Axonometría ilustrativa. Cada grupo añade una fase, sin consultar hitos reales.
let sceneId = 0
export function building(svg) {
  const prefix = 'adrio-scene-' + ++sceneId
  function node(parent, tag, attrs) {
    const n = document.createElementNS(svg.namespaceURI, tag)
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
    parent.append(n)
    return n
  }
  // Tres proyecciones del mismo edificio. La vista de calle conserva las verticales.
  let exterior = false,
    aerial = false,
    garageDetail = false,
    angle = 45,
    cos = Math.SQRT1_2,
    sin = Math.SQRT1_2,
    rotation = 0
  svg.classList.add('architecture')
  const project = []
  const boomParts = []
  let slew = 0,
    animatingArm = false
  function rotateArm([x, y, z]) {
    const a = x - cx,
      b = (y - cy) * 1.65,
      c = Math.cos(slew),
      s = Math.sin(slew)
    return point([cx + a * c - b * s, cy + (a * s + b * c) / 1.65, z])
  }
  function point([x, y, z]) {
    let projected
    if (exterior && !aerial) {
      // Dos puntos de fuga. La arista de esquina permanece en cuadro al girar.
      const k = (angle - 32) / 38,
        front = (10 - x) / 10,
        side = (6 - y) / 6
      const d = Math.max(
        0.28,
        1 + front * (0.62 + 0.69 * k) + side * (1.55 - 0.8 * k),
      )
      const corner = 402 - k * 158
      projected = [
        corner + (-front * (523 - 100 * k) + side * (282 + 228 * k)) / d,
        286 + (39 - z * 59) / d,
      ]
    } else {
      const [a, b] = sitePoint(x, y)
      const u = (a - 557) / 75.8,
        v = (b - 636) / 75.8
      if (aerial) {
        const c = Math.cos(((angle - 45) * Math.PI) / 180),
          r = Math.sin(((angle - 45) * Math.PI) / 180)
        projected = [
          295 + (u * c - v * r) * 25,
          231 + (u * r + v * c) * 23 - z * 9,
        ]
      } else {
        projected = [
          295 + (u * cos - v * sin) * 26.8,
          garageDetail
            ? 137 + (u * sin + v * cos) * 7.6 - z * 69
            : 207 + (u * sin + v * cos) * 11.8 - z * 28,
        ]
      }
    }
    return projected.map((v) => Math.round(v * 10) / 10).join(',')
  }
  function rotate(value) {
    angle = Math.max(20, Math.min(70, value))
    if (rotation) return
    rotation = requestAnimationFrame(() => {
      rotation = 0
      cos = Math.cos((angle * Math.PI) / 180)
      sin = Math.sin((angle * Math.PI) / 180)
      svg.dataset.angle = String(Math.round(angle))
      for (const draw of project) draw()
    })
  }
  const mint = '#c9eddb',
    gold = '#ffdb87'
  const defs = node(svg, 'defs', {})
  function glazing(name, colors) {
    const id = prefix + '-' + name
    const gradient = node(defs, 'linearGradient', {
      id,
      x1: '0%',
      x2: '22%',
      y1: '0%',
      y2: '100%',
    })
    for (const [i, color] of colors.entries())
      node(gradient, 'stop', {
        offset: i / (colors.length - 1),
        'stop-color': color,
      })
    return 'url(#' + id + ')'
  }
  const glassFront = glazing('window', [
    'var(--paneTop)',
    'var(--paneMid)',
    'var(--paneBase)',
  ])
  const sky = glazing('sky', [
    'var(--paneMid)',
    'var(--frost)',
    'var(--balustrade)',
  ])
  const glassRail = glazing('rail', [
    'var(--frost)',
    'var(--balustrade)',
    'var(--railFoot)',
  ])
  let group = node(svg, 'g', { opacity: 0.23, class: 'siteGrid' })
  function line(points, stroke = mint, width = 1, fill = 'none') {
    const path = node(group, 'path', {
      stroke,
      'stroke-width': width,
      fill,
    })
    const projectPoint = animatingArm ? rotateArm : point
    const draw = () =>
      path.setAttribute(
        'd',
        'M' + points.map(projectPoint).join('L') + (fill === 'none' ? '' : 'Z'),
      )
    project.push(draw)
    if (animatingArm) boomParts.push(draw)
    draw()
    return path
  }
  const rect = (x, y, z, w, d, fill, edge = mint) =>
    line(
      [
        [x, y, z],
        [x + w, y, z],
        [x + w, y + d, z],
        [x, y + d, z],
      ],
      edge,
      1,
      fill,
    )
  function block(x, y, z, w, d, h, top, front, side, edge = mint) {
    line(
      [
        [x, y + d, z],
        [x + w, y + d, z],
        [x + w, y + d, z + h],
        [x, y + d, z + h],
      ],
      edge,
      1,
      front,
    )
    line(
      [
        [x + w, y, z],
        [x + w, y + d, z],
        [x + w, y + d, z + h],
        [x + w, y, z + h],
      ],
      edge,
      1,
      side,
    )
    rect(x, y, z + h, w, d, top, edge)
  }
  for (let i = -12; i <= 22; i += 2) {
    line(
      [
        [i, -14, 0],
        [i, 21, 0],
      ],
      mint,
      0.7,
    )
    line(
      [
        [-14, i, 0],
        [22, i, 0],
      ],
      mint,
      0.7,
    )
  }
  group.setAttribute('stroke-dasharray', '4 5')
  for (const x of [0, 10])
    for (const y of [0, 6])
      line([
        [x, y, -3],
        [x, y, 6],
      ])
  const street = node(svg, 'g', { class: 'street', 'pointer-events': 'none' })
  group = street
  rect(-0.45, -0.1, 0, 10.94, 6.42, 'var(--walk)', 'var(--edge)')
  rect(-0.45, 6.32, 0, 12.8, 0.59, 'var(--road)', 'var(--road)').setAttribute(
    'class',
    'frontStreet',
  )
  group = node(street, 'g', { class: 'pedestrianSquare' })
  line(
    plaza.map(([x, y]) => [x, y, 0]),
    'var(--band)',
    0.72,
    'var(--edge)',
  )
  for (const x of [10.47, 10.94, 11.41, 11.88])
    line(
      [
        [x, 0, 0],
        [x, 6.32, 0],
      ],
      'var(--shadow)',
      0.38,
    )
  for (let i = 1; i < 13; i++)
    line(
      [
        [10, i * 0.48, 0],
        [12.35, i * 0.48, 0],
      ],
      'var(--shadow)',
      0.38,
    )
  group = street
  for (let i = 0; i < 6; i++)
    rect(10.24 + i * 0.25, 6.37, 0.01, 0.135, 0.49, '#dedfd8', '#dedfd8')
  for (let i = 0; i < 6; i++)
    rect(0.2 + i * 1.52, 6.66, 0.01, 0.7, 0.014, '#c7c9bc', '#c7c9bc')
  for (let i = 0; i < 15; i++)
    line(
      [
        [i * 0.7, 6, 0],
        [i * 0.7, 6.32, 0],
      ],
      'var(--shadow)',
      0.38,
    )
  line(
    [
      [-0.45, 6.32, 0],
      [12.35, 6.32, 0],
    ],
    'var(--band)',
    1.8,
  )
  // El patio queda al aire libre, entre los tres portales.
  const courtFloor = node(street, 'g', { class: 'patioFloor' })
  group = courtFloor
  const patio = footprint.slice(4).map(([x, y]) => [x, y, 0])
  line(patio, 'none', 0, 'var(--edge)')
  line(
    patio.map(([x, y]) => [x, y, 0.94]),
    'none',
    0,
    '#132827',
  ).setAttribute('opacity', 0.23)
  const layers = [],
    parts = []
  function part(at) {
    group = node(layers.at(-1), 'g', {})
    parts.push({ group, phase: layers.length - 1, at })
  }
  function layer() {
    group = node(svg, 'g', { 'data-layer': layers.length })
    node(group, 'title', {}).textContent = descriptions[layers.length][1]
    layers.push(group)
  }
  layer()
  // Vista en sección de la excavación. Los dos muros del fondo sitúan
  // la cimentación por debajo de la cota de calle.
  part(0)
  line(
    [
      [0, 6, 0],
      [0, 0, 0],
      [0, 0, -2.14],
      [0, 6, -2.14],
    ],
    '#87b9a7',
    1,
    '#265b52',
  )
  line(
    [
      [0, 0, 0],
      [10, 0, 0],
      [10, 0, -2.14],
      [0, 0, -2.14],
    ],
    '#87b9a7',
    1,
    '#31695b',
  )
  for (let i = 0; i <= 16; i++) {
    const [x, y] = i < 6 ? [0, 6 - i] : [i - 6, 0]
    line(
      [
        [x, y, 0],
        [x, y, -2.14],
      ],
      '#7dafa0',
      0.85,
    )
  }
  for (const z of [-1, -0.18, 0])
    line(
      [
        [0, 6, z],
        [0, 0, z],
        [10, 0, z],
      ],
      mint,
      1.3,
    )
  part(0.025)
  block(0, 0, -2.25, 10, 6, 0.11, '#194039', '#438072', '#2b655e')
  for (let x = 1; x < 10; x++)
    line(
      [
        [x, 0, -2.13],
        [x, 6, -2.13],
      ],
      '#3f6a61',
      0.8,
    )
  for (let y = 1; y < 6; y++)
    line(
      [
        [0, y, -2.13],
        [10, y, -2.13],
      ],
      '#3f6a61',
      0.8,
    )
  // Vigas de atado, zapatas y arranques de los pilares.
  for (const y of [0, 3, 6]) {
    part(0.42 + y * 0.04)
    block(0, y - 0.1, -2.14, 10, 0.2, 0.16, '#a5cdb6', '#518d82', '#377263')
  }
  for (let x = 0; x <= 10; x += 2) {
    part(0.68 + x * 0.024)
    block(x - 0.1, 0, -2.14, 0.2, 6, 0.16, '#a5cdb6', '#518d82', '#377263')
  }
  for (const y of [0, 3, 6])
    for (let x = 0; x <= 10; x += 2) {
      part(0.045 + (x + y) * 0.021)
      block(
        x - 0.32,
        y - 0.32,
        -2.16,
        0.64,
        0.64,
        0.29,
        '#d6dabc',
        '#87b1a1',
        '#588c85',
      )
      for (const dx of [-0.11, 0.11]) {
        line(
          [
            [x + dx, y, -1.87],
            [x + dx, y, -1.32],
          ],
          gold,
          1.6,
        )
      }
      for (const z of [-1.72, -1.5])
        line(
          [
            [x - 0.16, y, z],
            [x + 0.16, y, z],
          ],
          gold,
          1.3,
        )
    }
  function deck(z, fill, edge) {
    const path = line(
      footprint.map(([x, y]) => [x, y, z]),
      edge,
      0.8,
      fill,
    )
    path.setAttribute('class', 'residentialFloor')
  }
  function slab(z) {
    if (z <= 0)
      return block(0, 0, z - 0.12, 10, 6, 0.12, '#679689', '#b7d7bd', '#4d8279')
    for (const [i, a] of footprint.entries()) {
      const b = footprint[(i + 1) % footprint.length]
      line(
        [
          [...a, z - 0.12],
          [...b, z - 0.12],
          [...b, z],
          [...a, z],
        ],
        '#96bab0',
        0.55,
        i === 0 ? '#b7d7bd' : '#4d8279',
      )
    }
    deck(z, '#679689', mint)
  }
  // Los dos alzados se dibujan en coordenadas locales. u recorre la fachada
  // y el último valor desplaza el punto hacia la calle (balcones en voladizo).
  const face = (side, u, z, out = 0) =>
    side ? [10 + out, 6 - u, z] : [u, 6 + out, z]
  function panel(side, a, b, low, high, color, out = 0) {
    return line(
      [
        face(side, a, low, out),
        face(side, b, low, out),
        face(side, b, high, out),
        face(side, a, high, out),
      ],
      color,
      0.45,
      color,
    )
  }
  // Sección de los frentes abiertos. Colores y pilares de referencia,
  // sin atribuir al primer sótano la distribución de plazas del segundo.
  const levels = [
    { z: -2, tint: '#89d8ff', wall: '#17415c', shade: '#102d44' },
    { z: -1, tint: '#ffe096', wall: '#634a31', shade: '#433321' },
  ]
  function garageSection({ z, tint, wall, shade }) {
    group = node(group, 'g', { 'data-garage': z })
    for (const side of [false, true]) {
      const w = side ? 6 : 10
      panel(side, 0, w, z, z + 0.88, side ? shade : wall)
      panel(side, 0, w, z + 0.68, z + 0.88, '#132b32')
      panel(side, 0, w, z, z + 0.17, side ? '#506769' : '#697f7e')
      panel(side, 0, w, z + 0.17, z + 0.22, tint)
      for (let i = 0; i < w; i += 2) {
        panel(side, i + 0.52, i + 1.48, z + 0.72, z + 0.758, '#fffce2')
        panel(side, i, i + 0.16, z, z + 0.88, '#a4b9b3')
        panel(side, i, i + 0.16, z + 0.3, z + 0.52, tint)
        panel(side, i + 0.16, i + 0.23, z, z + 0.88, '#465e60')
      }
      panel(side, w - 0.13, w, z, z + 0.88, '#afc4bd')
      panel(side, 0, w, z - 0.085, z, '#d7e5df')
    }
  }
  const floor = (z) => {
    const n = z < 0 ? 2 : 4,
      k = z < 0 ? z + 2 : z
    for (const y of z < 0 ? [0, 3, 6] : [0, 1.3, 2.7, 4.35, 6]) {
      part((k + y * 0.09 + (k ? 0.08 : 0)) / n)
      for (let x = 0; x <= 10; x += 2) {
        if (
          z >= 0 &&
          !withinFloor(Math.min(9.98, x + 0.02), Math.min(5.98, y + 0.02))
        )
          continue
        line(
          [
            [x, y, z],
            [x, y, z + 1],
          ],
          z < 0 ? '#84b5a7' : mint,
          2.4,
        )
      }
    }
    part((k + 1) / n)
    group.dataset.slab = z + 1
    slab(z + 1)
    if (z < 0) garageSection(levels[k])
  }
  layer()
  floor(-2)
  floor(-1)
  // Referencia visual en el centro del solar, dentro del futuro patio.
  // Los tramos bajo rasante quedan tapados conforme se cierran los garajes.
  const base = node(svg, 'g', { class: 'crane', 'pointer-events': 'none' })
  const cx = 5,
    cy = 3,
    boom = 4.65,
    peak = boom + 1.08
  const steel = 'var(--crane)',
    shade = '#144580',
    rim = '#89cdff'
  function tower(parent, low, high, steps) {
    group = node(parent, 'g', {})
    const edge = (x, y, z) => [cx + x, cy + y, z]
    const corners = [
      [-0.2, 0.12],
      [0.2, 0.12],
      [0.2, -0.12],
    ]
    for (const [x, y] of corners)
      line([edge(x, y, low), edge(x, y, high)], steel, 2.4)
    for (let n = 0; n < steps; n++) {
      const z = low + ((high - low) * n) / steps,
        next = low + ((high - low) * (n + 1)) / steps
      const [left, mid, right] = corners.map(([x, y]) => edge(x, y, z))
      line([left, mid, right], steel, 1.3)
      line([left, edge(0.2, 0.12, next), right], steel, 1.25)
    }
    return group
  }
  const pit = tower(base, -1.91, -1, 2)
  block(
    cx - 0.52,
    cy - 0.34,
    -2.14,
    1.04,
    0.68,
    0.23,
    '#b3c9cc',
    '#79949b',
    '#536e80',
  )
  const lower = tower(base, -1, 0, 3)
  tower(base, 0, 2.4, 6)
  layer()
  for (let z = 0; z < 4; z++) floor(z)
  // Los forjados ocultan el pie de la torre. La pluma queda por encima.
  const crane = node(svg, 'g', { class: 'crane', 'pointer-events': 'none' })
  tower(crane, 2.4, boom, 6)
  animatingArm = true
  group = node(crane, 'g', { class: 'blueBoom' })
  const arm = (distance, z) => [cx + distance, cy - distance * 0.24, z]
  const rear = -1.85,
    tip = 6.55
  for (const h of [boom, boom + 0.32])
    line([arm(rear, h), arm(tip, h)], steel, 2.1)
  for (let n = 0; n < 14; n++) {
    const x = rear + n * 0.6
    line(
      [arm(x, boom), arm(x + 0.3, boom + 0.32), arm(x + 0.6, boom)],
      steel,
      1.35,
    )
  }
  line(
    [arm(rear, boom + 0.32), arm(0, peak), arm(tip - 0.6, boom + 0.32)],
    steel,
    1.25,
  )
  line(
    [arm(-0.23, boom + 0.32), arm(0, peak), arm(0.23, boom + 0.32)],
    steel,
    2,
  )
  block(
    cx + rear,
    cy - rear * 0.24 - 0.19,
    boom - 0.34,
    0.85,
    0.39,
    0.33,
    steel,
    shade,
    '#2167aa',
    steel,
  )
  block(
    cx + 0.2,
    cy - 0.23,
    boom - 0.49,
    0.54,
    0.39,
    0.47,
    steel,
    '#bce3f8',
    shade,
    steel,
  )
  const hook = 4.66
  line(
    [
      arm(hook, boom),
      arm(hook, 3.06),
      arm(hook + 0.13, 2.94),
      arm(hook + 0.26, 3.06),
    ],
    steel,
    1.55,
  )
  block(
    cx + hook - 0.1,
    cy - hook * 0.24 - 0.09,
    3.1,
    0.2,
    0.18,
    0.2,
    rim,
    steel,
    shade,
    steel,
  )
  animatingArm = false
  // Baliza y focos nocturnos de la excavación.
  group = node(crane, 'g', { class: 'workLights' })
  for (const [x, y, z] of [
    [cx, cy, peak],
    [0, 5, 0.24],
    [8, 0, 0.24],
  ]) {
    const bulb = node(group, 'circle', { r: 3, fill: '#fff6cb' })
    const draw = () => {
      const [cx, cy] = point([x, y, z]).split(',')
      bulb.setAttribute('cx', cx)
      bulb.setAttribute('cy', cy)
    }
    project.push(draw)
    draw()
    if (z < 1)
      line(
        [
          [x, y, 0],
          [x, y, z],
        ],
        gold,
        2,
      )
  }
  layer()
  // Retornos al patio. La envolvente recorre los mismos vértices que los forjados.
  for (let i = 2; i < footprint.length; i++) {
    const a = footprint[i],
      b = footprint[(i + 1) % footprint.length]
    const wall = (t, z) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      z,
    ]
    const bays = Math.floor(Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.7))
    for (let z = 0; z < 4; z++) {
      part(z / 4)
      group.setAttribute('class', 'court')
      line(
        [wall(0, z), wall(1, z), wall(1, z + 1), wall(0, z + 1)],
        'var(--shadow)',
        0.5,
        i % 2 ? 'var(--edge)' : 'var(--return)',
      )
      line([wall(0, z + 0.91), wall(1, z + 0.91)], 'var(--band)', 1)
      for (let j = 0; j < bays; j++) {
        const l = (j + 0.26) / bays,
          r = (j + 0.62) / bays
        line(
          [
            wall(l, z + 0.1),
            wall(r, z + 0.1),
            wall(r, z + 0.8),
            wall(l, z + 0.8),
          ],
          'var(--shadow)',
          0.4,
          'var(--side-glass)',
        )
      }
    }
  }
  for (let z = 0; z < 4; z++) {
    for (const side of [false, true]) {
      const w = side ? 6 : 10
      const { windows, clay, bays } = elevations[Number(side)][z]
      const ivory = side ? 'var(--return)' : 'var(--stone)'
      const trim = side ? 'var(--edge)' : 'var(--band)'
      const terracotta = side ? 'var(--clayShade)' : 'var(--clay)'
      const lower = z || 0.31,
        top = z + (z === 3 ? 0.79 : 0.825)
      part((z + (side ? 0.44 : 0)) / 4)
      group.dataset.elevation = side ? 'lateral' : 'principal'
      group.dataset.storey = z
      panel(side, 0, w, z, z + 1, ivory)
      for (const [a, b] of clay) {
        panel(side, a, b, lower, top, terracotta)
        line([face(side, a, lower), face(side, a, top)], 'var(--joint)', 0.42)
      }
      for (const [j, [a, b]] of windows.entries()) {
        const frame = panel(side, a, b, lower, top, '#393739')
        frame.setAttribute('class', 'opening')
        const glass =
          (j + 2 * z) % 5 === 1
            ? 'var(--lit)'
            : side
              ? 'var(--side-glass)'
              : glassFront
        panel(side, a + 0.024, b - 0.024, lower + 0.02, top - 0.055, glass)
        panel(side, a + 0.014, a + 0.039, lower, top, '#504949')
        panel(side, a, b, z + 0.51, z + 0.535, '#4c4542')
        line(
          [
            face(side, b - 0.035, top - 0.06),
            face(side, b - 0.035, lower + 0.046),
          ],
          '#a79a88',
          0.55,
        )
        if (b - a > 0.52)
          panel(
            side,
            (a + b) / 2 - 0.016,
            (a + b) / 2 + 0.016,
            lower,
            top,
            '#3e4143',
          )
      }
      if (!z && !side) {
        const [l, r] = garageDoor
        panel(false, 0, l, 0, 0.305, 'var(--edge)')
        for (let i = 0; i < 53; i++) {
          const u = 4.02 + i * 0.078
          line([face(false, u, 0), face(false, u, 0.305)], 'var(--joint)', 0.55)
        }
        panel(false, l, r, 0, top, '#22282c').setAttribute(
          'class',
          'garageDoor',
        )
        for (let i = 0; i < 42; i++) {
          const u = l + 0.016 + (i * (r - l)) / 42
          line([face(false, u, 0.015), face(false, u, 0.81)], '#a79a8d', 0.62)
        }
        for (const u of [l, (l + r) / 2, r])
          line([face(false, u, 0), face(false, u, top)], '#222a2e', 1.25)
        for (const h of [0.03, 0.385, 0.805])
          line([face(false, l, h), face(false, r, h)], '#303435', 1)
      }
      for (const [a, b] of bays) {
        const openCorner = z === 3 && (a === 0 || b === 10)
        const inset = z === 3 ? 0.26 : 0.12
        panel(side, a, b, z, top, 'var(--recess)')
        const mid = a + (b - a) * 0.32
        panel(side, a, mid, z, top, terracotta)
        panel(
          side,
          mid,
          b - 0.03,
          z,
          top - 0.12,
          side ? 'var(--side-glass)' : glassFront,
        )
        panel(side, mid, mid + 0.035, z, top, '#3d3a38')
        // Sombras del dintel y del lateral de cada terraza retranqueada.
        line(
          [
            face(side, a, top),
            face(side, b, top),
            face(side, b, top - 0.16),
            face(side, a + inset, top - 0.16),
          ],
          'none',
          0,
          '#1b1111',
        ).setAttribute('opacity', 0.32)
        if (openCorner) {
          const gap = (b - a) * 0.22
          panel(
            side,
            a === 0 ? a : a + gap,
            b === 10 || side ? b : b - gap,
            z,
            top,
            sky,
          )
          line([face(side, a, top), face(side, b, top)], 'var(--shadow)', 1.3)
          const corner = a === 0 ? a + 0.035 : b - 0.035
          panel(side, corner - 0.02, corner + 0.02, z, top, '#858982')
        }
      }
      panel(side, 0, w, top, z + (z === 3 ? 1.18 : 1), trim)
      line([face(side, 0, top), face(side, w, top)], 'var(--joint)', 0.62)
    }
  }
  part(0.97)
  group.setAttribute('class', 'roofDeck')
  deck(4.01, 'var(--roof)', 'var(--edge)')
  // Juntas y sombras sobre la azotea.
  for (const x of [1, 2.5, 4, 5.5, 7, 8.5])
    line(
      [
        [x, 4.78, 4.025],
        [x, 6, 4.025],
      ],
      'var(--shadow)',
      0.45,
    ).setAttribute('opacity', 0.45)
  for (const y of [2.4, 3.55, 4.78])
    line(
      [
        [7.1, y, 4.025],
        [10, y, 4.025],
      ],
      'var(--shadow)',
      0.45,
    ).setAttribute('opacity', 0.45)
  // Tres núcleos aproximados sobre las zonas rayadas del esquema de situación.
  layer()
  part(0.88)
  group.setAttribute('class', 'headhouses')
  for (const [x, y, w, d] of [
    [4.2, 4.2, 1.03, 0.62],
    [7.17, 2.52, 1.1, 0.64],
    [3.88, 1.18, 0.92, 0.57],
  ]) {
    line(
      [
        [x, y, 4.02],
        [x + w, y, 4.02],
        [x + w, y + d, 4.02],
        [x + w - 0.21, y + d + 0.11, 4.02],
        [x - 0.21, y + d + 0.11, 4.02],
        [x - 0.21, y + 0.11, 4.02],
      ],
      'none',
      0,
      '#232c30',
    ).setAttribute('opacity', 0.24)
    block(
      x,
      y,
      4.02,
      w,
      d,
      0.38,
      'var(--band)',
      'var(--stone)',
      'var(--return)',
      'var(--edge)',
    )
    rect(
      x + 0.08,
      y + 0.065,
      4.41,
      w - 0.16,
      d - 0.13,
      'var(--edge)',
      'var(--stone)',
    )
  }
  part(0.92)
  // Rejilla técnica del zócalo de esquina.
  for (let j = 0; j < 4; j++)
    panel(true, 0.02, 0.21, 0.36 + j * 0.04, 0.381 + j * 0.04, 'var(--shadow)')
  for (let z = 0; z < 4; z++) {
    part(z * 0.21)
    group.setAttribute('class', 'conduits')
    for (const x of [3.04, 3.13])
      line(
        [
          [x, 6, z === 0 ? -1.9 : z],
          [x, 6, z + 1],
          [x + 0.48, 6, z + 1],
        ],
        gold,
        1.65,
      )
  }
  layer()
  for (let z = 1; z <= 3; z++) {
    for (const side of [false, true]) {
      part((z - 1) * 0.23 + (side ? 0.11 : 0))
      group.setAttribute('class', 'terraces')
      for (const [a, b] of elevations[Number(side)][z].bays) {
        const depth =
          (side ? 1 : 0.55) * (z === 3 && (a === 0 || b === 10) ? 0.035 : 0.32)
        const reach = depth < 0.06 ? 0.035 : 0.28
        line(
          [
            face(side, a, z),
            face(side, b, z),
            face(side, b - reach, z - reach),
            face(side, Math.max(0, a - reach), z - reach),
          ],
          'none',
          0,
          '#18262d',
        ).setAttribute('opacity', 0.29)
        const at = (u, h, d = depth) => face(side, u, z + h, d)
        line(
          [at(a, -0.03, 0), at(b, -0.03, 0), at(b, -0.03), at(a, -0.03)],
          '#424b4c',
          1,
          '#646362',
        )
        panel(side, a, b, z - 0.08, z, 'var(--shadow)', depth)
        // Vegetación detrás del vidrio, en el retranqueo de la terraza.
        if (z === 3 || b - a > 2) {
          const u = a + 0.38
          panel(side, u - 0.1, u + 0.1, z, z + 0.2, '#9b6244', 0.07)
          for (const offset of [-0.16, 0, 0.16])
            line(
              [
                at(u, 0.16, 0.08),
                at(u + offset - 0.06, 0.4, 0.08),
                at(u + offset, offset ? 0.48 : 0.61, 0.08),
                at(u + offset + 0.06, 0.4, 0.08),
              ],
              '#668364',
              0.75,
              '#617c54',
            )
        }
        for (const u of [a, b])
          line(
            [at(u, 0, 0), at(u, 0), at(u, 0.39), at(u, 0.39, 0)],
            '#c0d5cf',
            0.7,
            '#729794',
          ).setAttribute('fill-opacity', 0.65)
        panel(side, a, b, z, z + 0.39, glassRail, depth).setAttribute(
          'fill-opacity',
          0.68,
        )
        const span = b - a
        line(
          [
            at(a + span * 0.07, 0),
            at(a + span * 0.26, 0),
            at(a + span * 0.46, 0.39),
            at(a + span * 0.27, 0.39),
          ],
          'none',
          0,
          '#fff',
        ).setAttribute('opacity', 0.11)
        line([at(a, 0.39), at(b, 0.39)], '#e4f2e7', 0.75)
        line([at(a, 0), at(b, 0)], '#313f42', 1.8)
        line([at((a + b) / 2, 0), at((a + b) / 2, 0.39)], '#e2e8de', 0.65)
        if (z === 3)
          line(
            [at(side ? a : b, 0.39, 0), at(side ? a : b, 0.87, 0)],
            '#d0d5cd',
            1.8,
          )
      }
    }
  }
  // Los esquemas no acotan la piscina. Se representa en el ala del portal 3.
  part(0.68)
  group.setAttribute('class', 'parapet')
  for (const [i, a] of footprint.entries()) {
    const b = footprint[(i + 1) % footprint.length]
    line(
      [
        [...a, 4],
        [...b, 4],
        [...b, 4.18],
        [...a, 4.18],
      ],
      'var(--edge)',
      0.5,
      i === 0 ? 'var(--band)' : 'var(--edge)',
    )
    line(
      [
        [...a, 4.18],
        [...b, 4.18],
      ],
      'var(--band)',
      1.45,
    )
  }
  part(0.79)
  group.setAttribute('class', 'pool')
  rect(5.18, 0.19, 4.04, 3.54, 0.87, 'var(--band)', 'var(--edge)')
  rect(5.29, 0.26, 4.065, 3.32, 0.73, 'var(--water)', '#519eac')
  for (let i = 0; i < 3; i++) {
    const y = 0.43 + i * 0.19
    line(
      [
        [5.66 + i * 0.67, y, 4.075],
        [6.62 + i * 0.67, y, 4.075],
      ],
      '#c5fcf1',
      0.9,
    )
  }
  part(0.91)
  group.setAttribute('class', 'sunDeck')
  for (const x of [5.4, 5.92, 6.44, 6.96]) {
    rect(x, 1.14, 4.06, 0.32, 0.45, '#fff2d6', '#a08f80')
    rect(x, 1.14, 4.08, 0.32, 0.11, '#d99b73', '#d99b73')
  }
  layer()
  // La acera marca la cota de calle y deja los dos cortes a la vista.
  part(0)
  group.setAttribute('class', 'pavement')
  rect(0, 6, 0, 10.44, 0.32, 'var(--walk)', 'var(--edge)')
  rect(10, 0, 0, 0.44, 6, 'var(--walk)', 'var(--edge)')
  for (let i = 0; i < 15; i++)
    line(
      [
        [i * 0.7, 6, 0],
        [i * 0.7, 6.32, 0],
      ],
      'var(--shadow)',
      0.5,
    )
  part(0.25)
  group.setAttribute('class', 'bollards')
  rect(
    garageDoor[0],
    6,
    0.008,
    garageDoor[1] - garageDoor[0],
    0.32,
    '#a8a69e',
    '#a8a69e',
  )
  for (const x of [1.32, 3.55, 7.95, 9.96, 10.35]) {
    line(
      [
        [x, 6.28, 0],
        [x, 6.28, 0.27],
      ],
      '#575c59',
      1.8,
    )
    line(
      [
        [x, 6.28, 0.235],
        [x, 6.28, 0.257],
      ],
      '#ecdfc8',
      1.8,
    )
  }
  part(0.35)
  group.setAttribute('class', 'plazaTrees')
  for (const [x, y] of planters) {
    block(
      x - 0.29,
      y - 0.16,
      0,
      0.58,
      0.32,
      0.13,
      '#9b7958',
      '#d4c3a9',
      '#ac9984',
      '#9e8976',
    )
    line(
      [
        [x, y, 0.11],
        [x, y, 1.08],
      ],
      '#78553c',
      2,
    )
    for (const [dx, dz, fill] of [
      [-0.17, 0, '#4e704a'],
      [0.16, 0.06, '#709552'],
      [0, 0.3, '#88a85b'],
    ]) {
      const points = Array.from({ length: 10 }, (_, i) => [
        x + dx + Math.cos(i * 0.628) * 0.32,
        y,
        1 + dz + Math.sin(i * 0.628) * 0.38,
      ])
      line(points, 'none', 0, fill)
    }
  }
  if (svg.id === 'explorerModel') {
    const labels = node(svg, 'g', {
      class: 'siteLabels',
      'pointer-events': 'none',
    })
    for (const [text, x, y, z] of [
      ['Portal 1', 3.3, 5.48, 4.2],
      ['Portal 2', 8.9, 3.55, 4.2],
      ['Portal 3', 2.4, 0.74, 4.2],
      ['Patio', 5, 2.83, 0],
    ]) {
      const pin = node(labels, 'g', {})
      node(pin, 'rect', {
        x: -23,
        y: -8,
        width: 46,
        height: 16,
        rx: 4,
        fill: '#14342f',
        stroke: '#c4d5ba',
        'stroke-width': 0.5,
      })
      node(pin, 'text', {
        'text-anchor': 'middle',
        y: 3,
        'font-size': 9,
        fill: '#fffbe9',
        'font-weight': 550,
      }).textContent = text
      project.push(() =>
        pin.setAttribute('transform', 'translate(' + point([x, y, z]) + ')'),
      )
    }
  }
  // Las cotas acompañan el giro de la maqueta. Antes de ejecutar cada
  // forjado son referencias de profundidad, con línea y contorno discontinuos.
  const depth = node(svg, 'g', {
    class: 'garageDepth',
    'pointer-events': 'none',
  })
  const depthTags = levels.map(({ z, tint }) => {
    const tag = node(depth, 'g', { 'data-depth': z })
    node(tag, 'path', { d: 'M-24 0H0', stroke: '#153534', 'stroke-width': 3.5 })
    node(tag, 'path', { d: 'M-24 0H0', stroke: tint, 'stroke-width': 1.8 })
    node(tag, 'circle', {
      r: 3,
      fill: tint,
      stroke: '#132b32',
      'stroke-width': 1.2,
    })
    node(tag, 'rect', {
      x: -66,
      y: -12,
      width: 44,
      height: 24,
      rx: 7,
      fill: '#102d30',
      stroke: tint,
      'stroke-width': 1.5,
    })
    node(tag, 'text', {
      x: -44,
      y: 6,
      'text-anchor': 'middle',
      'font-size': 18,
      'font-weight': 700,
      'font-family': 'system-ui,sans-serif',
      fill: tint,
    }).textContent = '−' + Math.abs(z)
    const place = () =>
      tag.setAttribute(
        'transform',
        'translate(' + point([0, 6, z + 0.45]) + ')',
      )
    project.push(place)
    place()
    return tag
  })
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  // El giro se limita a la pluma. La torre permanece anclada en el patio.
  let craneFrame = 0,
    inView = false,
    lastDraw = 0
  function moveBoom(t) {
    craneFrame = 0
    if (
      !inView ||
      !motion.matches ||
      document.hidden ||
      crane.style.display === 'none'
    )
      return
    if (
      t - lastDraw >= 64 &&
      !(svg.id === 'building' && document.querySelector('dialog[open]'))
    ) {
      lastDraw = t
      slew = Math.sin(t * 0.00039) * 0.28
      for (const draw of boomParts) draw()
    }
    craneFrame = requestAnimationFrame(moveBoom)
  }
  function wake() {
    if (
      inView &&
      !craneFrame &&
      motion.matches &&
      !document.hidden &&
      crane.style.display !== 'none'
    )
      craneFrame = requestAnimationFrame(moveBoom)
  }
  if (['building', 'explorerModel'].includes(svg.id)) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      wake()
    }).observe(svg)
    motion.addEventListener('change', wake)
    document.addEventListener('visibilitychange', wake)
  }
  let sectionAngle
  function render(
    progress,
    assemble,
    playing,
    streetView = false,
    topView = false,
  ) {
    const detail =
      !streetView &&
      progress[1] === 1 &&
      progress.slice(2).every((value) => value === null)
    if (detail !== garageDetail) {
      garageDetail = detail
      svg.classList.toggle('garageDetail', detail)
      rotate(angle)
    }
    depth.style.display =
      streetView || (progress[0] === null && progress[1] === null) ? 'none' : ''
    for (const [i, tag] of depthTags.entries())
      tag.classList.toggle('plannedDepth', (progress[1] ?? 0) < (i + 1) / 2)
    if (exterior !== streetView || aerial !== topView) {
      if (streetView && !exterior) sectionAngle = angle
      aerial = topView
      svg.classList.toggle('aerial', aerial)
      exterior = streetView
      rotate(aerial ? 45 : exterior ? 32 : sectionAngle)
      svg.classList.toggle('exterior', exterior)
    }
    street.style.display = exterior ? '' : 'none'
    pit.style.display = progress[1] >= 0.5 ? 'none' : ''
    lower.style.display = progress[1] >= 1 ? 'none' : ''
    base.style.display = crane.style.display =
      !garageDetail && progress[0] !== null && (progress[2] ?? 0) < 0.72
        ? ''
        : 'none'
    wake()
    svg.classList.toggle('clad', progress[5] !== null)
    svg.classList.toggle('wired', (progress[4] ?? 0) > 0.65)
    for (const [i, g] of layers.entries()) {
      const present = !(exterior && i < 2) && (progress[i] !== null || i === 0)
      g.style.display = present ? '' : 'none'
      if (assemble && present && motion.matches)
        g.animate(
          [
            { opacity: 0, transform: 'translateY(-14px)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 380,
            delay: i * 65,
            easing: 'ease-out',
            fill: 'backwards',
          },
        )
    }
    for (const part of parts) {
      const on =
        (part.phase === 0 && part.at === 0) ||
        (progress[part.phase] !== null && progress[part.phase] >= part.at)
      if (on === part.on) continue
      part.on = on
      part.group.style.display = on ? '' : 'none'
      if (on && playing && motion.matches)
        part.group.animate(
          [
            { opacity: 0, transform: 'translateY(-5px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 180, easing: 'ease-out' },
        )
    }
  }
  svg.dataset.angle = '45'
  return { render, rotate, angle: () => angle }
}
