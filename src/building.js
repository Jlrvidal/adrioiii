// Axonometría ilustrativa. Cada grupo añade una fase, sin consultar hitos reales.
export function building(svg) {
  function node(parent, tag, attrs) {
    const n = document.createElementNS(svg.namespaceURI, tag)
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
    parent.append(n)
    return n
  }
  const point = ([x, y, z]) =>
    [246 + (x - y) * 27, 194 + (x + y) * 8.5 - z * 38]
      .map((n) => Math.round(n * 10) / 10)
      .join(',')
  const mint = '#c9eddb',
    gold = '#ffdb87',
    shade = '#164744'
  let group = node(svg, 'g', { opacity: 0.23 })
  function line(points, stroke = mint, width = 1, fill = 'none') {
    node(group, 'path', {
      d: 'M' + points.map(point).join('L') + (fill === 'none' ? '' : 'Z'),
      stroke,
      'stroke-width': width,
      fill,
    })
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
  const layers = []
  function layer() {
    group = node(svg, 'g', { 'data-layer': layers.length })
    layers.push(group)
  }
  layer()
  // Vista en sección de la excavación. Los dos muros del fondo sitúan
  // la cimentación por debajo de la cota de calle.
  const foundation = group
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
  block(0, 0, -2.25, 10, 6, 0.11, '#194039', '#438072', '#2b655e')
  // Vigas de atado, zapatas y arranques de los pilares.
  for (const y of [0, 3, 6])
    block(0, y - 0.1, -2.14, 10, 0.2, 0.16, '#a5cdb6', '#518d82', '#377263')
  for (let x = 0; x <= 10; x += 2)
    block(x - 0.1, 0, -2.14, 0.2, 6, 0.16, '#a5cdb6', '#518d82', '#377263')
  group = node(foundation, 'g', {})
  const footings = group
  for (const y of [0, 3, 6])
    for (let x = 0; x <= 10; x += 2) {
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
    for (const y of [0, 3, 6])
      for (let x = 0; x <= 10; x += 2)
        line(
          [
            [x, y, z],
            [x, y, z + 1],
          ],
          z < 0 ? '#84b5a7' : mint,
          2.4,
        )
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
          : i < 10
            ? '#194745'
            : '#0b3436',
      )
      if (!solid) {
        line([p(0.5, 0.02), p(0.5, 0.86)], '#84b5a7', 0.8)
        line([p(0, 0.66), p(1, 0.66)], '#84b5a7', 0.8)
        line([p(0.08, 0.38), p(0.32, 0.58)], '#75a9a0', 0.8)
      }
    }
  }
  layer()
  block(3, 1, 4, 2.4, 1.4, 0.48, '#eed89b', '#937e55', '#92764d', gold)
  for (const x of [2.4, 2.6])
    line(
      [
        [x, 6, -1.9],
        [x, 6, 4.03],
        [x, 1.7, 4.03],
        [3, 1.7, 4.03],
      ],
      gold,
      2,
    )
  for (let z = 0; z < 4; z++)
    line(
      [
        [2.6, 6, z + 0.78],
        [4, 6, z + 0.78],
      ],
      gold,
      1.8,
    )
  layer()
  for (const x of [0, 5])
    for (let z = 1; z <= 3; z++) {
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
  for (let i = 0; i < 3; i++) rect(5.5, 1 + i, 4.04, 3, 0.8, shade)
  line([
    [0, 0, 4.23],
    [10, 0, 4.23],
    [10, 6, 4.23],
    [0, 6, 4.23],
    [0, 0, 4.23],
  ])
  layer()
  // Jardineras sobre rasante, a ambos lados de la sección.
  rect(10, 0, 0, 3.2, 6, '#396954', '#a3cc9d')
  rect(-2.2, 6, 0, 2.2, 2, '#396954', '#a3cc9d')
  for (const [x, y, h] of [
    [-1.6, 6.5, 1.65],
    [-0.6, 7.5, 1.28],
    [11, 1, 1.9],
    [11.3, 2.6, 1.1],
    [12, 4, 1.55],
  ]) {
    const c = point([x, y, h]).split(',')
    node(group, 'ellipse', {
      cx: c[0],
      cy: c[1],
      rx: h * 10,
      ry: h * 21,
      fill: '#427962',
      stroke: '#c2e69f',
    })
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
  return (phase, animate) => {
    svg.style.transform = phase < 2 ? 'translateY(-19%)' : ''
    const motion = matchMedia('(prefers-reduced-motion: no-preference)').matches
    if (animate && phase === 0 && motion)
      footings.animate(
        [
          { opacity: 0, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 480, delay: 260, fill: 'backwards', easing: 'ease-out' },
      )
    for (const [i, g] of layers.entries()) {
      const visible = i <= phase
      if (visible && (animate || g.style.display === 'none') && motion)
        g.animate(
          [
            { opacity: 0, transform: 'translateY(-18px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: 420,
            delay: animate ? i * 80 : 0,
            easing: 'ease-out',
            fill: 'backwards',
          },
        )
      g.style.display = visible ? '' : 'none'
    }
  }
}
