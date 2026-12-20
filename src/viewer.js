import { zones } from './zones.js?v=4.6.1'
import { day, descriptions } from './phases.js'
import { phases, today, delivery } from './schedule.js'
import { building } from './building.js?v=4.6.1'
import { constructionAt } from './simulation.js?v=4.6.1'
import { element as el } from './chart.js?v=4.6.1'

const $ = (id) => document.getElementById(id)
import { angles, elapsed } from './series.js?v=4.6.1'
export { angles }
const short = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeZone: 'Europe/Madrid',
})
const dateLabel = (row) => short.format(new Date(row.taken + 'T12:00Z'))
const label = (row) => dateLabel(row) + ' · ' + row.slot
const order = (a, b) => a.taken.localeCompare(b.taken) || a.slot - b.slot

export async function shareAlbum(params, status) {
  const url = new URL(location.pathname, location.origin)
  for (const [key, value] of Object.entries(params))
    url.searchParams.set(key, value)
  url.hash = 'album'
  status.textContent = ''
  try {
    if (navigator.share)
      await navigator.share({
        title: 'Adrio III · Fotos de la obra',
        url: url.href,
      })
    else {
      await navigator.clipboard.writeText(url.href)
      status.textContent = 'Enlace copiado.'
    }
  } catch (e) {
    if (e.name !== 'AbortError')
      status.textContent = 'No se ha podido compartir el enlace.'
  }
}

// El índice llega ordenado por fecha de captura y plaza. No inferir ángulos sin etiqueta.
export function pairAngle(rows, preferred) {
  const first = new Map(),
    candidates = new Set()
  for (const row of rows) {
    const key = row.perspective
    if (!key) continue
    if (!first.has(key)) first.set(key, row.taken)
    if (first.get(key) !== row.taken) candidates.add(key)
  }
  if (candidates.has(preferred)) return preferred
  return (
    rows.findLast((row) => candidates.has(row.perspective))?.perspective || ''
  )
}

export function asPhotographed(state, row) {
  const t = today(new Date(row.taken + 'T12:00:00Z'))
  const plan = state.plans.pesimista
  const { active, progress } = constructionAt(state, t)
  const expected = active.length
    ? active.map((i) => descriptions[i][1]).join(' + ')
    : t < plan[0].s
      ? 'Antes del inicio previsto'
      : t >= delivery(plan)
        ? 'Fin previsto'
        : 'Entre fases'
  const assigned = phases.findIndex(([id]) => id === row.phase_id)
  return {
    expected,
    progress,
    caption:
      assigned >= 0
        ? descriptions[assigned][1]
        : active.length
          ? 'Previsión · ' + expected
          : expected,
  }
}

export function viewer({
  source,
  photos,
  thumbnail,
  schedule,
  admin,
  saveTag,
  saveZone,
  canMove,
  movePhoto,
}) {
  const dialog = $('viewer'),
    stage = $('stage'),
    main = $('framePhoto'),
    overlay = $('overlayPhoto')
  const shell = dialog.querySelector('.viewerShell')
  const angle = $('angle'),
    before = $('beforePhoto'),
    after = $('afterPhoto')
  const from = $('fromDate'),
    to = $('toDate'),
    tag = $('tagPhoto')
  const status = $('viewerStatus')
  let mode,
    all = [],
    rows = [],
    index = 0,
    seq = 0,
    timer,
    playing = false,
    loading = false
  const strip = $('filmstrip')
  const motion = matchMedia('(prefers-reduced-motion:no-preference)')
  let model,
    origin,
    seriesTitle = '',
    scoped = false,
    personal = false
  const thumbs = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const button = entry.target
        if (!button.isConnected) continue
        const img = button.querySelector('img')
        button.inRange = entry.isIntersecting
        if (!button.inRange) {
          img.removeAttribute('src')
          continue
        }
        thumbnail(button.row).then(
          (src) => {
            if (button.isConnected && button.inRange) img.src = src
          },
          () => {},
        ) // La fecha sigue siendo un control útil si falta la miniatura.
      }
    },
    { root: strip, rootMargin: '0px 120px' },
  )
  function buildStrip() {
    thumbs.disconnect()
    strip.replaceChildren()
    strip.hidden = mode === 'pair' || rows.length < 2
    if (strip.hidden) return
    const frag = document.createDocumentFragment()
    rows.forEach((row, n) => {
      const button = el('button')
      button.type = 'button'
      button.tabIndex = -1
      button.row = row
      button.setAttribute(
        'aria-label',
        'Ver foto del ' + day(row.taken) + ', plaza ' + row.slot,
      )
      const img = el('img')
      img.alt = ''
      button.append(img, el('span', dateLabel(row)))
      button.onclick = () => {
        pause()
        show(n)
      }
      frag.append(button)
      thumbs.observe(button)
    })
    strip.append(frag)
  }
  function markFrame() {
    if (strip.hidden) return
    const previous = strip.querySelector('[aria-current]')
    if (previous) {
      previous.removeAttribute('aria-current')
      previous.tabIndex = -1
    }
    const button = strip.children[index]
    button.setAttribute('aria-current', 'true')
    button.tabIndex = 0
    if (strip.contains(document.activeElement))
      button.focus({ preventScroll: true })
    strip.scrollTo({
      left: button.offsetLeft + (button.offsetWidth - strip.clientWidth) / 2,
      behavior: previous && motion.matches && !playing ? 'smooth' : 'instant',
    })
  }
  function annotate(row) {
    const { expected, progress, caption } = asPhotographed(schedule(), row)
    const time = $('frameDate')
    time.dateTime = row.taken
    time.replaceChildren(
      el('b', dateLabel(row)),
      el(
        'span',
        mode === 'plan'
          ? 'Fotografía de obra'
          : mode === 'time'
            ? 'Plan realista · ' + expected
            : caption,
      ),
    )
    if (mode === 'plan') {
      model ??= building($('plannedFrame').querySelector('svg'))
      model.render(progress, false, false)
      $('plannedPhase').textContent = expected
    }
  }
  function revealFrame(start) {
    if (!motion.matches || mode === 'pair') return
    const dest = main.getBoundingClientRect()
    const from =
      start && dest.width && dest.height
        ? {
            transform:
              'translate(' +
              (start.x + start.width / 2 - dest.x - dest.width / 2) +
              'px,' +
              (start.y + start.height / 2 - dest.y - dest.height / 2) +
              'px) scale(' +
              Math.min(
                1,
                start.width / dest.width,
                start.height / dest.height,
              ) +
              ')',
            opacity: 0.6,
          }
        : { opacity: 0.64 }
    main.animate([from, { opacity: 1, transform: main.style.transform }], {
      duration: start ? 320 : 170,
      easing: 'cubic-bezier(.2,.7,.2,1)',
    })
  }
  const pointers = new Map()
  let zoom = 1,
    x = 0,
    y = 0,
    gesture
  for (const select of [angle, tag]) {
    select.add(new Option(select === angle ? 'Todas' : 'Sin asignar', ''))
    for (const [id, title] of angles) select.add(new Option(title, id))
  }
  function transform(z = 1, dx = 0, dy = 0) {
    zoom = Math.min(5, Math.max(1, z))
    const limit = (v, d) =>
      Math.min((d * (zoom - 1)) / 2, Math.max((-d * (zoom - 1)) / 2, v))
    x = limit(dx, stage.clientWidth)
    y = limit(dy, stage.clientHeight)
    main.style.transform =
      'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')'
    $('zoomReset').textContent = Math.round(zoom * 100) + '%'
    $('zoomOut').disabled = zoom === 1
    $('zoomIn').disabled = zoom === 5
  }
  function slide() {
    stage.style.setProperty('--split', $('reveal').value + '%')
    $('reveal').setAttribute(
      'aria-valuetext',
      $('reveal').value +
        ' % antes, ' +
        (100 - $('reveal').value) +
        ' % después',
    )
  }
  $('reveal').oninput = slide
  function pause() {
    clearTimeout(timer)
    playing = false
    $('play').textContent = '▶ Reproducir'
  }
  function tick() {
    clearTimeout(timer)
    if (!playing || loading) return
    if (index >= rows.length - 1) return pause()
    timer = setTimeout(() => show(index + 1), Number($('speed').value))
  }
  function toggle() {
    if (playing) return pause()
    if (rows.length < 2 || mode !== 'time') return
    playing = true
    $('play').textContent = 'Ⅱ Pausar'
    if (index === rows.length - 1) show(0)
    else tick()
  }
  const zoneTag = $('zoneTag'),
    zoneNote = $('zoneNote')
  zoneTag.add(new Option('Usar la perspectiva si coincide', ''))
  for (const [id, label] of zones) zoneTag.add(new Option(label, id))
  $('saveZone').onclick = async () => {
    const row = rows[index],
      zone = zoneTag.value || null,
      note = zoneNote.value.trim() || null
    if (!admin() || !row || mode !== 'single') return
    const button = $('saveZone')
    button.disabled = zoneTag.disabled = zoneNote.disabled = true
    try {
      await saveZone(row, zone, note)
      row.zone_id = zone
      row.zone_note = note
      if (dialog.open && rows[index] === row) {
        status.textContent = 'Mapa actualizado.'
        $('zoneEdit').open = false
      }
    } catch {
      if (dialog.open && rows[index] === row)
        status.textContent = 'No se pudo guardar la zona. Actualiza el álbum.'
    } finally {
      button.disabled = zoneTag.disabled = zoneNote.disabled = false
    }
  }
  function setTag() {
    const row = rows[index]
    $('tagTools').hidden = !(
      admin() &&
      mode === 'single' &&
      row &&
      'perspective' in row &&
      row.photo_version
    )
    tag.value = row?.perspective || ''
    $('zoneEdit').hidden = $('tagTools').hidden || !('zone_id' in row)
    $('zoneEdit').open = false
    zoneTag.value = row?.zone_id || ''
    zoneNote.value = row?.zone_note || ''
    $('dateTools').hidden = !(
      admin() &&
      mode === 'single' &&
      row?.photo_version &&
      canMove()
    )
    $('moveDate').value = row?.taken || ''
    $('moveDate').max = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Europe/Madrid',
    }).format(new Date())
  }
  async function show(next) {
    const token = ++seq
    const start = origin
    origin = null
    clearTimeout(timer)
    index = Math.max(0, Math.min(next, rows.length - 1))
    markFrame()
    const pair = mode === 'pair',
      row = rows[index],
      other = pair ? rows[Number(after.value)] : null
    transform()
    setTag()
    status.textContent = ''
    $('prevPhoto').disabled = index === 0
    $('nextPhoto').disabled = index >= rows.length - 1
    $('play').disabled = rows.length < 2
    $('scrub').max = Math.max(0, rows.length - 1)
    $('scrub').value = index
    $('scrub').setAttribute(
      'aria-valuetext',
      row ? day(row.taken) : 'Sin fotos',
    )
    $('timeTicks').style.setProperty(
      '--played',
      (rows.length < 2 ? 0 : (100 * index) / (rows.length - 1)) + '%',
    )
    const context = $('seriesContext')
    context.textContent = [
      seriesTitle,
      pair && row && other && row !== other ? elapsed(row, other) : '',
    ]
      .filter(Boolean)
      .join(' · ')
    context.hidden = !context.textContent
    $('scrub').disabled = rows.length < 2
    $('position').textContent = rows.length
      ? index + 1 + ' / ' + rows.length
      : '0 / 0'
    const valid = row && (!pair || (other && other !== row))
    for (const id of ['divider', 'reveal', 'otherDate'])
      $(id).hidden = !pair || !valid
    $('shareImage').hidden = pair || !valid || !row.photo_version
    $('plannedFrame').hidden = true
    $('frameDate').hidden = !valid
    $('otherDate').textContent = ''
    if (!playing) $('frameDate').textContent = ''
    // Durante la reproducción mantener el último fotograma mientras llega el siguiente.
    const retain = playing && !main.hidden && main.hasAttribute('src')
    main.hidden = !retain
    overlay.hidden = true
    loading = false
    if (!valid) {
      pause()
      $('viewMessage').textContent = pair
        ? 'Selecciona dos fotos distintas. Prueba otra perspectiva.'
        : 'No hay fotos en este intervalo.'
      return
    }
    loading = true
    $('viewMessage').textContent = retain ? '' : 'Cargando…'
    try {
      const [a, b] = await Promise.all([
        source(row),
        other ? source(other) : null,
      ])
      if (token !== seq) return
      const frame = pair ? b : a
      await Promise.all(
        (pair ? [a, b] : [a]).map(async (src) => {
          const decoded = new Image()
          decoded.src = src
          await decoded.decode()
        }),
      )
      if (token !== seq) return
      main.src = frame
      main.alt = 'Obra del ' + day((other || row).taken)
      main.hidden = false
      if (pair) {
        overlay.src = a
        overlay.alt = 'Obra del ' + day(row.taken)
        overlay.hidden = false
        $('otherDate').textContent = 'Después · ' + dateLabel(other)
      }
      if (pair) {
        $('frameDate').dateTime = row.taken
        $('otherDate').dateTime = other.taken
        $('frameDate').textContent = 'Antes · ' + dateLabel(row)
      } else {
        $('plannedFrame').hidden = mode !== 'plan'
        annotate(row)
        revealFrame(start)
      }
      $('viewMessage').textContent = ''
    } catch {
      if (token !== seq) return
      $('viewMessage').textContent = 'Foto no disponible.'
      pause()
    } finally {
      if (token === seq) {
        loading = false
        tick()
      }
    }
  }
  function filter(target) {
    pause()
    rows = all.filter(
      (r) =>
        (!angle.value || r.perspective === angle.value) &&
        (mode !== 'time' ||
          ((!from.value || r.taken >= from.value) &&
            (!to.value || r.taken <= to.value))),
    )
    buildStrip()
    $('timeTicks').replaceChildren()
    if (mode === 'time' && rows.length > 1) {
      const step = Math.ceil((rows.length - 1) / 80)
      for (let i = 0; i < rows.length; i += step) {
        const tick = el('i')
        tick.style.left = (100 * i) / (rows.length - 1) + '%'
        $('timeTicks').append(tick)
      }
    }
    if (mode === 'pair') {
      for (const select of [before, after]) {
        select.replaceChildren(
          ...rows.map((r, i) => new Option(label(r), String(i))),
        )
        select.disabled = rows.length < 2
      }
      before.value = '0'
      after.value = String(rows.length - 1)
      $('reveal').value = 50
      slide()
      show(Number(before.value))
    } else show(Math.max(0, rows.indexOf(target)))
  }
  function switchTo(next, target = rows[index]) {
    if (next === 'pair' && !scoped)
      angle.value = pairAngle(all, angle.value || target?.perspective)
    mode = next
    dialog.dataset.mode = mode
    for (const key of ['single', 'pair', 'time', 'plan'])
      $(key === 'pair' ? 'dualView' : key + 'View').setAttribute(
        'aria-pressed',
        String(mode === key),
      )
    $('playback').hidden = mode !== 'time'
    $('zoomTools').hidden = mode !== 'single'
    $('steps').hidden = mode === 'pair'
    $('fillStage').hidden = mode !== 'pair'
    $('angleFilter').hidden =
      !!seriesTitle || !all.some((row) => row.perspective)
    $('viewOptions').hidden =
      (mode === 'single' || mode === 'plan') && $('angleFilter').hidden
    filter(mode === 'time' ? null : target)
  }
  function open(next, target, trigger, related, options = {}) {
    const parent = trigger?.closest('#buildingExplorer[open]')
    if (
      document.querySelector('dialog[open]:not(#buildingExplorer)') ||
      ($('buildingExplorer').open && !parent)
    )
      return
    personal = !!options.personal
    seriesTitle = options.title || ''
    scoped = !!(parent || seriesTitle)
    all = [...(scoped ? related : photos())].sort(order)
    if (!all.length) return
    origin = trigger?.getBoundingClientRect()
    angle.value = ''
    stage.classList.remove('fill')
    $('fillStage').setAttribute('aria-pressed', 'false')
    from.min = to.min = from.value = all[0].taken
    from.max = to.max = to.value = all.at(-1).taken
    $('dualView').disabled = $('timeView').disabled = all.length < 2
    dialog.showModal()
    switchTo(next, target)
    if (next === 'pair' && options.split != null) {
      $('reveal').value = options.split
      slide()
    }
    if (next === 'time' && options.play) toggle()
    shell.scrollTop = 0
    $('closeView').focus({ preventScroll: true })
  }
  $('singleView').onclick = () => switchTo('single')
  $('dualView').onclick = () => switchTo('pair')
  $('planView').onclick = () => switchTo('plan')
  $('timeView').onclick = () => switchTo('time')
  $('openCompare').onclick = () => open('pair')
  $('openTimeline').onclick = () => open('time')
  $('closeView').onclick = () => dialog.close()
  dialog.onclose = () => {
    if (dialog.open) return
    if (personal) {
      for (const field of [from, to]) {
        field.min = field.max = field.value = ''
      }
      for (const id of ['frameDate', 'otherDate', 'position'])
        $(id).replaceChildren()
      for (const id of ['frameDate', 'otherDate'])
        $(id).removeAttribute('datetime')
      $('scrub').removeAttribute('aria-valuetext')
      $('zoneTag').value =
        $('zoneNote').value =
        $('moveDate').value =
        tag.value =
          ''
      main.alt = overlay.alt = ''
    }
    personal = false
    pause()
    seq++
    pointers.clear()
    thumbs.disconnect()
    strip.replaceChildren()
    rows = all = []
    seriesTitle = ''
    $('seriesContext').textContent = ''
    $('timeTicks').replaceChildren()
    for (const select of [before, after]) select.replaceChildren()
    main.removeAttribute('src')
    overlay.removeAttribute('src')
    dialog.classList.remove('wide')
    if (document.fullscreenElement === shell)
      document.exitFullscreen().catch(() => {})
  }
  angle.onchange = from.onchange = to.onchange = () => filter()
  before.onchange = after.onchange = () => {
    if (+before.value > +after.value)
      [before.value, after.value] = [after.value, before.value]
    show(+before.value)
  }
  function step(n) {
    if (mode === 'pair') return
    pause()
    show(index + n)
  }
  $('play').onclick = toggle
  $('speed').onchange = tick
  $('scrub').oninput = () => {
    pause()
    show(+$('scrub').value)
  }
  $('prevPhoto').onclick = () => step(-1)
  $('nextPhoto').onclick = () => step(1)
  $('zoomIn').onclick = () => transform(zoom + 0.5, x, y)
  $('zoomOut').onclick = () => transform(zoom - 0.5, x, y)
  $('zoomReset').onclick = () => transform()
  $('fillStage').onclick = () => {
    $('fillStage').setAttribute(
      'aria-pressed',
      String(stage.classList.toggle('fill')),
    )
  }
  $('fullView').onclick = async () => {
    try {
      if (document.fullscreenElement === shell) await document.exitFullscreen()
      else if (shell.requestFullscreen && document.fullscreenEnabled)
        await shell.requestFullscreen()
      else dialog.classList.toggle('wide')
    } catch {
      dialog.classList.toggle('wide')
    }
  }
  $('shareImage').onclick = () => {
    pause()
    const row = rows[index]
    shareAlbum({ dia: row.taken, foto: row.photo_version }, status)
  }
  $('moveButton').onclick = async () => {
    const row = rows[index],
      date = $('moveDate').value
    if (
      !admin() ||
      !row ||
      !date ||
      date === row.taken ||
      !$('moveDate').reportValidity()
    )
      return
    if (
      !confirm(
        '¿Mover esta foto al ' +
          day(date) +
          '? Se actualizará también el enlace del diario.',
      )
    )
      return
    $('moveButton').disabled = true
    try {
      await movePhoto(row, date)
      dialog.close()
    } catch (e) {
      status.textContent = /tres fotos/.test(e.message)
        ? 'Ese día ya tiene tres fotos.'
        : 'No se pudo mover la foto. Actualiza el álbum.'
    } finally {
      $('moveButton').disabled = false
    }
  }
  tag.onchange = async () => {
    const row = rows[index],
      value = tag.value || null
    if (!admin() || !row) return
    tag.disabled = true
    try {
      await saveTag(row, value)
      row.perspective = value
      if (dialog.open && mode === 'single' && rows[index] === row) {
        angle.value = ''
        switchTo('single', row)
        status.textContent = 'Perspectiva guardada.'
      }
    } catch {
      if (dialog.open && rows[index] === row) {
        tag.value = row.perspective || ''
        status.textContent = 'No se pudo guardar. Vuelve a abrir la foto.'
      }
    } finally {
      tag.disabled = false
    }
  }
  dialog.onkeydown = (e) => {
    if (e.target.matches('input,select,textarea') || mode === 'pair') return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      step(e.key === 'ArrowRight' ? 1 : -1)
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  stage.ondblclick = () => {
    if (mode === 'single') transform(zoom === 1 ? 2 : 1)
  }
  const distance = () => {
    const [a, b] = pointers.values()
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }
  stage.onpointerdown = (e) => {
    if (mode === 'pair' || e.button !== 0) return
    stage.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    if (pointers.size === 1) gesture = { sx: e.clientX, sy: e.clientY, x, y }
    if (pointers.size === 2)
      gesture = { distance: Math.max(1, distance()), zoom, x, y }
  }
  stage.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, e)
    if (mode !== 'single') return
    if (pointers.size === 2 && gesture.distance)
      transform(
        (gesture.zoom * distance()) / gesture.distance,
        gesture.x,
        gesture.y,
      )
    else if (pointers.size === 1 && !gesture.distance && zoom > 1)
      transform(
        zoom,
        gesture.x + e.clientX - gesture.sx,
        gesture.y + e.clientY - gesture.sy,
      )
  }
  stage.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId) || gesture.distance || zoom > 1) return
    const dx = e.clientX - gesture.sx,
      dy = e.clientY - gesture.sy
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5)
      step(dx < 0 ? 1 : -1)
  }
  stage.onpointercancel = (e) => pointers.delete(e.pointerId)
  return {
    open,
    updateAdmin: setTag,
    closeHomeSeries() {
      if (!personal) return
      dialog.close()
      dialog.onclose()
    },
  }
}
