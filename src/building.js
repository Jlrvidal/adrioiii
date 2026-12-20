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
  let exterior = false,
    angle = 45,
    cos = Math.SQRT1_2,
    sin = Math.SQRT1_2,
    rotation = 0
  svg.classList.add('architecture')
  const project = []
  function point([x, y, z]) {
    x -= exterior ? 5.345 : 5
    y -= exterior ? 4.645 : 3
    return [
      295 + (x * cos - y * sin) * (exterior ? 38.5 : 36),
      (exterior ? 303 : 225) +
        (x * sin + y * cos) * (exterior ? 8.2 : 11.8) -
        z * (exterior ? 47 : 37),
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
  const street = node(svg, 'g', { class: 'street', 'pointer-events': 'none' })
  group = street
  rect(-1.6, -0.45, 0, 13.89, 7.81, 'var(--walk)', '#b9c9b9')
  rect(-1.6, 7.36, 0, 13.89, 2.38, 'var(--road)', '#91a79f')
  for (let i = 0; i < 6; i++)
    rect(8.16 + i * 0.39, 7.58, 0.01, 0.2, 1.9, '#e1e4d7', '#e1e4d7')
  for (let i = 0; i < 5; i++)
    rect(-1 + i * 1.86, 8.48, 0.01, 0.91, 0.05, '#bbc7ba', '#bbc7ba')
  line(
    [
      [-1.6, 6, 0],
      [-1.6, 2, 0],
      [0, 2, 0],
      [0, 6, 0],
      [8.6, 6, 0],
      [6.8, 7.36, 0],
      [-1.6, 7.36, 0],
    ],
    'none',
    0,
    '#13282b',
  ).setAttribute('opacity', 0.2)
  // La grúa es una referencia de escala durante la obra, no un hito.
  const crane = node(svg, 'g', { class: 'crane', 'pointer-events': 'none' })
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
  // Ritmo de paños terracota, huecos y terrazas de la vista de esquina de Aelca.
  const balconies = [
    [[], []],
    [
      [
        [0, 1.52],
        [4.75, 7.05],
      ],
      [
        [0, 1.75],
        [3.3, 4.7],
      ],
    ],
    [
      [
        [5.24, 6.92],
        [7.24, 9.64],
      ],
      [
        [1.8, 3.4],
        [4.45, 5.9],
      ],
    ],
    [
      [
        [0, 1.78],
        [8.46, 10],
      ],
      [
        [0, 1.55],
        [3.05, 4.75],
      ],
    ],
  ]
  layer()
  for (let z = 0; z < 4; z++) {
    for (const side of [false, true]) {
      const w = side ? 6 : 10,
        bays = balconies[z][Number(side)]
      const ivory = side ? 'var(--return)' : 'var(--stone)'
      const trim = side ? 'var(--edge)' : 'var(--band)'
      const clay = side ? 'var(--clayShade)' : 'var(--clay)'
      const glass = side ? 'var(--side-glass)' : 'var(--glass)'
      part((z + (side ? 0.46 : 0)) / 4)
      panel(side, 0, w, z, z + 0.85, ivory)
      panel(side, 0, w, z + 0.85, z + 1, trim)
      panel(side, 0, w, z + 0.81, z + 0.85, 'var(--shadow)')
      if (!z) panel(side, 0, w, 0, 0.27, trim)
      for (let i = 0; i < w; i++) {
        const a = i + 0.16
        if (
          (!z && !side && i >= 7) ||
          bays.some(([l, r]) => a + 0.55 > l && a < r)
        )
          continue
        if ((i + z) % 3 !== 1)
          panel(side, a - 0.13, a + 0.24, z + (z ? 0 : 0.27), z + 0.83, clay)
        const low = z + (z ? 0.035 : 0.28)
        panel(side, a + 0.24, a + 0.56, low, z + 0.83, '#303a3e')
        panel(
          side,
          a + 0.27,
          a + 0.53,
          low + 0.025,
          z + 0.78,
          (i + z * 2) % 4 === 1 ? 'var(--lit)' : glass,
        )
        line(
          [face(side, a + 0.24, z + 0.58), face(side, a + 0.56, z + 0.58)],
          '#32393c',
          0.95,
        )
      }
      if (!z && !side) {
        panel(false, 7.14, 9.86, 0, 0.83, '#263436')
        for (let i = 0; i < 27; i++) {
          const u = 7.19 + i * 0.1
          line([face(false, u, 0), face(false, u, 0.82)], '#ae9c8b', 0.85)
        }
      }
      for (const [a, b] of bays) {
        panel(side, a, b, z, z + 0.84, 'var(--recess)')
        panel(side, a + 0.16, b - 0.18, z, z + 0.74, glass)
        panel(side, a + 0.08, a + 0.3, z, z + 0.84, clay)
        const mid = (a + b) / 2
        panel(side, mid, mid + 0.045, z, z + 0.78, '#364143')
        if (z === 3) {
          line(
            [
              face(side, a, 3.82),
              face(side, b, 3.82),
              face(side, b, 4.18),
              face(side, a, 4.18),
            ],
            trim,
            0.6,
            trim,
          )
        }
      }
    }
  }
  part(0.97)
  rect(0, 0, 4.01, 10, 6, 'var(--roof)', 'var(--edge)')
  // Núcleo técnico en cubierta. Las canalizaciones quedan tras el revestimiento.
  layer()
  part(0.88)
  block(
    2.1,
    1.35,
    4,
    2.1,
    1.62,
    0.48,
    'var(--band)',
    'var(--stone)',
    'var(--return)',
    'var(--edge)',
  )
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
      for (const [a, b] of balconies[z][Number(side)]) {
        const depth = z === 3 ? 0.19 : 0.48
        const reach = z === 3 ? 0.16 : 0.31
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
        panel(side, a, b, z, z + 0.39, 'var(--balustrade)', depth).setAttribute(
          'fill-opacity',
          0.83,
        )
        line([at(a, 0.39), at(b, 0.39)], '#e4f2e7', 1)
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
  // Cubierta plana con peto continuo, solárium y piscina. Ubicación ilustrativa.
  part(0.68)
  for (const side of [false, true]) {
    const w = side ? 6 : 10
    panel(side, 0, w, 3.91, 4.2, side ? 'var(--edge)' : 'var(--band)')
  }
  for (const [a, b] of [
    [
      [0, 6],
      [0, 0],
    ],
    [
      [0, 0],
      [10, 0],
    ],
  ]) {
    line(
      [
        [...a, 4],
        [...b, 4],
        [...b, 4.2],
        [...a, 4.2],
      ],
      'var(--edge)',
      0.8,
      'var(--edge)',
    )
    line(
      [
        [...a, 4.2],
        [...b, 4.2],
      ],
      'var(--band)',
      2.3,
    )
  }
  part(0.79)
  group.setAttribute('class', 'pool')
  rect(5.2, 1.1, 4.04, 3.94, 2.52, 'var(--band)', 'var(--edge)')
  rect(5.36, 1.27, 4.06, 3.62, 2.18, 'var(--water)', '#519eac')
  for (let i = 0; i < 3; i++) {
    const y = 1.62 + i * 0.57
    line(
      [
        [5.66 + i * 0.7, y, 4.075],
        [6.62 + i * 0.7, y, 4.075],
      ],
      '#c5fcf1',
      1.3,
    )
  }
  part(0.91)
  for (const x of [5.65, 6.56, 7.47, 8.38]) {
    rect(x, 4.05, 4.06, 0.45, 1.1, '#fff2d6', '#a08f80')
    rect(x, 4.05, 4.08, 0.45, 0.26, '#d99b73', '#d99b73')
  }
  layer()
  // Cerramiento de los sótanos al concluir la obra en la vista de sección.
  part(0)
  group.setAttribute('class', 'basement')
  for (const side of [false, true]) {
    const w = side ? 6 : 10
    panel(side, 0, w, -2.25, 0, side ? '#234b47' : '#326157', 0.03)
    for (const z of [-2.18, -1.05, -0.08])
      panel(side, 0, w, z, z + 0.07, '#81a59a', 0.03)
    for (let i = 0; i < w; i += 2)
      line([face(side, i, -2.18, 0.03), face(side, i, 0, 0.03)], '#638a80', 0.8)
  }
  // El zócalo de acera marca la separación con los dos sótanos en sección.
  part(0)
  rect(0, 6, 0, 11.55, 1.36, 'var(--walk)', '#b9c9b9')
  rect(10, 0, 0, 1.55, 6, 'var(--walk)', '#b9c9b9')
  for (let i = 0; i < 11; i++)
    line(
      [
        [i, 6, 0],
        [i, 7.36, 0],
      ],
      '#819792',
      0.7,
    )
  part(0.1)
  rect(11.55, 0, 0, 0.74, 7.36, '#396954', '#87ac87')
  rect(-1.6, 6, 0, 1.6, 1.36, '#396954', '#87ac87')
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
  let sectionAngle
  function render(progress, assemble, playing, streetView = false) {
    if (exterior !== streetView) {
      if (streetView) sectionAngle = angle
      exterior = streetView
      rotate(exterior ? 32 : sectionAngle)
      svg.classList.toggle('exterior', exterior)
    }
    street.style.display = exterior ? '' : 'none'
    crane.style.display =
      progress[0] !== null && (progress[2] ?? 0) < 0.72 ? '' : 'none'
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
