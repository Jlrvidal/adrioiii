import {
  garageDoor,
  plaza,
  planters,
  outline,
  elevations,
  sitePoint,
  withinFloor,
} from './site.js?v=4.6.1'

// Sistema común al plano y a la vista orbital, en unidades relativas al frente.
const local = ([a, b]) => [(a - 557) / 75.8, (636 - b) / 75.8]
const onSite = (x, y) => local(sitePoint(x, y))
export const perimeter = outline.map(local)
const curb = -6.49
export const plazaRing = plaza.map(([x, y]) => {
  const [u, v] = onSite(x, y)
  return [u, Math.max(v, curb)]
})
export const streetRing = [
  [-4.5, -7.3],
  [plazaRing[1][0], -7.3],
  [plazaRing[1][0], curb],
  [-4.5, curb],
]
const cross2 = (a, b, c) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
// Triangulación de la planta cóncava. Mantiene el patio y el paso lateral abiertos.
export function triangles(ring) {
  const vertices = ring.slice(),
    result = []
  while (vertices.length > 3) {
    const i = vertices.findIndex((b, i) => {
      const a = vertices.at(i - 1),
        c = vertices[(i + 1) % vertices.length]
      return (
        cross2(a, b, c) > 0 &&
        !vertices.some(
          (p) =>
            p !== a &&
            p !== b &&
            p !== c &&
            cross2(a, b, p) >= 0 &&
            cross2(b, c, p) >= 0 &&
            cross2(c, a, p) >= 0,
        )
      )
    })
    if (i < 0) throw Error('Perímetro inválido')
    result.push([
      vertices.at(i - 1),
      vertices[i],
      vertices[(i + 1) % vertices.length],
    ])
    vertices.splice(i, 1)
  }
  return [...result, vertices]
}
export const steps = [
  'Cimentación',
  'Sótano −2',
  'Sótano −1',
  'Planta baja',
  'Primera planta',
  'Segunda planta',
  'Ático',
  'Edificio terminado',
]
const stone = 0xe7dcd0,
  ivory = 0xfff6e8,
  clay = 0xc87e65,
  metal = 0x433e3c,
  concrete = 0xb9b8ae
// Tipos del sombreador. Los paneles de vidrio se dibujan en una segunda pasada.
const render = 0,
  brick = 1,
  pane = 2,
  rail = 3,
  paving = 4,
  leaf = 5,
  water = 6,
  light = 7,
  steel = 8,
  road = 9
// En los alzados sin plano de fachada adaptamos los mismos módulos de la
// calle y la plaza al largo útil de cada ala. Los retornos estrechos son
// jambas o paños de escalera y no admiten una terraza completa.
export function elevationFor(i, z) {
  const a = perimeter[i],
    b = perimeter[(i + 1) % perimeter.length]
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (i < 2) return { span: i === 0 ? 10 : 6, ...elevations[i][z] }
  if (i === 2) return { span: 6, ...elevations[1][z] }
  if (length < 1.6)
    return {
      span: length,
      bays: [],
      windows: length > 0.72 ? [[length * 0.3, length * 0.64]] : [],
      clay: length > 0.72 ? [[length * 0.64, length * 0.94]] : [[0, length]],
    }
  // Fragmentos del ritmo del alzado de plaza, siempre con el mismo eje
  // entre plantas y con los huecos de los extremos libres de la esquina.
  const source = elevations[1][z]
  const [l, r] =
    length > 5
      ? [0.8, 3.55]
      : length > 4
        ? [2.67, 4.52]
        : length > 2.9
          ? [1.36, 2.96]
          : [3.53, 4.51]
  const margin = 0.13
  const trim = (parts) =>
    parts
      .map(([x, y]) => [Math.max(x, l), Math.min(y, r)])
      .filter(([x, y]) => y - x > 0.075)
      .map((pair) =>
        pair.map((u) => margin + ((u - l) * (length - 2 * margin)) / (r - l)),
      )
  return {
    span: length,
    windows: trim(source.windows),
    clay: trim(source.clay),
    bays: trim(source.bays),
  }
}

export function architectureMesh() {
  const opaque = [],
    transparent = []
  let start = 0,
    end = 7
  function tri(a, b, c, color, kind = render) {
    const u = b.map((n, i) => n - a[i]),
      v = c.map((n, i) => n - a[i])
    const normal = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ]
    const length = Math.hypot(...normal)
    if (length < 1e-8) return
    const target = kind === rail ? transparent : opaque
    const data = [
      ...normal.map((x) => x / length),
      (color >> 16) / 255,
      ((color >> 8) & 255) / 255,
      (color & 255) / 255,
      kind,
      start,
      end,
    ]
    for (const p of [a, b, c]) target.push(...p, ...data)
  }
  function quad(a, b, c, d, color, kind) {
    tri(a, b, c, color, kind)
    tri(a, c, d, color, kind)
  }
  function prism(
    points,
    z,
    h,
    color,
    kind,
    top = color,
    faces = triangles(points),
  ) {
    for (const [a, b, c] of faces) {
      tri([...a, z + h], [...b, z + h], [...c, z + h], top, kind)
      tri([...c, z], [...b, z], [...a, z], color, kind)
    }
    for (const [i, a] of points.entries()) {
      const b = points[(i + 1) % points.length]
      quad([...a, z], [...b, z], [...b, z + h], [...a, z + h], color, kind)
    }
  }
  const box = (x, y, z, w, d, h, color, kind) =>
    prism(
      [
        [x, y],
        [x + w, y],
        [x + w, y + d],
        [x, y + d],
      ],
      z,
      h,
      color,
      kind,
    )
  function edge(a, b, span) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      len = Math.hypot(dx, dy)
    const xy = (u, r) => [
      a[0] + (u * dx) / span + (r * dy) / len,
      a[1] + (u * dy) / span - (r * dx) / len,
    ]
    return (l, r, z, h, out, depth, tint, kind) => {
      if (r - l < 0.001) return
      prism(
        [xy(l, out), xy(r, out), xy(r, out - depth), xy(l, out - depth)],
        z,
        h,
        tint,
        kind,
      )
    }
  }
  function strip(ring, z, h, w, color, kind) {
    ring.forEach((a, i) =>
      edge(a, ring[(i + 1) % ring.length], 1)(0, 1, z, h, 0, w, color, kind),
    )
  }
  const lot = perimeter.slice(0, 4)
  const floorTriangles = triangles(perimeter)
  // Cimentación y dos sótanos. La posición de los pilares solo ilustra la sección.
  prism(lot, -2.16, 0.16, 0x939fa1, paving)
  strip(lot, -2, 2, 0.1, 0x818e91)
  end = 0
  for (let i = 1; i < 10; i += 2) {
    for (let j = 1; j < 6; j += 2) {
      const [x, y] = onSite(i, j)
      box(x - 0.31, y - 0.31, -2, 0.62, 0.62, 0.19, concrete)
      for (const dx of [-0.09, 0.09])
        for (const dy of [-0.09, 0.09])
          box(x + dx, y + dy, -1.81, 0.025, 0.025, 0.52, 0xa76032)
    }
  }
  end = 7
  for (let z = -2; z < 0; z++) {
    start = z + 3
    const stripe = z === -2 ? 0x48ade4 : 0xf2ab35
    end = 6
    for (let x = 1; x < 10; x += 2)
      for (let y = 1; y < 6; y += 1.3) {
        const [a, b] = onSite(x, y)
        box(a - 0.09, b - 0.09, z, 0.18, 0.18, 0.94, concrete)
        box(a - 0.095, b - 0.095, z + 0.25, 0.19, 0.19, 0.17, stripe)
      }
    end = 7
    for (const y of [-3.88, -1.2, 1.3]) {
      box(-4, y, z, 8, 0.12, 0.92, 0x54636b)
      box(-4, y - 0.01, z + 0.28, 8, 0.02, 0.16, stripe)
      for (let i = -3; i <= 3; i += 2)
        box(i - 0.37, y - 0.025, z + 0.76, 0.74, 0.03, 0.035, 0xffedc4, light)
    }
    prism(lot, z + 0.91, 0.09, concrete, paving)
  }
  // Estructura, con el perímetro real de cada forjado y los tres núcleos.
  for (let z = 0; z < 4; z++) {
    start = z + 3
    end = 6
    for (let x = 0.17; x < 10; x += 1.6)
      for (let y = 0.12; y < 6; y += 1.15) {
        if (!withinFloor(x, y)) continue
        const [a, b] = onSite(x, y)
        box(a - 0.055, b - 0.055, z, 0.11, 0.11, 0.92, concrete)
      }
    end = 7
    for (const point of [
      [568, 880],
      [799, 588],
      [466, 489],
    ]) {
      const [x, y] = local(point)
      box(x - 0.37, y - 0.31, z, 0.74, 0.62, 0.94, 0xaaa49c)
    }
    prism(perimeter, z + 0.91, 0.09, ivory, render, 0xd4cabb, floorTriangles)
  }
  // Alzados de calle, plaza y retornos. Los huecos se abren entre paños reales
  // para que jambas, vuelos y dinteles proyecten su propia sombra.
  start = 7
  let seed = 3517
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function foliage(x, y, z, r, h) {
    const center = [x, y, z]
    const at = (i, j) => {
      const a = (2 * Math.PI * i) / 8 + j * 0.42,
        b = (j * Math.PI) / 5 - Math.PI / 2
      const radius = r * (0.84 + 0.28 * rand()) * Math.cos(b)
      return [
        center[0] + Math.cos(a) * radius,
        center[1] + Math.sin(a) * radius,
        z + h * Math.sin(b),
      ]
    }
    let previous
    for (let j = 0; j <= 5; j++) {
      const row = Array.from({ length: 8 }, (_, i) => at(i, j))
      if (previous)
        for (let i = 0; i < 8; i++) {
          const next = (i + 1) % 8
          quad(
            previous[i],
            previous[next],
            row[next],
            row[i],
            [0x416448, 0x63814d, 0x869854, 0x527348][Math.floor(rand() * 4)],
            leaf,
          )
        }
      previous = row
    }
  }
  for (const [i, a] of perimeter.entries()) {
    const b = perimeter[(i + 1) % perimeter.length]
    for (let z = 0; z < 4; z++) {
      const top = z === 3 ? 0.79 : 0.825,
        low = z ? 0 : 0.305
      const { span, windows, clay: tiles, bays } = elevationFor(i, z)
      const face = edge(a, b, span)
      const gaps = [...windows, ...bays]
      if (!i && !z) gaps.push(garageDoor)
      let last = 0
      for (const [l, r] of gaps.sort((a, b) => a[0] - b[0])) {
        face(last, l, z + low, top - low, 0, 0.14, stone)
        last = r
      }
      face(last, span, z + low, top - low, 0, 0.14, stone)
      if (!z) {
        face(0, i ? span : garageDoor[0], 0, low, 0.012, 0.16, 0xd4cbc0)
        if (!i) face(garageDoor[1], span, 0, low, 0.012, 0.16, 0xd4cbc0)
      }
      face(0, span, z + top, 1 - top, 0.021, 0.17, ivory)
      face(0, span, z + top, 0.014, 0.026, 0.18, 0x82766c)
      for (const [l, r] of tiles)
        face(l, r, z + low, top - low, 0.006, 0.035, clay, brick)
      for (const [l, r] of windows) {
        face(l, r, z + low, top - low, -0.052, 0.065, metal)
        face(
          l + 0.019,
          r - 0.019,
          z + low + 0.021,
          top - low - 0.054,
          -0.043,
          0.018,
          rand() < 0.16 ? 0x998975 : 0x536471,
          pane,
        )
        face(l, r, z + 0.51, 0.021, -0.021, 0.04, metal)
        face(l, r, z + low, 0.024, 0.009, 0.12, 0xc0b29f)
        if (r - l > 0.49)
          face(
            (l + r) / 2 - 0.013,
            (l + r) / 2 + 0.013,
            z + low,
            top - low,
            -0.013,
            0.06,
            metal,
          )
      }
      if (!z && !i) {
        const [l, r] = garageDoor,
          mid = (l + r) / 2
        face(l, r, 0, top, -0.1, 0.08, 0x151f25)
        for (let k = 0; k < 42; k++) {
          const u = l + 0.02 + (k * (r - l - 0.02)) / 42
          face(u, u + 0.014, 0.025, top - 0.058, -0.064, 0.042, 0x998e84)
        }
        for (const u of [l, mid - 0.018, r - 0.036])
          face(u, u + 0.036, 0, top, -0.045, 0.07, 0x343737)
        for (const h of [0, 0.38, top - 0.036])
          face(l, r, h, 0.036, -0.048, 0.04, metal)
        face(l, r, 0, 0.012, 0.62, 0.75, 0x9f9e96, paving)
        for (let k = 0; k < 53; k++)
          face(
            4.02 + k * 0.078,
            4.031 + k * 0.078,
            0,
            0.304,
            0.03,
            0.04,
            0xa99e94,
          )
      }
      for (const [l, r] of bays) {
        const open = z === 3 && (l === 0 || r >= span - 0.03),
          out = open ? 0.035 : 0.34
        const mid = l + (r - l) * 0.29
        face(l, r, z, top, -0.37, 0.1, clay, brick)
        face(mid, r - 0.025, z, top - 0.08, -0.348, 0.04, 0x456272, pane)
        face(mid, mid + 0.035, z, top, -0.325, 0.04, metal)
        for (const u of [l, r - 0.025])
          face(u, u + 0.025, z, top, 0, 0.39, open ? metal : stone)
        face(l, r, z - 0.068, 0.075, out, 0.74, 0x625e58)
        face(l, r, z + 0.009, 0.365, out, 0.013, 0x9abfc2, rail)
        for (const u of [l, r - 0.013])
          face(u, u + 0.013, z + 0.009, 0.365, out, out + 0.01, 0x9abfc2, rail)
        for (const u of [l, (r + l) / 2, r - 0.01])
          face(u, u + 0.01, z, 0.38, out, 0.018, 0xa4aaa4)
        face(l, r, z + 0.367, 0.012, out, 0.02, 0xc8d3ce)
        const width = ((r - l) * Math.hypot(b[0] - a[0], b[1] - a[1])) / span
        if (width > 1.25) {
          const mullion = (mid + r) / 2
          face(
            mullion - 0.012,
            mullion + 0.012,
            z,
            top - 0.08,
            -0.32,
            0.04,
            metal,
          )
          face(
            l + 0.035,
            r - 0.035,
            z + top - 0.065,
            0.045,
            -0.07,
            0.15,
            0x64594e,
          )
          face(
            l + 0.06,
            r - 0.06,
            z + top - 0.065,
            0.012,
            -0.066,
            0.015,
            0xffdb9c,
            light,
          )
        }
        if (width > 0.76 && (i < 2 || (z + i + Math.round(l)) % 3 !== 0)) {
          const t = (l + 0.19) / span,
            x = a[0] + (b[0] - a[0]) * t,
            y = a[1] + (b[1] - a[1]) * t
          box(x - 0.09, y - 0.09, z + 0.01, 0.18, 0.18, 0.19, 0xc09570)
          foliage(x, y, z + 0.34, 0.142, 0.27)
        }
      }
    }
  }
  strip(perimeter, 4, 0.167, 0.085, ivory)
  for (const point of [
    [568, 880],
    [799, 588],
    [466, 489],
  ]) {
    const [x, y] = local(point)
    box(x - 0.47, y - 0.31, 4, 0.94, 0.62, 0.34, stone)
    box(x - 0.5, y - 0.34, 4.34, 1, 0.68, 0.045, ivory)
  }
  const terrace = (x, y, w, d, h, tint, kind) =>
    prism(
      [onSite(x, y + d), onSite(x + w, y + d), onSite(x + w, y), onSite(x, y)],
      4,
      h,
      tint,
      kind,
    )
  terrace(5.18, 0.19, 3.54, 0.87, 0.054, ivory)
  terrace(5.29, 0.26, 3.32, 0.73, 0.065, 0x3fbfce, water)
  for (let i = 0; i < 4; i++) {
    terrace(5.4 + 0.55 * i, 1.14, 0.32, 0.45, 0.07, 0xffedca)
    terrace(5.4 + 0.55 * i, 1.14, 0.32, 0.11, 0.09, clay)
  }
  const environment = opaque.length / 12
  // Un único frente rodado y una plaza continua al costado derecho.
  prism(streetRing, -0.153, 0.11, 0x55595b, road)
  prism(plazaRing, -0.15, 0.149, 0xe1d6c3, paving)
  for (const [i, a] of lot.entries()) {
    if (i === 1) continue
    edge(a, lot[(i + 1) % 4], 1)(
      -0.038,
      1.041,
      -0.145,
      0.142,
      0.62,
      0.64,
      0xd4cbb9,
      paving,
    )
  }
  for (let j = 0; j < 7; j++)
    box(-3.87 + j * 1.27, -6.92, -0.043, 0.62, 0.028, 0.005, 0xf3eddb)
  for (let j = 0; j < 6; j++)
    box(6.23 + j * 0.22, -7.28, -0.043, 0.118, 0.753, 0.005, ivory)
  for (const [u, v] of planters) {
    const [x, y] = onSite(u, v)
    box(x - 0.34, y - 0.34, 0, 0.68, 0.68, 0.135, 0xc0ad92)
    box(x - 0.29, y - 0.29, 0.135, 0.58, 0.58, 0.012, 0x82755b)
    for (const dy of [-0.32, 0.27])
      box(x - 0.46, y + dy, 0, 0.085, 0.075, 0.16, metal)
    for (let i = 0; i < 4; i++)
      box(x - 0.58 + i * 0.06, y - 0.42, 0.16, 0.052, 0.84, 0.042, 0x956447)
  }
  for (const [x, y, size] of [
    ...planters.map(([u, v], i) => [...onSite(u, v), 1.04 + 0.095 * (i % 3)]),
    [-0.32, -1.36, 0.77],
    [0.7, 1.1, 0.85],
    [-4.7, 2.1, 1.12],
  ]) {
    if (x < 5) box(x - 0.18, y - 0.18, 0.001, 0.36, 0.36, 0.035, 0x80776a)
    box(x - 0.037, y - 0.037, 0, 0.074, 0.074, size, 0x664a33)
    for (let j = 0; j < 5; j++)
      foliage(
        x + 0.22 * Math.cos(j * 2.7),
        y + 0.21 * Math.sin(j * 2.7),
        size * (0.98 + rand() * 0.45),
        0.34 * size,
        0.44 * size,
      )
  }
  const crane = opaque.length / 12
  // La grúa provisional se sitúa en el centro del patio durante la estructura.
  start = 0
  end = 6
  const blue = 0x167ace
  for (const x of [-0.135, 0.1])
    for (const y of [-0.135, 0.1]) box(x, y, -2, 0.035, 0.035, 7.18, blue)
  for (let i = 0; i <= 24; i++)
    box(-0.142, -0.142, -1.95 + i * 0.295, 0.284, 0.284, 0.026, blue)
  const brace = (x0, z0, x1, z1, w, kind = steel) => {
    for (const y of [-0.089, 0.089])
      quad(
        [x0, y, z0],
        [x1, y, z1],
        [x1 + w, y, z1],
        [x0 + w, y, z0],
        blue,
        kind,
      )
  }
  for (let i = 0; i < 24; i++)
    brace(
      i % 2 ? -0.12 : 0.105,
      -1.95 + i * 0.295,
      i % 2 ? 0.105 : -0.12,
      -1.95 + (i + 1) * 0.295,
      0.025,
      render,
    )
  brace(-1.89, 5.4, 0, 6.03, 0.044)
  brace(0, 6.03, 4.91, 5.4, 0.085)
  brace(-0.205, 5.4, 0, 6.03, 0.034)
  brace(0.205, 5.4, 0, 6.03, 0.034)
  for (let i = 0; i < 25; i++)
    brace(
      -1.92 + i * 0.3,
      i % 2 ? 5.39 : 5.15,
      -1.62 + i * 0.3,
      i % 2 ? 5.15 : 5.39,
      0.03,
    )
  box(-1.92, -0.118, 5.13, 7.68, 0.236, 0.06, blue, steel)
  box(-1.92, -0.04, 5.38, 7.68, 0.08, 0.04, blue, steel)
  for (let i = 0; i < 26; i++)
    box(-1.92 + i * 0.3, -0.033, 5.18, 0.03, 0.066, 0.22, blue, steel)
  box(-1.92, -0.2, 4.84, 0.85, 0.4, 0.29, 0x617485, steel)
  box(0.16, -0.19, 4.74, 0.35, 0.38, 0.38, 0x5ca7dc, steel)
  box(4.46, -0.01, 4.39, 0.024, 0.026, 0.75, 0xabb9bd, steel)
  box(4.4, -0.062, 4.3, 0.14, 0.124, 0.12, 0xffb837, steel)
  const sectionStart = opaque.length / 12
  end = 7
  // El plano de corte atraviesa el ala frontal. Las tapas se dibujan solo
  // en sección, incluso mientras se construyen los distintos forjados.
  const atCut = -4.628
  const crossing = (a, b) =>
    a[0] + ((b[0] - a[0]) * (atCut - a[1])) / (b[1] - a[1])
  const left = crossing(perimeter[0], perimeter[17]),
    right = crossing(perimeter[1], perimeter[2])
  const cap = 11
  start = 0
  box(left, atCut, -2.16, right - left, 0.04, 0.16, 0x26373e, cap)
  for (const x of [left, right - 0.1])
    box(x, atCut, -2, 0.1, 0.04, 2, 0x32484e, cap)
  for (let z = -2; z < 4; z++) {
    start = z + 3
    box(left, atCut, z + 0.91, right - left, 0.04, 0.09, 0x28373a, cap)
    box(
      left,
      atCut,
      z + 0.981,
      right - left,
      0.05,
      0.019,
      z < 0 ? 0x9caab0 : 0xe1b688,
      cap,
    )
  }
  start = 7
  sectionInterior(box, quad, atCut, left, right)
  return {
    environment,
    crane,
    sectionStart,
    vertices: new Float32Array(opaque.concat(transparent)),
    opaque: opaque.length / 12,
    count: (opaque.length + transparent.length) / 12,
  }
}

// Escena de escala, sin reproducir distribuciones ni datos de los residentes.
// Las coordenadas de profundidad se miden desde el plano de sección hacia el patio.
function sectionInterior(box, quad, cut, left, right) {
  const oak = 10,
    cap = 11,
    wood = 0xb48257,
    charcoal = 0x304044,
    plaster = 0xede2ce
  const block = (x, d, z, w, b, h, c, k) => box(x, cut + d, z, w, b, h, c, k)
  function beam(x, d, z, u, v, t, width, color) {
    const p = [x, cut + d, z],
      q = [u, cut + v, t]
    quad(p, q, [u, cut + v, t + width], [x, cut + d, z + width], color)
  }
  const ends = [left, -2.36, -0.35, 0.86, 2.38, 4.23, right]
  const fabrics = [0x476d6d, 0xc37850, 0x829482, 0x577489]
  for (let z = 0; z < 4; z++) {
    const wall = (x, w) => {
      block(x, 0, z, w, 1.02, 0.91, plaster)
      block(x, 0, z, w, 0.012, 0.91, charcoal, cap)
    }
    for (const [j, x] of ends.entries()) {
      const w = j === 0 || j === ends.length - 1 ? 0.115 : 0.055
      wall(j === ends.length - 1 ? x - w : x, w)
    }
    for (const [j, x0] of ends.slice(0, -1).entries()) {
      const x = x0 + (j === 0 ? 0.115 : 0.055),
        r = ends[j + 1] - (j === 5 ? 0.115 : 0),
        w = r - x,
        mid = (x + r) / 2
      if (j === 5 && z === 0) {
        // El extremo derecho de la planta baja queda reservado al acceso rodado.
        block(x, 0.92, z, w, 0.08, 0.91, 0x465059)
        block(x, 0.895, z + 0.27, w, 0.04, 0.09, 0xd59849)
        block(x + 0.15, 0.86, z + 0.77, w - 0.3, 0.06, 0.021, 0xffefcf, light)
        for (const offset of [0.16, w - 0.19])
          block(x + offset, 0.01, z + 0.005, 0.03, 0.87, 0.012, ivory)
        continue
      }
      if (j === 2) {
        block(x, 0.81, z, w, 0.09, 0.91, 0x9aaca9)
        block(x + 0.04, 0.78, z + 0.09, w - 0.08, 0.05, 0.69, 0x435963, pane)
        for (let i = 0; i < 5; i++)
          block(x + (i * w) / 5, 0.76, z + 0.09, 0.018, 0.03, 0.72, metal)
        for (let i = 0; i < 9; i++) {
          const l = x + (i * w) / 9
          for (const [d, h] of [
            [0.11, i * 0.0555],
            [0.45, 1 - (i + 1) * 0.0555],
          ]) {
            block(l, d, z + h, w / 9 + 0.008, 0.32, 0.053, 0xd6c9b3)
            block(l, d, z + h + 0.044, w / 9 + 0.008, 0.32, 0.012, wood, oak)
          }
          if (i % 2 === 0)
            block(l, 0.1, z + i * 0.0555, 0.014, 0.016, 0.32, metal)
        }
        beam(x, 0.09, z + 0.31, r, 0.09, z + 0.81, 0.018, charcoal)
        beam(x, 0.1, z, r, 0.1, z + 0.5, 0.043, charcoal)
        continue
      }
      const fabric = fabrics[(z + j) % 4]
      // La terraza retranqueada del patio reduce el fondo del módulo central.
      const back = j === 3 ? 0.36 : 0
      const againstWall = (u, d, h, w, b, t, color, kind) =>
        block(u, d - back, h, w, b, t, color, kind)
      againstWall(x, 0.92, z, w, 0.06, 0.91, plaster)
      againstWall(x, 0.89, z + 0.02, w, 0.035, 0.038, 0xc2aa8d)
      block(x, 0.014, z + 0.001, w, 0.92, 0.019, 0xc9a781, oak)
      block(x, 0.19, z + 0.871, w, 0.73, 0.039, 0xf5ebda)
      againstWall(
        x + 0.05,
        0.78,
        z + 0.858,
        w - 0.1,
        0.03,
        0.013,
        0xffd18a,
        light,
      )
      const door = j < 2 ? r - 0.38 : x + 0.045
      againstWall(door, 0.86, z + 0.02, 0.31, 0.06, 0.7, 0x644d39)
      againstWall(door + 0.015, 0.84, z + 0.02, 0.28, 0.04, 0.677, wood, oak)
      againstWall(door + 0.204, 0.813, z + 0.352, 0.066, 0.028, 0.019, 0xffda95)
      const center = mid + (j < 2 ? -0.15 : 0.15)
      const living = j === 1 || j === 4 || (j === 5 && z === 3)
      if (living) {
        // Sofá, cojines, mesa baja, alfombra y lámina enmarcada.
        block(center - 0.53, 0.06, z + 0.021, 1.06, 0.62, 0.009, 0xe5d1ad)
        block(center - 0.45, 0.47, z + 0.06, 0.9, 0.34, 0.092, fabric)
        block(center - 0.45, 0.76, z + 0.14, 0.9, 0.07, 0.155, fabric)
        for (const side of [-1, 1]) {
          block(
            center + side * 0.414 - 0.036,
            0.46,
            z + 0.071,
            0.072,
            0.33,
            0.15,
            fabric,
          )
          block(
            center + side * 0.29 - 0.081,
            0.67,
            z + 0.155,
            0.162,
            0.09,
            0.131,
            side === 1 ? ivory : 0xcf9259,
          )
          block(
            center + side * 0.143,
            0.18,
            z + 0.031,
            0.026,
            0.153,
            0.098,
            charcoal,
          )
        }
        block(center - 0.212, 0.14, z + 0.127, 0.424, 0.23, 0.023, wood, oak)
        block(center - 0.24, 0.865, z + 0.407, 0.48, 0.035, 0.305, 0x604e40)
        block(center - 0.224, 0.858, z + 0.424, 0.448, 0.01, 0.271, ivory)
        block(center - 0.18, 0.845, z + 0.455, 0.21, 0.014, 0.203, fabric)
        block(center + 0.03, 0.845, z + 0.455, 0.145, 0.014, 0.113, 0xc7835b)
        const lamp = center + (j === 1 ? -0.58 : 0.58)
        if ((z + j) % 2) {
          const shelf = center + (j === 1 ? 0.49 : -0.58)
          for (let t = 0; t < 3; t++) {
            block(
              shelf,
              0.71,
              z + 0.34 + t * 0.135,
              0.185,
              0.16,
              0.017,
              wood,
              oak,
            )
            for (let n = 0; n < 3; n++)
              block(
                shelf + 0.02 + 0.04 * n,
                0.74,
                z + 0.357 + t * 0.135,
                0.031,
                0.087,
                0.07 + 0.016 * n,
                fabrics[(n + t + z) % 4],
              )
          }
        }
        block(lamp, 0.59, z + 0.021, 0.018, 0.018, 0.5, metal)
        block(lamp - 0.07, 0.53, z + 0.48, 0.15, 0.13, 0.115, 0xffdf9a, light)
      } else if (j === 3) {
        // Cocina con encimera y frente de madera.
        const u = x + 0.405
        againstWall(u, 0.62, z + 0.02, r - u - 0.03, 0.27, 0.3, wood, oak)
        againstWall(u - 0.01, 0.6, z + 0.32, r - u - 0.01, 0.31, 0.027, ivory)
        againstWall(
          u,
          0.68,
          z + 0.563,
          r - u - 0.03,
          0.23,
          0.235,
          [0x718978, 0x966343, 0x4c676d, 0xc0ad8e][z],
        )
        againstWall(
          u,
          0.69,
          z + 0.55,
          r - u - 0.03,
          0.015,
          0.013,
          0xffdf98,
          light,
        )
        for (let i = 1; i < 4; i++)
          againstWall(
            u + (i * (r - u)) / 4,
            0.61,
            z + 0.04,
            0.009,
            0.021,
            0.263,
            0x73563c,
          )
        againstWall(u + 0.24, 0.59, z + 0.09, 0.24, 0.055, 0.18, charcoal)
        againstWall(u + 0.26, 0.565, z + 0.212, 0.2, 0.04, 0.014, 0xdad7cc)
      } else {
        block(center - 0.369, 0.71, z + 0.02, 0.738, 0.09, 0.36, wood, oak)
        block(center - 0.335, 0.12, z + 0.046, 0.67, 0.64, 0.105, 0x926b4f)
        block(center - 0.337, 0.105, z + 0.15, 0.674, 0.61, 0.075, ivory)
        block(center - 0.348, 0.1, z + 0.158, 0.696, 0.35, 0.08, fabric)
        for (const sign of [-1, 1]) {
          block(
            center + sign * 0.16 - 0.137,
            0.51,
            z + 0.225,
            0.274,
            0.148,
            0.053,
            0xfff7e5,
          )
          const u = center + sign * 0.465
          block(u - 0.087, 0.56, z + 0.02, 0.174, 0.181, 0.17, wood, oak)
          block(u - 0.01, 0.65, z + 0.19, 0.02, 0.02, 0.089, charcoal)
          block(
            u - 0.058,
            0.59,
            z + 0.274,
            0.116,
            0.111,
            0.095,
            0xffdb94,
            light,
          )
        }
        block(center - 0.28, 0.845, z + 0.475, 0.56, 0.05, 0.195, fabric)
        block(center - 0.257, 0.825, z + 0.49, 0.514, 0.025, 0.165, 0xe6bc8a)
      }
    }
  }
  for (const z of [-2, -1]) {
    const stripe = z === -2 ? 0x41b4e3 : 0xffb534
    block(4, 0.748, z, right - 4, 0.08, 0.91, 0x54636b)
    block(4, 0.739, z + 0.28, right - 4, 0.025, 0.16, stripe)
    for (const x of [-3, -1, 1, 3, 5]) {
      block(x - 0.073, 0.024, z, 0.146, 0.28, 0.91, 0xa0aeae)
      block(x - 0.078, 0.017, z + 0.24, 0.156, 0.3, 0.19, stripe)
      block(x - 0.074, 0.013, z + 0.05, 0.148, 0.3, 0.082, charcoal)
    }
    block(
      left + 0.11,
      0.012,
      z + 0.818,
      right - left - 0.22,
      0.13,
      0.088,
      0x5c737c,
    )
    block(
      left + 0.11,
      0.016,
      z + 0.755,
      right - left - 0.22,
      0.034,
      0.027,
      0xb05d43,
    )
    for (const [j, x] of [-2, 0, 2, 4].entries()) {
      block(x - 0.35, 0.16, z + 0.738, 0.7, 0.035, 0.022, 0xfff2d4, light)
      for (const sign of [-1, 1])
        block(x + sign * 0.74, 0.02, z + 0.003, 0.028, 0.69, 0.006, ivory)
      if (j === (z === -1 ? 2 : 1)) continue
      const color = [0xb55740, 0xb3c6cb, 0xe0d4bc, 0x557c97][(j + z + 2) % 4]
      const vehicle = (u, d, h, w, b, t, c, k) =>
        block(x + u, d, z + h, w, b, t, c, k)
      // Frente del vehículo, con parabrisas inclinado, neumáticos y ópticas.
      vehicle(-0.43, 0.04, 0.01, 0.86, 0.66, 0.01, 0x36434b)
      vehicle(-0.344, 0.095, 0.105, 0.688, 0.6, 0.166, color)
      vehicle(-0.301, 0.144, 0.27, 0.602, 0.43, 0.031, color)
      vehicle(-0.252, 0.378, 0.451, 0.504, 0.23, 0.029, color)
      quad(
        [x - 0.297, cut + 0.165, z + 0.3],
        [x + 0.297, cut + 0.165, z + 0.3],
        [x + 0.246, cut + 0.39, z + 0.452],
        [x - 0.246, cut + 0.39, z + 0.452],
        0x384f62,
        pane,
      )
      vehicle(-0.155, 0.079, 0.128, 0.31, 0.02, 0.098, 0x26373e)
      vehicle(-0.075, 0.066, 0.128, 0.15, 0.018, 0.045, ivory)
      for (const sign of [-1, 1]) {
        vehicle(sign * 0.29 - 0.05, 0.18, 0.018, 0.1, 0.24, 0.135, 0x21292e)
        vehicle(sign * 0.252 - 0.069, 0.075, 0.216, 0.138, 0.022, 0.038, ivory)
        vehicle(sign * 0.352 - 0.035, 0.267, 0.302, 0.07, 0.066, 0.047, color)
        quad(
          [x + sign * 0.3, cut + 0.165, z + 0.3],
          [x + sign * 0.25, cut + 0.39, z + 0.455],
          [x + sign * 0.25, cut + 0.61, z + 0.455],
          [x + sign * 0.3, cut + 0.61, z + 0.3],
          0x435462,
          pane,
        )
      }
    }
  }
}
