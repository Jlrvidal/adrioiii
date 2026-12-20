import { descriptions } from './phases.js'

// Axonometría ilustrativa. Cada grupo añade una fase, sin consultar hitos reales.
export function building(svg) {
  function node(parent, tag, attrs) {
    const n = document.createElementNS(svg.namespaceURI, tag)
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
    parent.append(n)
    return n
  }
  // Cámara ortográfica. Girar conserva la altura y reproyecta cada vértice 3D.
  let angle = 45,
    cos = Math.SQRT1_2,
    sin = Math.SQRT1_2,
    rotation = 0
  const project = []
  function point([x, y, z]) {
    x -= 5
    y -= 3
    return [
      295 + (x * cos - y * sin) * 36,
      225 + (x * sin + y * cos) * 11.8 - z * 37,
    ]
      .map((v) => Math.round(v * 10) / 10)
      .join(',')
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
    gold = '#ffdb87',
    shade = '#164744'
  let group = node(svg, 'g', { opacity: 0.23 })
  function line(points, stroke = mint, width = 1, fill = 'none') {
    const path = node(group, 'path', {
      stroke,
      'stroke-width': width,
      fill,
    })
    const draw = () =>
      path.setAttribute(
        'd',
        'M' + points.map(point).join('L') + (fill === 'none' ? '' : 'Z'),
      )
    project.push(draw)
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
  // La grúa es una referencia de escala durante la obra, no un hito.
  const crane = node(svg, 'g', { 'pointer-events': 'none' })
  group = crane
  rect(-2, 0, 0, 2, 6, '#396954', '#96bd92')
  block(-1.6, 3.55, 0, 1.2, 1.25, 0.12, '#9fb5a4', '#548478', '#3a7269')
  const steel = 'var(--crane)'
  const mast = (x, z) => [x, 4.2, z]
  for (const x of [-1.25, -0.82]) line([mast(x, 0), mast(x, 3.2)], steel, 1.8)
  for (let n = 0; n < 10; n++) {
    line(
      [
        mast(-1.25, n * 0.32),
        mast(-0.82, (n + 1) * 0.32),
        mast(-1.25, (n + 1) * 0.32),
      ],
      steel,
      0.9,
    )
  }
  for (const z of [3.2, 3.46]) line([mast(-2.6, z), mast(6.6, z)], steel, 1.5)
  for (let i = 0; i < 16; i++) {
    const x = -2.6 + i * 0.575
    line(
      [mast(x, 3.2), mast(x + 0.28, 3.46), mast(x + 0.575, 3.2)],
      steel,
      0.86,
    )
  }
  line([mast(-2.6, 3.46), mast(-1.1, 4.05), mast(5.8, 3.46)], steel, 1.2)
  block(-2.6, 4.03, 2.88, 0.9, 0.35, 0.3, steel, shade, shade, steel)
  block(-0.82, 4.05, 2.72, 0.6, 0.4, 0.45, '#fbebae', '#ceb482', shade, steel)
  line(
    [mast(5, 3.2), mast(5, 1.52), mast(5.12, 1.4), mast(5.23, 1.5)],
    steel,
    1.8,
  )
  block(4.91, 4.1, 1.53, 0.18, 0.2, 0.16, steel, steel, steel, steel)
  // Baliza y focos nocturnos de la excavación.
  group = node(crane, 'g', { class: 'workLights' })
  for (const [x, y, z] of [
    [-1.1, 4.2, 4.05],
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
  const slab = (z) =>
    block(0, 0, z - 0.12, 10, 6, 0.12, '#679689', '#b7d7bd', '#4d8279')
  const floor = (z) => {
    const n = z < 0 ? 2 : 4,
      k = z < 0 ? z + 2 : z
    for (const y of [0, 3, 6]) {
      part((k + y * 0.09 + (k ? 0.08 : 0)) / n)
      for (let x = 0; x <= 10; x += 2)
        line(
          [
            [x, y, z],
            [x, y, z + 1],
          ],
          z < 0 ? '#84b5a7' : mint,
          2.4,
        )
    }
    part((k + 1) / n)
    group.dataset.slab = z + 1
    slab(z + 1)
  }
  layer()
  floor(-2)
  floor(-1)
  layer()
  for (let z = 0; z < 4; z++) floor(z)
  layer()
  for (let z = 0; z < 4; z++) {
    for (let i = 0; i < 16; i++) {
      part((z * 16 + i) / 64)
      const p = (u, v) => (i < 10 ? [i + u, 6, z + v] : [10, 16 - i - u, z + v])
      const solid = i % 4 === 0 || i === 9
      line(
        [p(0.03, 0.02), p(0.97, 0.02), p(0.97, 0.86), p(0.03, 0.86)],
        '#94bfb3',
        0.9,
        solid
          ? i < 10
            ? '#acd0bc'
            : '#598b7e'
          : (i + z * 3) % 5 === 1 || (i + z) % 7 === 2
            ? 'var(--lit)'
            : i < 10
              ? 'var(--glass)'
              : 'var(--side-glass)',
      )
      if (!solid) {
        line([p(0.5, 0.02), p(0.5, 0.86)], '#84b5a7', 0.8)
        line([p(0, 0.66), p(1, 0.66)], '#84b5a7', 0.8)
        line([p(0.08, 0.38), p(0.32, 0.58)], '#75a9a0', 0.8)
      }
    }
  }
  layer()
  part(0.88)
  block(3, 1, 4, 2.4, 1.4, 0.48, '#eed89b', '#937e55', '#92764d', gold)
  for (let z = 0; z < 4; z++) {
    part(z * 0.21)
    for (const x of [2.4, 2.6])
      line(
        [
          [x, 6, z === 0 ? -1.9 : z],
          [x, 6, z + 1],
        ],
        gold,
        2.6,
      )
    part(z * 0.21 + 0.1)
    line(
      [
        [2.6, 6, z + 0.78],
        [4, 6, z + 0.78],
      ],
      gold,
      1.8,
    )
  }
  part(0.85)
  for (const x of [2.4, 2.6])
    line(
      [
        [x, 6, 4],
        [x, 1.7, 4.03],
        [3, 1.7, 4.03],
      ],
      gold,
      2,
    )
  layer()
  for (const x of [0, 5])
    for (let z = 1; z <= 3; z++) {
      part((z - 1) * 0.24 + (x ? 0.12 : 0))
      block(x, 6, z - 0.09, 4, 1, 0.09, '#659584', mint, '#81ad9e')
      line(
        [
          [x, 6, z + 0.32],
          [x, 7, z + 0.32],
          [x + 4, 7, z + 0.32],
          [x + 4, 6, z + 0.32],
        ],
        '#fff4cf',
        1.5,
      )
      for (let i = 0; i <= 12; i++)
        line(
          [
            [x + i / 3, 7, z],
            [x + i / 3, 7, z + 0.32],
          ],
          mint,
          0.85,
        )
    }
  for (let i = 0; i < 3; i++) {
    part(0.72 + i * 0.075)
    rect(5.5, 1 + i, 4.04, 3, 0.8, shade)
  }
  part(0.96)
  for (let x = 0; x <= 10; x += 2)
    for (const y of [0, 6])
      line([
        [x, y, 4],
        [x, y, 4.23],
      ])
  for (let y = 2; y < 6; y += 2)
    for (const x of [0, 10])
      line([
        [x, y, 4],
        [x, y, 4.23],
      ])
  line([
    [0, 0, 4.23],
    [10, 0, 4.23],
    [10, 6, 4.23],
    [0, 6, 4.23],
    [0, 0, 4.23],
  ])
  layer()
  // Jardineras sobre rasante, a ambos lados de la sección.
  part(0)
  rect(10, 0, 0, 3.2, 6, '#396954', '#a3cc9d')
  part(0.1)
  rect(-2.2, 6, 0, 2.2, 2, '#396954', '#a3cc9d')
  let tree = 0
  for (const [x, y, h] of [
    [-1.6, 6.5, 1.65],
    [-0.6, 7.5, 1.28],
    [11, 1, 1.9],
    [11.3, 2.6, 1.1],
    [12, 4, 1.55],
  ]) {
    part(0.17 + tree++ * 0.19)
    const crown = node(group, 'ellipse', {
      rx: h * 10,
      ry: h * 21,
      fill: '#427962',
      stroke: '#c2e69f',
    })
    const draw = () => {
      const [cx, cy] = point([x, y, h]).split(',')
      crown.setAttribute('cx', cx)
      crown.setAttribute('cy', cy)
    }
    draw()
    project.push(draw)
    line(
      [
        [x, y, 0],
        [x, y, h * 1.35],
      ],
      '#d6e8ac',
      1.4,
    )
    line(
      [
        [x - 0.23, y, h],
        [x, y, 0.78 * h],
        [x + 0.25, y, 1.17 * h],
      ],
      '#d6e8ac',
    )
  }
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  function render(progress, assemble, playing) {
    crane.style.display =
      progress[0] !== null && (progress[2] ?? 0) < 0.72 ? '' : 'none'
    svg.classList.toggle('wired', (progress[4] ?? 0) > 0.65)
    for (const [i, g] of layers.entries()) {
      const present = progress[i] !== null || i === 0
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
