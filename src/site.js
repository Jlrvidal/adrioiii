// Coordenadas relativas de los esquemas de situación de Aelca, V4D.06 y V3D.16.
// Eje X hacia la derecha, Y hacia el portal 1. No son medidas de ejecución.
export const outline = [
  [253, 1081],
  [1011, 1081],
  [934, 171],
  [128, 436],
  [188, 754],
  [430, 754],
  [386, 525],
  [412, 513],
  [420, 539],
  [455, 529],
  [469, 574],
  [780, 472],
  [787, 565],
  [730, 570],
  [759, 903],
  [629, 903],
  [629, 843],
  [205, 843],
]

// La malla de los sótanos ocupa el solar completo. La planta de viviendas
// sigue el perímetro interior, incluidos el paso lateral y los tres núcleos.
export function sitePoint(x, y) {
  const u = x / 10,
    v = y / 6
  return [
    128 + 806 * u + (125 - 48 * u) * v,
    436 - 265 * u + (645 + 265 * u) * v,
  ]
}
export function localPoint([a, b]) {
  let x = 5,
    y = 3
  for (let n = 0; n < 6; n++) {
    x = (10 * (a - 128 - (125 * y) / 6)) / (806 - (48 * y) / 6)
    y = (6 * (b - 436 + (265 * x) / 10)) / (645 + (265 * x) / 10)
  }
  return [x, y]
}
export const footprint = outline.map(localPoint)

export function withinFloor(x, y) {
  let inside = false
  for (const [i, [a, b]] of footprint.entries()) {
    const [c, d] = footprint[(i + 1) % footprint.length]
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a)
      inside = !inside
  }
  return inside
}

// Huecos y paños en el orden de la infografía de esquina. Cada pareja
// corresponde a los extremos de un panel, no a una repetición modular.
export const elevations = [
  [
    {
      windows: [
        [0.33, 0.79],
        [1.84, 2.1],
        [2.37, 2.65],
        [3.46, 3.72],
        [4.43, 4.7],
        [4.98, 5.25],
        [6, 6.29],
        [6.91, 7.7],
      ],
      clay: [
        [1.53, 1.84],
        [2.1, 2.37],
        [3.15, 3.46],
        [4.7, 4.98],
        [6.29, 6.91],
      ],
      bays: [],
    },
    {
      windows: [
        [1.84, 2.1],
        [2.37, 2.65],
        [3.46, 3.72],
        [4.43, 4.7],
        [4.98, 5.25],
        [8.06, 8.34],
        [8.6, 8.88],
      ],
      clay: [
        [1.53, 1.84],
        [2.1, 2.37],
        [3.15, 3.46],
        [4.7, 4.98],
        [8.34, 8.6],
      ],
      bays: [
        [0, 1.3],
        [5.65, 7.74],
        [9.67, 10],
      ],
    },
    {
      windows: [
        [1.84, 2.1],
        [2.37, 2.65],
        [3.46, 3.72],
        [4.43, 4.7],
        [4.98, 5.25],
        [5.92, 6.16],
      ],
      clay: [
        [1.53, 1.84],
        [2.1, 2.37],
        [3.72, 4.43],
        [4.7, 4.98],
        [5.25, 5.92],
      ],
      bays: [
        [6.5, 7.74],
        [8.05, 9.76],
      ],
    },
    {
      windows: [
        [2.38, 2.65],
        [3.29, 3.59],
        [4.14, 4.44],
        [4.72, 4.99],
        [5.96, 6.25],
        [6.81, 7.08],
        [7.38, 7.64],
      ],
      clay: [
        [3.59, 4.14],
        [4.44, 4.72],
        [6.25, 6.81],
        [7.08, 7.38],
        [8.54, 8.86],
      ],
      bays: [
        [0, 2.1],
        [8.86, 10],
      ],
    },
  ],
  [
    {
      windows: [
        [0.54, 0.73],
        [1.01, 1.18],
        [1.7, 1.94],
        [2.34, 2.63],
        [3.42, 3.68],
        [4.01, 4.31],
        [5.1, 5.33],
      ],
      clay: [
        [0.23, 0.54],
        [0.73, 1.01],
        [1.94, 2.34],
        [3.68, 4.01],
        [4.78, 5.1],
      ],
      bays: [],
    },
    {
      windows: [
        [0.84, 1.05],
        [1.15, 1.32],
        [2.72, 2.91],
        [3.24, 3.44],
        [4.6, 4.82],
        [5.29, 5.5],
      ],
      clay: [
        [1.05, 1.15],
        [2.91, 3.24],
        [4.82, 5.29],
      ],
      bays: [
        [0, 0.74],
        [1.44, 2.56],
        [3.64, 4.46],
        [5.53, 5.98],
      ],
    },
    {
      windows: [
        [0.55, 0.72],
        [0.97, 1.15],
        [1.2, 1.35],
        [2.72, 2.91],
        [3.22, 3.43],
        [4.6, 4.82],
        [5.27, 5.51],
      ],
      clay: [
        [0.32, 0.55],
        [0.72, 0.97],
        [2.91, 3.22],
        [4.82, 5.27],
      ],
      bays: [
        [1.46, 2.54],
        [3.63, 4.44],
        [5.54, 5.98],
      ],
    },
    {
      windows: [
        [1.04, 1.22],
        [2.75, 2.94],
        [3.25, 3.48],
        [4.61, 4.86],
        [5.28, 5.5],
      ],
      clay: [
        [0.85, 1.04],
        [2.94, 3.25],
        [4.86, 5.28],
      ],
      bays: [
        [0, 0.85],
        [1.43, 2.55],
        [3.61, 4.42],
        [5.54, 5.98],
      ],
    },
  ],
]

// La calle discurre únicamente frente al portal 1. La extensión y el
// mobiliario de la plaza peatonal son ilustrativos, no cotas de urbanización.
export const plaza = [
  [10, 6.32],
  [12.35, 6.32],
  [12.35, 0],
  [10, 0],
]
export const planters = [
  [11.66, 5.48],
  [11.74, 3.8],
  [11.64, 1.92],
  [11.72, 0.59],
]

// Z00P00. La embocadura de dos hojas ocupa el extremo derecho del frente.
// Valores relativos a los 10 tramos de fachada, sin atribuirles metros.
export const garageDoor = [8.25, 9.83]
