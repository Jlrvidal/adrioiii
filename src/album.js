import { evolution } from './series.js?v=4.7.0'
import { framingCamera } from './camera.js?v=4.7.0'
import { cover } from './cover.js?v=4.7.0'
import { element as el } from './chart.js?v=4.7.0'
import { viewer, shareAlbum } from './viewer.js?v=4.7.0'
import { day } from './phases.js'
import { defaults, format, offsetOf, phases } from './schedule.js'
import {
  optimize,
  base64,
  jpegSource,
  addPhoto,
  addPhotoOn,
  photoDate,
  photoSource,
} from './photos.js?v=4.7.0'

const $ = (id) => document.getElementById(id)
export const madridDay = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(
    new Date(),
  )
const monthName = (ym) =>
  new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(ym + '-01T12:00:00Z'))
const capital = (text) => text[0].toUpperCase() + text.slice(1)
const key = (row) => row.taken + '/' + row.slot + '.jpg'
const cacheKey = (row) =>
  key(row) + ':' + (row.photo_version ?? row.legacy ?? '')
export async function pages(query) {
  const items = []
  for (let start = 0; ; start += 100) {
    const { data, error } = await query().range(start, start + 99)
    if (error || !Array.isArray(data)) throw Error('Consulta no disponible')
    items.push(...data)
    if (data.length < 100) return items
  }
}
// Presupuesto de caracteres de las URL en memoria, también para JPEG sin miniatura.
export function imageCache(limit, budget) {
  const cache = new Map()
  let size = 0
  function remove(key) {
    size -= cache.get(key)?.length || 0
    cache.delete(key)
  }
  function trim() {
    while (cache.size > limit || size > budget)
      remove(cache.keys().next().value)
  }
  return {
    has: (key) => cache.has(key),
    delete: remove,
    keys: () => cache.keys(),
    clear() {
      cache.clear()
      size = 0
    },
    get(key) {
      const entry = cache.get(key)
      if (!entry) return
      cache.delete(key)
      cache.set(key, entry)
      return entry.pending
    },
    set(key, pending) {
      remove(key)
      const entry = { pending, length: 0 }
      cache.set(key, entry)
      trim()
      pending.then(
        (src) => {
          if (cache.get(key) !== entry) return
          entry.length = src.length
          size += entry.length
          trim()
        },
        () => {
          if (cache.get(key) === entry) remove(key)
        },
      )
    },
  }
}

export function album(db, changed, schedule, openPhase) {
  let mode = 'day',
    month = '',
    year = '',
    phase = 0
  let rows = [],
    selected = '',
    available = false,
    version = 0,
    busy = false,
    admin = false
  // Fotos del administrador preparadas para publicar, cada una con su fecha.
  let batch = []
  let retry,
    shown = ''
  let manifest = null
  const compact = matchMedia('(max-width:720px)').matches
  const sources = imageCache(36, compact ? 3_000_000 : 6_000_000)
  async function source(row) {
    const id = cacheKey(row)
    if (!sources.has(id)) {
      const pending = row.legacy
        ? db.storage
            .from('adrio-diary')
            .download(row.legacy)
            .then(async ({ data, error }) => {
              if (error) throw error
              return await new Promise((resolve, reject) => {
                const reader = new FileReader()
                reader.onload = () => resolve(reader.result)
                reader.onerror = reject
                reader.readAsDataURL(new Blob([data], { type: 'image/webp' }))
              })
            })
        : photoSource(db, key(row))
      sources.set(id, pending)
    }
    return sources.get(id)
  }
  const previews = imageCache(60, compact ? 800_000 : 1_600_000)
  function target(row) {
    return {
      taken_on: row.taken,
      position_in_day: row.slot,
      expected_version: row.photo_version,
    }
  }
  async function thumbnail(row) {
    const id = cacheKey(row)
    if (!manifest || row.legacy || sources.has(id)) return source(row)
    if (previews.has(id)) return previews.get(id)
    const pending = (async () => {
      const { data, error } = await db.rpc('adrio_photo_preview', target(row))
      if (error || !data) throw Error()
      return jpegSource(data)
    })()
    previews.set(id, pending)
    return pending
  }
  $('generatePreviews').onclick = async () => {
    if (!admin || !manifest) return
    const status = $('previewStatus')
    $('generatePreviews').disabled = true
    try {
      const { data, error } = await db.rpc('adrio_missing_previews')
      if (error) throw error
      for (const [i, row] of data.entries()) {
        if (!admin) return
        status.textContent = 'Generando ' + (i + 1) + ' de ' + data.length + '…'
        const raw = await source(row)
        const bytes = Uint8Array.from(atob(raw.split(',')[1]), (c) =>
          c.charCodeAt(0),
        )
        const image = await optimize(
          new Blob([bytes], { type: 'image/jpeg' }),
          true,
        )
        if (!admin) return
        const saved = await db.rpc('adrio_save_preview', {
          ...target(row),
          image_base64: await base64(image),
        })
        if (saved.error) throw saved.error
      }
      previews.clear()
      status.textContent = data.length
        ? 'Miniaturas guardadas: ' +
          data.length +
          (data.length === 50 ? '. Pulsa de nuevo para continuar.' : '.')
        : 'Todas las miniaturas están al día.'
      await refresh()
    } catch {
      status.textContent = 'No se completó el lote. Puedes reanudarlo.'
    } finally {
      $('generatePreviews').disabled = false
    }
  }
  const archive = viewer({
    photos: () => rows,
    schedule,
    thumbnail,
    source,
    admin: () => admin,
    canMove: () => !!manifest,
    async movePhoto(row, newDate) {
      if (!admin || !manifest) throw Error()
      const { error } = await db.rpc('adrio_move_photo', {
        taken_on: row.taken,
        position_in_day: row.slot,
        expected_version: row.photo_version,
        new_date: newDate,
      })
      if (error) throw error
      await refresh()
      choose(newDate, true)
      window.dispatchEvent(new Event('adrio-photo-removed'))
      say('Fecha de la foto actualizada.', 'ok')
    },
    async saveZone(row, zone, note) {
      if (!admin || !('zone_id' in row)) throw Error()
      const { error } = await db.rpc('adrio_set_photo_zone', {
        ...target(row),
        new_zone: zone,
        new_note: note,
      })
      if (error) throw error
      await refresh()
    },
    async saveTag(row, value) {
      if (!admin) throw Error()
      const { error } = await db.rpc('adrio_set_photo_perspective', {
        taken_on: row.taken,
        position_in_day: row.slot,
        expected_version: row.photo_version,
        new_perspective: value,
      })
      if (error) throw error
      await refresh()
    },
  })
  let chosenFile = null
  const camera = framingCamera({
    photos: () => rows,
    source,
    async accept(file) {
      $('sharePhoto').value = ''
      await chooseFiles([file])
      $('photoUpload').scrollIntoView({ block: 'center' })
      $('addDaily').focus({ preventScroll: true })
    },
  })
  const updateSeries = evolution({ source, archive, camera })
  const front = cover(source, archive, cacheKey, choose, openPhase, openMonth)
  $('sharePeriod').onclick = () =>
    shareAlbum(
      mode === 'day' ? { dia: selected } : { mes: month },
      $('shareResult'),
    )
  function followLink() {
    const params = new URLSearchParams(location.search)
    const date = params.get('dia'),
      month = params.get('mes'),
      version = params.get('foto')
    const moved = version && rows.find((r) => r.photo_version === version)
    if (moved) {
      choose(moved.taken, true)
      archive.open('single', moved)
      return
    }
    if (date && dates().includes(date)) {
      choose(date, true)
      if (version)
        $('shareResult').textContent =
          'La foto compartida ya no está disponible.'
    } else if (month && months().includes(month)) openMonth(month)
    else if (date || month)
      say('No hay fotos disponibles para la fecha compartida.', 'error')
  }
  const dates = () => [...new Set(rows.map((r) => r.taken))]
  const months = () => [...new Set(rows.map((r) => r.taken.slice(0, 7)))]
  // Una fase fijada prevalece sobre la sugerencia del calendario publicado.
  let previousPlan = schedule()?.plans.pesimista
  function phaseRange(i) {
    const p = (schedule()?.plans ?? defaults().plans).pesimista[i]
    return [p.s, p.s + p.d]
  }
  function inPhase(row, i) {
    if (row.phase_id) return row.phase_id === phases[i][0]
    const n = offsetOf(row.taken.slice(0, 7)),
      [from, to] = phaseRange(i)
    return n >= from && n < to
  }
  const views = {
    day: {
      label: 'Día',
      id: 'viewDay',
      older: 'Día anterior con fotos',
      newer: 'Día siguiente con fotos',
      options: () => dates().map((d) => [d, day(d)]),
      value: () => selected,
      set: (v) => (selected = v),
      rows: () => rows.filter((r) => r.taken === selected),
      step: 1,
    },
    month: {
      label: 'Mes',
      id: 'viewMonth',
      older: 'Mes anterior con fotos',
      newer: 'Mes siguiente con fotos',
      options: () =>
        months().map((m) => [
          m,
          capital(monthName(m)) +
            ' (' +
            rows.filter((r) => r.taken.startsWith(m)).length +
            ')',
        ]),
      value: () => month,
      set: (v) => (month = v),
      rows: () => rows.filter((r) => r.taken.startsWith(month)),
      step: 1,
    },
    gallery: {
      label: 'Año',
      id: 'viewGallery',
      older: 'Año anterior con fotos',
      newer: 'Año siguiente con fotos',
      options: () =>
        [...new Set(rows.map((r) => r.taken.slice(0, 4)))].map((y) => [y, y]),
      value: () => year,
      set: (v) => (year = v),
      rows: () => rows.filter((r) => r.taken.startsWith(year)),
      step: 1,
    },
    phase: {
      label: 'Fase',
      id: 'viewPhase',
      older: 'Fase anterior',
      newer: 'Fase siguiente',
      options: () =>
        phases.map(([, name], i) => [
          String(i),
          name + ' (' + rows.filter((r) => inPhase(r, i)).length + ')',
        ]),
      value: () => String(phase),
      set: (v) => (phase = Number(v)),
      rows: () => rows.filter((r) => inPhase(r, phase)),
      step: -1,
    },
  }
  function figure(row, alt, list) {
    const box = el('figure'),
      button = el('button', '', 'photoOpen'),
      img = el('img')
    img.alt = alt
    button.type = 'button'
    button.title = 'Ampliar la foto'
    button.onclick = () => archive.open('single', row, button)
    button.append(img)
    box.append(button)
    if (!admin && list) {
      const caption = el(
        'figcaption',
        new Intl.DateTimeFormat('es-ES', {
          day: 'numeric',
          month: 'short',
          timeZone: 'UTC',
        }).format(new Date(row.taken + 'T12:00Z')),
      )
      box.append(caption)
    }
    if (admin) {
      const remove = el('button', 'Eliminar', 'removePhoto')
      remove.type = 'button'
      remove.setAttribute('aria-label', 'Eliminar ' + alt.toLowerCase())
      remove.onclick = async () => {
        if (!admin || !confirm('¿Eliminar esta foto del álbum?')) return
        remove.disabled = true
        const { error } = await db.rpc(
          manifest ? 'adrio_remove_photo_checked' : 'adrio_remove_photo',
          {
            ...(manifest ? { expected_version: row.photo_version } : {}),
            taken_on: row.taken,
            position_in_day: row.slot,
          },
        )
        say(error ? error.message : 'Foto eliminada.', error ? 'error' : 'ok')
        if (error) remove.disabled = false
        else {
          sources.delete(cacheKey(row))
          await refresh()
          window.dispatchEvent(new Event('adrio-photo-removed'))
        }
      }
      box.append(remove)
      // Los índices anteriores a 006 aún no ofrecen clasificación manual.
      if ('phase_id' in row && row.photo_version) {
        const picker = el('select', '', 'photoPhase')
        picker.setAttribute(
          'aria-label',
          'Fase de la foto del ' + day(row.taken) + ', plaza ' + row.slot,
        )
        const suggested = phases
          .filter((_, i) => inPhase({ taken: row.taken }, i))
          .map(([, name]) => name)
        picker.add(
          new Option(
            'Automática · ' + (suggested.join(' / ') || 'Fuera del calendario'),
            '',
          ),
        )
        for (const [id, name] of phases) picker.add(new Option(name, id))
        picker.value = row.phase_id || ''
        picker.title = 'Fase de obra · ' + picker.selectedOptions[0].text
        picker.onchange = async () => {
          if (!admin) return
          picker.disabled = true
          try {
            const { error } = await db.rpc('adrio_set_photo_phase', {
              taken_on: row.taken,
              position_in_day: row.slot,
              expected_version: row.photo_version,
              new_phase: picker.value || null,
            })
            if (error) throw error
            say(
              picker.value
                ? 'Fase de la foto guardada.'
                : 'Clasificación automática restaurada.',
              'ok',
            )
            await refresh()
          } catch {
            picker.value = row.phase_id || ''
            say(
              'No se pudo guardar la fase. Actualiza el álbum y vuelve a intentarlo.',
              'error',
            )
          } finally {
            picker.disabled = false
          }
        }
        box.append(picker)
      }
    }
    const load = () =>
      (list ? thumbnail(row) : source(row)).then(
        (src) => {
          img.src = src
        },
        () =>
          button.replaceWith(
            el('span', 'No se ha podido cargar esta foto.', 'photoMissing'),
          ),
      )
    // En las vistas por mes o fase solo se descargan las fotos que se ven.
    if (list && lazy) {
      box.load = load
      lazy.observe(box)
    } else load()
    return box
  }
  const lazy =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries)
              if (entry.isIntersecting) {
                lazy.unobserve(entry.target)
                entry.target.load()
              }
          },
          { rootMargin: '300px' },
        )
      : null
  function show(scroll = false) {
    const view = views[mode],
      options = view.options(),
      select = $('albumDate')
    for (const [name, v] of Object.entries(views))
      $(v.id).setAttribute('aria-pressed', String(name === mode))
    if (!options.some(([v]) => v === view.value()))
      view.set(options[0]?.[0] ?? '')
    select.replaceChildren()
    for (const [v, text] of options) select.add(new Option(text, v))
    if (!options.length) select.add(new Option('Sin fotos', ''))
    select.disabled = !options.length
    select.value = view.value()
    select.setAttribute('aria-label', view.label + ' del álbum')
    const idx = options.findIndex(([v]) => v === view.value()),
      older = options[idx + view.step],
      newer = options[idx - view.step]
    $('olderDay').disabled = !older
    $('newerDay').disabled = !newer
    $('olderDay').setAttribute('aria-label', view.older)
    $('newerDay').setAttribute('aria-label', view.newer)
    // Sin fotos, el selector de vista y las flechas no sirven de nada.
    $('album').classList.toggle('noPhotos', !rows.length)
    const list = view.rows(),
      frame = $('dailyImages')
    lazy?.disconnect()
    frame.replaceChildren()
    frame.dataset.count = mode === 'day' ? list.length : 'grid'
    $('photoTools').hidden = !rows.length
    $('sharePeriod').hidden = mode === 'phase' || mode === 'gallery'
    $('sharePeriod').textContent =
      mode === 'day' ? 'Compartir día' : 'Compartir mes'
    $('shareResult').textContent = ''
    $('openCompare').hidden = $('openTimeline').hidden = rows.length < 2
    $('albumNote').textContent = ''
    if (mode === 'gallery')
      $('albumNote').textContent =
        list.length + (list.length === 1 ? ' fotografía' : ' fotografías')
    if (mode === 'phase') {
      const [from, to] = phaseRange(phase)
      $('albumNote').textContent =
        'Fotos asignadas a esta fase o tomadas durante ella según el calendario realista (' +
        format(from) +
        ' – ' +
        format(to) +
        ').'
    }
    if (!list.length) {
      frame.append(
        el(
          'p',
          !available
            ? 'El álbum no está disponible en este momento.'
            : !rows.length
              ? 'Todavía no hay fotos en el álbum.'
              : 'Todavía no hay fotos de esta fase.',
          'empty',
        ),
      )
    } else if (mode === 'day') {
      // El mosaico cambia según haya 1, 2 o 3 fotos ese día.
      list.forEach((row, n) =>
        frame.append(
          figure(
            row,
            'Foto ' + (n + 1) + ' de ' + list.length + ' del ' + day(row.taken),
          ),
        ),
      )
    } else {
      // Por mes se agrupa por días; por fase, por meses.
      const groupOf = (row) =>
        mode === 'month' ? row.taken : row.taken.slice(0, 7)
      for (const group of [...new Set(list.map(groupOf))]) {
        const items = list.filter((r) => groupOf(r) === group),
          section = el('section', '', 'photoGroup'),
          grid = el('div', '', 'photoGrid')
        const heading = el(
          'h3',
          mode === 'month' ? day(group) : capital(monthName(group)),
        )
        heading.append(
          el('small', items.length + (items.length === 1 ? ' foto' : ' fotos')),
        )
        grid.classList.toggle('mosaic', mode !== 'month')
        section.append(heading, grid)
        for (const row of items)
          grid.append(figure(row, 'Foto del ' + day(row.taken), true))
        frame.append(section)
      }
    }
    if (scroll) {
      $('seriesPanel').open = false
      $('album').scrollIntoView({ block: 'start' })
    }
  }
  function setMode(next, value, scroll = false) {
    if (next === 'gallery')
      year = (mode === 'month' ? month : selected || dates()[0] || '').slice(
        0,
        4,
      )
    if (next === 'month')
      month = value ?? (selected || dates()[0] || '').slice(0, 7)
    if (next === 'phase')
      phase =
        value ??
        Math.max(
          0,
          phases.findIndex((_, i) =>
            inPhase(
              rows.find((r) => r.taken === selected) ??
                rows[0] ?? { taken: madridDay() },
              i,
            ),
          ),
        )
    if (next === 'day' && value) selected = value
    mode = next
    show(scroll)
  }
  function choose(date, scroll = false) {
    setMode('day', date, scroll)
  }
  function draw() {
    const days = dates(),
      today = madridDay(),
      count = rows.filter((r) => r.taken === today).length
    $('photoQuota').textContent = !available
      ? 'El envío de fotos no está disponible en este momento.'
      : admin
        ? 'Hasta 3 fotos por día. Cada foto va al día de su fecha.'
        : count === 3
          ? 'El álbum de hoy ya está completo (3 de 3). Podrás enviar otra foto mañana.'
          : count + ' de 3 fotos publicadas hoy.'
    // El administrador puede publicar en otros días aunque hoy esté completo.
    const full = !admin && count >= 3
    const closed = busy || !available || full
    $('discardPhoto').disabled = busy
    $('sharePhoto').disabled = closed
    $('openCamera').hidden = $('seriesCamera').hidden = closed || !rows.length
    if (closed && $('cameraDialog').open) camera.close()
    $('sharePhoto').multiple = admin
    $('photoUpload').classList.toggle('closed', !available || full)
    const waiting = batch.filter((i) => i.status !== 'done')
    $('addDaily').disabled = admin
      ? closed || !waiting.length || waiting.some((i) => !i.date)
      : closed || !chosenFile
    $('addDaily').textContent = admin
      ? waiting.length > 1
        ? 'Publicar ' + waiting.length + ' fotos'
        : 'Publicar foto'
      : 'Enviar para revisión'
    $('dropTitle').textContent = admin
      ? 'Elige una o varias fotos'
      : 'Elige una foto'
    $('shareTitle').textContent = admin
      ? 'Publica fotos de la obra'
      : 'Envía una foto de la obra'
    $('shareHelp').textContent = admin
      ? 'Como administrador, tus fotos se publican al momento, sin revisión. Puedes elegir varias a la vez: cada una va al día en que se hizo, y puedes cambiar la fecha.'
      : 'Cualquiera puede enviar fotos. El administrador las revisa antes de que aparezcan en el álbum.'
    $('shareSteps').hidden = admin
    // Para visitantes, los pasos ya explican la revisión.
    $('shareHelp').hidden = !admin
    if (
      shown?.rows === rows &&
      shown.available === available &&
      shown.admin === admin
    )
      return
    if (shown?.rows !== rows || shown.available !== available) {
      updateSeries(available ? rows : [])
      if ($('cameraDialog').open) camera.close()
    }
    shown = { rows, available, admin }
    const health = $('photoHealth')
    health.replaceChildren()
    if (admin && available && rows.length) {
      const missing = rows.filter(
        (row) => !row.perspective && row.photo_version && 'perspective' in row,
      )
      const classified = rows.filter((row) => row.perspective).length
      const meter = el('progress')
      meter.max = rows.length
      meter.value = classified
      meter.setAttribute('aria-label', 'Fotos con perspectiva')
      health.append(
        el(
          'strong',
          classified + ' de ' + rows.length + ' fotos con perspectiva',
        ),
        meter,
      )
      if (missing.length) {
        const tag = el('button', 'Clasificar la siguiente ↗')
        tag.onclick = () => archive.open('single', missing[0])
        health.append(tag)
      }
    }
    if (!days.includes(selected)) selected = days[0] || ''
    show()
    front.updatePhotos(rows)
    changed()
  }
  async function refresh() {
    const seq = ++version
    try {
      if (!db) throw Error()
      const { data, error } = await db.rpc('adrio_album_manifest')
      if (error && error.code !== 'PGRST202') throw error
      const next = data?.version === 8 ? data : null
      const index = (month) =>
        pages(() => {
          let q = db
            .rpc('adrio_photo_index')
            .order('taken', { ascending: false })
            .order('slot')
          if (month) {
            const end = new Date(month + '-01T00:00:00Z')
            end.setUTCMonth(end.getUTCMonth() + 1)
            q = q
              .gte('taken', month + '-01')
              .lt('taken', end.toISOString().slice(0, 10))
          }
          return q
        })
      let result
      if (!manifest || !next) result = await index()
      else {
        const changed = Object.keys(next.months).filter(
          (m) => manifest.months[m] !== next.months[m],
        )
        if (
          !changed.length &&
          Object.keys(manifest.months).length ===
            Object.keys(next.months).length &&
          rows.length === next.count
        )
          result = rows
        else {
          const retained = rows.filter((r) => {
            const m = r.taken.slice(0, 7)
            return next.months[m] && next.months[m] === manifest.months[m]
          })
          if (changed.length > 3) result = await index()
          else if (changed.length || retained.length !== rows.length) {
            const fresh = await Promise.all(changed.map(index))
            result = retained
              .concat(...fresh)
              .sort((a, b) => b.taken.localeCompare(a.taken) || a.slot - b.slot)
          } else result = rows
        }
      }
      if (seq !== version) return
      if (next && result.length !== next.count)
        throw Error('Álbum en actualización')
      const upgraded = !!next !== !!manifest
      manifest = next
      $('generatePreviews').hidden = !next
      $('usage').textContent = next
        ? next.count +
          ' fotos · ' +
          (next.bytes / 1048576).toFixed(1) +
          ' MiB en JPEG'
        : 'Actualiza Supabase con la migración 008.'
      if (upgraded) shown = null
      if (result !== rows && JSON.stringify(result) !== JSON.stringify(rows))
        rows = result
      if (shown?.rows !== rows) {
        const valid = new Set(rows.map(cacheKey))
        for (const cache of [sources, previews])
          for (const id of cache.keys()) if (!valid.has(id)) cache.delete(id)
      }
      available = true
    } catch {
      if (seq !== version) return
      available = false
    }
    draw()
  }
  function openMonth(month) {
    // Las marcas mensuales del calendario abren el álbum de ese mes.
    if (month) setMode('month', month, true)
  }
  function move(direction) {
    const view = views[mode],
      options = view.options(),
      idx = options.findIndex(([v]) => v === view.value()),
      next = options[idx + direction * view.step]
    if (next) {
      $('seriesPanel').open = false
      view.set(next[0])
      show()
    }
  }
  $('albumDate').onchange = (e) => {
    $('seriesPanel').open = false
    views[mode].set(e.target.value)
    show()
  }
  $('olderDay').onclick = () => move(1)
  $('newerDay').onclick = () => move(-1)
  $('viewGallery').onclick = () => setMode('gallery')
  $('viewDay').onclick = () => setMode('day')
  $('viewMonth').onclick = () => setMode('month')
  $('viewPhase').onclick = () => setMode('phase')
  function say(text, kind = '') {
    $('uploadMessage').textContent = text
    $('uploadMessage').className = kind
  }
  let previewURL = ''
  // Muestra la foto elegida dentro de la zona de selección antes de enviarla.
  function showChosen(file) {
    chosenFile = file
    if (previewURL) URL.revokeObjectURL(previewURL)
    previewURL = file ? URL.createObjectURL(file) : ''
    $('sharePreview').src = previewURL
    $('shareName').textContent = file ? file.name : ''
    $('dropEmpty').hidden = Boolean(file)
    $('dropChosen').hidden = $('discardPhoto').hidden = !file
    draw()
  }
  $('discardPhoto').onclick = () => {
    if (busy) return
    retry = null
    $('sharePhoto').value = ''
    showChosen(null)
    say('')
  }
  $('sharePreview').onerror = () => {
    if ($('sharePreview').getAttribute('src'))
      $('sharePreview').removeAttribute('src')
  }
  $('sharePhoto').onchange = () => chooseFiles([...$('sharePhoto').files])
  async function chooseFiles(files) {
    retry = null
    say('')
    if (!admin) {
      showChosen(files[0])
      return
    }
    // Administrador: las fotos se acumulan en una lista, cada una con su fecha.
    $('photoUpload').reset()
    batch = batch.filter((i) => i.status !== 'done')
    const room = Math.max(0, 30 - batch.length)
    for (const file of files.slice(0, room)) {
      const found = await photoDate(file, madridDay())
      batch.push({
        file,
        id: crypto.randomUUID(),
        url: URL.createObjectURL(file),
        date: found?.date ?? '',
        source: found?.source ?? 'none',
        status: '',
        message: '',
      })
    }
    if (files.length > room)
      say('Se pueden preparar hasta 30 fotos a la vez.', 'error')
    drawBatch()
  }
  // Cuántas fotos tendría ya un día contando las anteriores de la lista.
  function used(date, before) {
    return (
      rows.filter((r) => r.taken === date).length +
      batch
        .slice(0, before)
        .filter((i) => i.date === date && i.status !== 'done').length
    )
  }
  function hint(item, n) {
    if (item.status === 'done' || item.status === 'error') return item.message
    if (!item.date) return 'La foto no tiene fecha: elígela.'
    if (used(item.date, n) >= 3)
      return 'El ' + day(item.date) + ' ya tiene 3 fotos: elige otra fecha.'
    const origin = {
      camera: 'Fecha tomada de la foto',
      file: 'Fecha del archivo, compruébala',
    }[item.source]
    return (
      (origin ? origin + '. ' : '') + 'Irá al álbum del ' + day(item.date) + '.'
    )
  }
  function drawBatch() {
    const list = $('shareBatch')
    list.replaceChildren()
    list.hidden = !admin || !batch.length
    batch.forEach((item, n) => {
      const li = el('li', '', item.status),
        img = el('img'),
        info = el('div'),
        label = el('label', 'Fecha '),
        input = el('input'),
        remove = el('button', 'Quitar')
      img.src = item.url
      img.alt = ''
      input.type = 'date'
      input.min = '2020-01-01'
      input.max = madridDay()
      input.value = item.date
      input.disabled = busy || item.status === 'done'
      input.onchange = () => {
        item.date = input.value
        item.source = 'manual'
        if (item.status === 'error') item.status = ''
        drawBatch()
      }
      label.append(input)
      remove.type = 'button'
      remove.disabled = busy
      remove.setAttribute('aria-label', 'Quitar ' + item.file.name)
      remove.onclick = () => {
        URL.revokeObjectURL(item.url)
        batch.splice(n, 1)
        drawBatch()
      }
      info.append(
        el('strong', item.file.name),
        label,
        el('small', hint(item, n), 'batchHint'),
      )
      li.append(img, info, remove)
      list.append(li)
    })
    draw()
  }
  async function publishBatch() {
    const todo = batch.filter((i) => i.status !== 'done' && i.date)
    let ok = 0,
      last = ''
    for (const [k, item] of todo.entries()) {
      say('Publicando ' + (k + 1) + ' de ' + todo.length + '…')
      try {
        item.blob ??= await optimize(item.file)
        const path = await addPhotoOn(db, item.blob, item.id, item.date)
        item.status = 'done'
        last = path.slice(0, 10)
        item.message = 'Publicada en el álbum del ' + day(last) + '.'
        ok++
      } catch (err) {
        item.status = 'error'
        item.message = err.message
      }
      drawBatch()
    }
    if (last) {
      selected = last
      mode = 'day'
    }
    // La confirmación corresponde al día seleccionado y al índice ya actualizado.
    await refresh()
    const all = ok === todo.length
    say(
      all
        ? ok === 1
          ? 'Foto publicada en el álbum del ' + day(last) + '.'
          : 'Publicadas ' + ok + ' fotos.'
        : 'Publicadas ' +
            ok +
            ' de ' +
            todo.length +
            '. Revisa las que quedan en la lista.',
      all ? 'ok' : 'error',
    )
  }
  const zone = $('dropzone')
  zone.ondragenter = zone.ondragover = (e) => {
    if ($('sharePhoto').disabled) return
    e.preventDefault()
    zone.classList.add('over')
  }
  zone.ondragleave = () => zone.classList.remove('over')
  zone.ondrop = (e) => {
    zone.classList.remove('over')
    if ($('sharePhoto').disabled || !e.dataTransfer?.files.length) return
    e.preventDefault()
    $('sharePhoto').files = e.dataTransfer.files
    $('sharePhoto').dispatchEvent(new Event('change'))
  }
  $('photoUpload').onsubmit = async (e) => {
    e.preventDefault()
    if (admin) {
      if (busy || !available) return
      busy = true
      drawBatch()
      try {
        await publishBatch()
      } finally {
        busy = false
        // Las publicadas salen de la lista; las que fallaron se quedan.
        for (const item of batch)
          if (item.status === 'done') URL.revokeObjectURL(item.url)
        batch = batch.filter((i) => i.status !== 'done')
        drawBatch()
      }
      return
    }
    const file = chosenFile
    if (busy || !file || !available) return
    busy = true
    draw()
    try {
      retry ??= { id: crypto.randomUUID() }
      say('Preparando la foto…')
      retry.blob ??= await optimize(file)
      say('Enviando…')
      const path = await addPhoto(db, retry.blob, retry.id)
      if (path !== 'pendiente') {
        selected = path.slice(0, 10)
        mode = 'day'
      }
      retry = null
      $('photoUpload').reset()
      showChosen(null)
      if (path === 'pendiente')
        say(
          'Foto enviada. Se publicará cuando la revise el administrador.',
          'ok',
        )
      else say('Foto publicada en el álbum del ' + day(selected) + '.', 'ok')
    } catch (err) {
      say(err.message, 'error')
    } finally {
      busy = false
      await refresh()
    }
  }
  window.addEventListener('adrio-photos-changed', refresh)
  return {
    refresh,
    openMonth,
    setCoverTime: front.setTime,
    coverSnapshot: front.snapshot,
    openSeries: (mode, button, frames, title) =>
      archive.open(mode, null, button, frames, {
        title,
        personal: true,
        play: mode === 'time',
      }),
    closeHomeSeries: archive.closeHomeSeries,
    openPhasePhoto: (row, button, related, mode = 'single', options) =>
      archive.open(mode, row, button, related, options),
    monthSample(month) {
      const matches = rows.filter((r) => r.taken.startsWith(month + '-'))
      if (!matches.length) return null
      const photo = matches[0]
      return {
        id: cacheKey(photo),
        count: matches.length,
        load: () => thumbnail(photo),
      }
    },
    thumbnail,
    openPhoto: (row, button) => archive.open('single', row, button),
    inPhase,
    openDay: choose,
    followLink,
    rows: () => rows,
    ready: () => available,
    modern: () => !!manifest,
    source,
    dates,
    latestPublication: (madrid) => {
      const latest = rows.reduce((recent, row) => {
        const date = row.published_at ? Date.parse(row.published_at) : 0
        return Math.max(recent, date)
      }, 0)
      const legacy = rows.find((row) => !row.published_at)?.taken
      return latest
        ? [legacy, madrid(latest)].filter(Boolean).sort().at(-1)
        : legacy
    },
    updateSchedule(now) {
      const state = schedule()
      front.updatePlan(state, now)
      const next = state.plans.pesimista
      if (previousPlan === next) return
      previousPlan = next
      if (mode === 'phase' || admin) show()
    },
    phaseCount: (i) => rows.filter((r) => inPhase(r, i)).length,
    showPhase: (i) => setMode('phase', i, true),
    setAdmin(value) {
      if (admin === value) return
      admin = value
      camera.close()
      $('sharePhoto').value = ''
      archive.updateAdmin()
      for (const item of batch) URL.revokeObjectURL(item.url)
      batch = []
      showChosen(null)
      drawBatch()
    },
  }
}

// Comentarios del administrador. Se muestran mezclados con las observaciones
// en un único diario ordenado por fecha (ver diary.js).
export function comments(db, changed = () => {}) {
  let items = [],
    admin = false,
    available = false,
    busy = false
  function node(item) {
    const row = el('article', '', 'siteComment'),
      meta = el('div', '', 'entryMeta')
    row.id = 'comentario-' + item.id
    meta.append(el('time', day(item.posted_on)))
    row.append(meta, el('p', item.body))
    if (admin) {
      const b = el('button', 'Eliminar')
      b.onclick = async () => {
        if (!confirm('¿Eliminar este comentario del diario?')) return
        b.disabled = true
        const { error } = await db
          .from('adrio_comments')
          .delete()
          .eq('id', item.id)
          .select('id')
          .single()
        if (error)
          $('commentMessage').textContent = 'No se pudo eliminar el comentario.'
        await refresh()
      }
      row.append(b)
    }
    return row
  }
  function draw() {
    $('commentForm').hidden = !admin || !available
    changed()
  }
  async function refresh() {
    try {
      const next = await pages(() =>
        db
          .from('adrio_comments')
          .select('id,posted_on,body,created_at')
          .order('posted_on', { ascending: false })
          .order('created_at', { ascending: false })
          .order('id'),
      )
      if (available && JSON.stringify(items) === JSON.stringify(next)) return
      items = next
      available = true
    } catch {
      available = false
    }
    draw()
  }
  $('commentDate').value = madridDay()
  $('commentForm').onsubmit = async (e) => {
    e.preventDefault()
    if (!admin || busy) return
    busy = true
    $('postComment').disabled = true
    try {
      const { error } = await db.from('adrio_comments').insert({
        posted_on: $('commentDate').value,
        body: $('commentText').value.trim(),
      })
      if (error) throw error
      $('commentText').value = ''
      $('commentMessage').textContent = 'Comentario publicado.'
      await refresh()
    } catch {
      $('commentMessage').textContent = 'No se pudo publicar el comentario.'
    } finally {
      busy = false
      $('postComment').disabled = false
    }
  }
  return {
    refresh,
    ready: () => available,
    items: () => (available ? items : []),
    latest: () =>
      items.reduce((a, c) => (c.created_at > a ? c.created_at : a), ''),
    node,
    setAdmin(v) {
      if (admin !== v) {
        admin = v
        draw()
      }
    },
  }
}
