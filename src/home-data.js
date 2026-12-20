import { zoneRows } from './zones.js?v=4.4.0'

// Los contornos están en el sistema de coordenadas del solar. Son referencias
// de ubicación, no límites registrales ni asociaciones con propietarios.
export const homes = {
  '1-2-B': {
    rooms: 2,
    code: 'V2D.01',
    facing: 'Fachada principal',
    footprint: [
      [408, 944],
      [655, 944],
      [655, 1080],
      [408, 1080],
    ],
  },
  '2-2-A': {
    rooms: 2,
    code: 'V2D.03',
    facing: 'Esquina lateral y posterior',
    footprint: [
      [769, 221],
      [934, 171],
      [955, 398],
      [745, 415],
      [736, 284],
      [777, 279],
    ],
  },
  '1-4-C': {
    rooms: 4,
    code: 'V4D.06',
    facing: 'Esquina de la fachada principal',
    footprint: [
      [205, 843],
      [535, 843],
      [535, 940],
      [410, 940],
      [410, 1081],
      [253, 1081],
    ],
  },
  '2-5-B': {
    rooms: 3,
    code: 'V3D.16',
    facing: 'Fachada lateral',
    footprint: [
      [827, 420],
      [960, 408],
      [980, 711],
      [841, 727],
    ],
  },
}
export const homePlan = (p) => homes[[p.portal, p.level, p.door].join('-')]
export const floorNames = ['Bajo', '1.º', '2.º', 'Ático']
export function homeLabel(p) {
  return (
    'Portal ' +
    p.portal +
    ' · ' +
    floorNames[p.level - 2] +
    (p.door ? ' ' + p.door : '')
  )
}
export function normalizeHome(value) {
  const {
    portal,
    level,
    door,
    rooms,
    garage,
    space,
    locker,
    box,
    area = 0,
  } = value
  const allowed = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
  if (
    !allowed(area, 0, 99999) ||
    !allowed(portal, 1, 3) ||
    !allowed(level, 2, 5) ||
    typeof door !== 'string' ||
    !/^[A-Z]?$/.test(door) ||
    !allowed(rooms, 0, 5) ||
    !allowed(garage, 0, 2) ||
    !allowed(locker, 0, 2) ||
    !allowed(space, 0, 999) ||
    !allowed(box, 0, 999)
  )
    throw Error('Selección no válida')
  return {
    portal,
    level,
    door,
    area,
    rooms: homePlan(value)?.rooms ?? rooms,
    garage,
    space: garage ? space : 0,
    locker,
    box: locker ? box : 0,
  }
}
export function homeActivity(profile, photos, entries, comments, since) {
  const zone = 'portal' + profile.portal
  const rows = zoneRows(photos, zone)
  const fresh =
    since > 0
      ? rows.filter((r) => Date.parse(r.published_at) > since).length
      : 0
  const matches = new Set(
    rows.map((r) => r.legacy || r.taken + '/' + r.slot + '.jpg'),
  )
  const items = rows
    .filter((r) => r.zone_note)
    .map((r) => ({ date: r.taken, text: r.zone_note }))
  // Las entradas enlazadas y las menciones explícitas tienen contexto de portal.
  const tagged = new RegExp(
    '\\b(?:portal|escalera)\\s*' + profile.portal + '\\b',
    'i',
  )
  for (const entry of entries)
    if (matches.has(entry.photo) || tagged.test(entry.title + ' ' + entry.body))
      items.push({
        date: entry.observed,
        text: entry.title + ' · ' + entry.body,
      })
  for (const c of comments)
    if (tagged.test(c.body)) items.push({ date: c.posted_on, text: c.body })
  items.sort((a, b) => b.date.localeCompare(a.date))
  return { rows, fresh, items }
}
