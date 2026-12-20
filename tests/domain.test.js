import test from 'node:test'
import assert from 'node:assert/strict'
import {
  defaults,
  edit,
  complete,
  decode,
  delivery,
  validate,
  today,
  offsetOf,
  monthISO,
  phases,
} from '../src/schedule.js'
import { calendarSpan } from '../src/planning.js'
import { remaining, elapsedPercent } from '../src/overview.js'
import { constructionAt } from '../src/simulation.js'
import { comparison } from '../src/chart.js'
import { settings } from '../src/backend.js'
test('Original estimates and explicit dependency overlaps survive moves, advances and resizes', () => {
  const initial = defaults()
  assert.equal(delivery(initial.plans.optimista), 21)
  assert.equal(delivery(initial.plans.pesimista), 28)
  const a = edit(initial, 'optimista', 0, 0, 5),
    b = edit(a, 'optimista', 1, 7, 4)
  assert.deepEqual(
    a.plans.optimista.map((p) => p.s),
    [0, 4, 7, 10, 11, 15, 20],
  )
  assert.deepEqual(
    b.plans.optimista.map((p) => p.s),
    [0, 7, 10, 13, 14, 18, 23],
  )
  assert.deepEqual(edit(a, 'optimista', 0, 0, 3), initial)
  assert.deepEqual(
    edit(initial, 'optimista', 0, -2, 5).plans.optimista.slice(1),
    initial.plans.optimista.slice(1),
  )
  assert.throws(() => edit(initial, 'optimista', 0, 0, 0))
})
test('Repeated projection reads preserve both plans, legacy records and locked dates', () => {
  const original = defaults(),
    legacy = {
      mode: 'optimista',
      data: original.plans.optimista.map((p, i) => ({
        name: phases[i][1],
        s: p.s,
        d: p.d,
        done: false,
      })),
    }
  const state = complete(decode(legacy), 'pesimista', 1),
    copy = structuredClone(state)
  for (let i = 0; i < 100; i++)
    assert.equal(state.plans[i % 2 ? 'optimista' : 'pesimista'][1].s, 3)
  assert.deepEqual(state, copy)
  assert.throws(() => edit(state, 'optimista', 0, 0, 9))
  assert.deepEqual(decode(legacy), original)
  assert.equal(legacy.data[1].done, false)
})
test('Madrid leap day, midnight and year boundaries', () => {
  assert.equal(
    today(new Date('2028-02-28T23:30:00Z')),
    offsetOf('2028-02') + 28 / 29,
  )
  assert.equal(today(new Date('2026-12-31T23:30:00Z')), 1)
  assert.equal(monthISO(-13), '2025-11')
})
test('Malformed remote or backup data cannot enter the store', () => {
  for (const mutate of [
    (s) => s.completed.pop(),
    (s) => s.plans.optimista.reverse(),
    (s) => (s.version = 1),
    (s) => (s.plans.optimista[0].s = 0.1),
    (s) => (s.completed[3] = 'false'),
    (s) => (s.extra = true),
  ]) {
    const s = defaults()
    mutate(s)
    assert.throws(() => validate(s))
  }
})
test('Reject API paths and privileged key formats', () => {
  const c = {
    url: 'https://project.supabase.co',
    key: 'sb_publishable_example',
    owner: 'c7bad662-fa5d-445d-a219-ed1976c58e84',
  }
  assert.equal(settings(c).url, c.url)
  assert.equal(settings({ ...c, url: c.url + '/rest/v1/' }).url, c.url)
  assert.equal(settings({ ...c, url: c.url + '/auth/v1' }).normalized, true)
  for (const path of ['/rest/v2', '/prefix/rest/v1', '/rest/v1/?q=1'])
    assert.throws(() => settings({ ...c, url: c.url + path }))
  assert.throws(() => settings({ ...c, key: 'sb_secret_example' }))
})

test('Year segments change precisely at January and baseline is immutable', async () => {
  const { yearParts } = await import('../src/phases.js')
  assert.deepEqual(yearParts(offsetOf('2027-09'), 6), [
    { year: 2027, months: 4 },
    { year: 2028, months: 2 },
  ])
  const original = defaults()
  edit(original, 'optimista', 0, 0, 6)
  assert.deepEqual(original, defaults())
})

test('Explicit corrections to actual dates move future work in both scenarios and preserve other locked phases', async () => {
  const { correctMilestone } = await import('../src/schedule.js')
  const a = complete(defaults(), 'optimista', 0)
  const b = correctMilestone(a, 0, 0, 5)
  for (const m of ['optimista', 'pesimista'])
    assert.equal(b.plans[m][1].s, a.plans[m][1].s + 2)
  const locked = complete(a, 'optimista', 1)
  assert.throws(() => correctMilestone(locked, 0, 0, 9))
})

test('Comparar mide la diferencia entre fines, aunque el optimista acabe más tarde', () => {
  const state = defaults()
  assert.equal(comparison(state, 6).difference, '7 meses antes')
  const phase = state.plans.optimista[0]
  phase.s += 1
  assert.equal(comparison(state, 0).difference, 'Mismo fin')
  phase.s += 1
  assert.equal(comparison(state, 0).difference, '1 mes después')
})

test('El edificio sigue la previsión realista al cambiar de mes en Madrid y prioriza la última fase activa', () => {
  const state = defaults()
  const at = (iso) => constructionAt(state, today(new Date(iso))).index
  assert.equal(at('2027-02-28T22:59:59Z'), 0)
  assert.equal(at('2027-02-28T23:00:00Z'), 1)
  assert.equal(at('2027-06-30T21:59:59Z'), 1)
  assert.equal(at('2027-06-30T22:00:00Z'), 2)
  for (const [i, p] of state.plans.pesimista.entries())
    assert.equal(constructionAt(state, p.s).index, i)
})
test('El edificio distingue el inicio pendiente, las pausas y el fin del calendario', () => {
  const state = edit(defaults(), 'pesimista', 1, 6, 5)
  const phase = (t) => {
    const { index, label } = constructionAt(state, t)
    return { index, label }
  }
  assert.deepEqual(phase(-1), {
    index: 0,
    label: 'Próxima fase · Realista',
  })
  assert.deepEqual(phase(4), {
    index: 0,
    label: 'Entre fases · Realista',
  })
  assert.equal(constructionAt(state, 6).index, 1)
  assert.deepEqual(phase(delivery(state.plans.pesimista)), {
    index: 6,
    label: 'Fin del plan realista',
  })
})

test('La simulación conserva las fases simultáneas y avanza por cuartos de la estructura', () => {
  const state = defaults()
  assert.deepEqual(constructionAt(state, 3.5).active, [0, 1])
  assert.deepEqual(constructionAt(state, 3.5).progress, [
    0.875,
    0.1,
    null,
    null,
    null,
    null,
    null,
  ])
  for (let n = 0; n <= 4; n++)
    assert.equal(constructionAt(state, 7 + (5 * n) / 4).progress[2], n / 4)
  assert.deepEqual(constructionAt(state, 12).active, [3, 4])
  assert.deepEqual(constructionAt(state, 28).progress, Array(7).fill(1))
  assert.deepEqual(constructionAt(state, -1).progress, Array(7).fill(null))
  const moved = edit(state, 'pesimista', 0, -2, 7)
  assert.deepEqual(constructionAt(moved, 4).active, [0, 1])
  assert.deepEqual(constructionAt(moved, 4).progress.slice(0, 2), [6 / 7, 0])
})

test('El tiempo del plan es independiente de los hitos y la cuenta atrás tiene precisión mensual', () => {
  const plan = defaults().plans.pesimista
  assert.deepEqual(
    [-1, 0, 14, 27.99, 28, 30].map((t) => elapsedPercent(plan, t)),
    [0, 0, 50, 99, 100, 100],
  )
  assert.equal(remaining(28, 0.9), 'En 2 años y 4 meses')
  assert.equal(remaining(28, 15), 'En 1 año y 1 mes')
  assert.equal(remaining(28, 27), 'En 1 mes')
  assert.equal(remaining(28, 28.9), 'Este mes')
  assert.equal(remaining(28, 29), 'Fecha prevista superada')
})
test('Las dos simulaciones usan la misma fecha y admiten un optimista más largo o adelantado', () => {
  const state = defaults()
  assert.deepEqual(calendarSpan(state), {
    start: 0,
    end: 28,
    difference: '7 meses de diferencia',
  })
  assert.deepEqual(constructionAt(state, 6, 'pesimista').active, [1])
  assert.deepEqual(constructionAt(state, 6, 'optimista').active, [2])
  const shifted = edit(state, 'optimista', 0, -2, 13)
  assert.deepEqual(calendarSpan(shifted), {
    start: -2,
    end: 29,
    difference: '1 mes de diferencia',
  })
})
