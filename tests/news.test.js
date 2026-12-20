import test from 'node:test'
import assert from 'node:assert/strict'
import { newsItems, summary } from '../src/news.js'

test('Las fotos se agrupan por publicación en Madrid y fecha de captura', () => {
  const photos = [
    '2026-12-01T22:00:00Z',
    '2026-12-01T22:30:00Z',
    '2026-12-01T23:15:00Z',
    null,
  ].map((published_at) => ({ taken: '2025-01-03', published_at }))
  photos.push({ taken: '2025-01-04', published_at: '2026-12-01T23:16:00Z' })
  const items = newsItems(photos, [], [], null)
  assert.equal(items.length, 3)
  assert.equal(items[0].date, '2025-01-04')
  assert.match(items[2].label, /2 fotos del 3 de enero de 2025/)
  assert.equal(summary(items, Date.parse('2026-12-01T22:15:00Z')), '3 fotos')
  assert.equal(summary(items, 0), '')
})
test('Las novedades cuentan solo publicaciones posteriores a la última visita', () => {
  const at = '2026-12-17T09:30:00Z'
  const items = newsItems(
    [],
    [{ id: 'one', published_at: at, title: 'Garajes' }],
    [{ id: 'two', created_at: at, body: 'Nueva planta' }],
    at,
  )
  assert.equal(summary(items, Date.parse(at)), '')
  assert.equal(
    summary(items, Date.parse(at) - 1),
    '1 comentario · 1 observación · calendario actualizado',
  )
})
