import { day, descriptions } from './phases.js'
import { building } from './building.js?v=3.4.1'

const $ = (id) => document.getElementById(id)
// Los intervalos son [inicio, fin). En los solapes manda la fase activa más avanzada.
export function plannedPhase(state, now) {
  const plan = state.plans.pesimista
  const active = plan.findLastIndex((p) => p.s <= now && now < p.s + p.d)
  if (active >= 0) return { index: active, label: 'Hoy · Previsión realista' }
  const last = plan.findLastIndex((p) => p.s <= now)
  if (last < 0) return { index: 0, label: 'Próxima fase · Realista' }
  return {
    index: last,
    label:
      last === plan.length - 1
        ? 'Fin del plan realista'
        : 'Entre fases · Realista',
  }
}

export function cover(source, archive, key, chooseDay, openPhase) {
  const fig = $('coverFig'),
    link = $('coverLink'),
    toggle = $('switchCover'),
    sketch = $('building')
  const illustrate = building(sketch)
  let photos = [],
    index = 0,
    forecast,
    phase,
    request = 0,
    current = null,
    drawing = true
  function caption(label, text, action) {
    $('coverLabel').textContent = label
    $('coverCaption').textContent = text
    $('coverCaption').setAttribute(
      'aria-label',
      (drawing ? 'Ver fase' : 'Ver día en el álbum') + ' · ' + text,
    )
    link.setAttribute('aria-label', action + ' · ' + text)
    const exploring = drawing && phase !== forecast.index
    $('coverToday').hidden = !exploring
    $('coverLabel').hidden = exploring
    toggle.querySelector('span').textContent = drawing
      ? 'Ver fotos'
      : 'Ver edificio'
    fig.classList.toggle('withPhoto', !drawing)
    sketch.style.display = drawing ? '' : 'none'
    $('coverPhoto').hidden = drawing
    $('coverPrev').hidden = $('coverNext').hidden =
      !drawing && photos.length < 2
    $('coverFilm').hidden = photos.length < 2
    toggle.hidden = !photos.length
    fig.removeAttribute('aria-busy')
  }
  function showDrawing(assemble = false, failed = false) {
    request++
    link.querySelectorAll('img:not(#coverPhoto)').forEach((img) => img.remove())
    drawing = true
    current = null
    caption(
      failed ? 'Foto no disponible' : forecast.label,
      phase + 1 + ' / 7 · ' + descriptions[phase][1],
      'Ver fase',
    )
    illustrate(phase, assemble)
  }
  async function showPhoto() {
    const seq = ++request,
      row = photos[index]
    fig.setAttribute('aria-busy', 'true')
    try {
      const img = new Image()
      img.src = await source(row)
      await img.decode()
      if (seq !== request) return
      img.id = 'coverPhoto'
      img.alt = ''
      const old = $('coverPhoto')
      old.replaceWith(img)
      describePhoto(row)
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        if (!old.hidden) {
          old.removeAttribute('id')
          link.prepend(old)
          const fade = old.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 380,
          })
          fade.onfinish = () => old.remove()
        }
        img.animate(
          [
            { opacity: 0, transform: 'scale(1.045)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          { duration: 480, easing: 'ease-out' },
        )
      }
    } catch {
      if (seq === request) {
        phase = forecast.index
        showDrawing(true, true)
      }
    }
  }
  function describePhoto(row) {
    current = row
    drawing = false
    caption(
      'Foto ' + (photos.length - index) + ' / ' + photos.length,
      day(row.taken),
      'Ampliar foto',
    )
  }
  function step(dir) {
    if (drawing) {
      phase = (phase + dir + descriptions.length) % descriptions.length
      showDrawing()
    } else if (photos.length > 1) {
      index = (index - dir + photos.length) % photos.length
      showPhoto()
    }
  }
  $('coverPrev').onclick = () => step(-1)
  $('coverNext').onclick = () => step(1)
  function backToToday() {
    phase = forecast.index
    showDrawing(true)
  }
  $('coverToday').onclick = () => {
    backToToday()
    $('coverCaption').focus({ preventScroll: true })
  }
  toggle.onclick = () => (drawing ? showPhoto() : backToToday())
  $('coverFilm').onclick = () => $('openTimeline').click()
  $('coverCaption').onclick = () => {
    if (current) chooseDay(current.taken, true)
    else openPhase(phase)
  }
  link.onclick = () => {
    if (current) archive.open('single', current)
    else openPhase(phase)
  }
  fig.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      step(e.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  let touch
  link.addEventListener(
    'touchstart',
    (e) => {
      touch = e.touches.length === 1 ? e.touches[0] : null
    },
    { passive: true },
  )
  link.addEventListener(
    'touchend',
    (e) => {
      if (!touch) return
      const end = e.changedTouches[0],
        dx = end.clientX - touch.clientX
      if (
        Math.abs(dx) > 44 &&
        Math.abs(dx) > Math.abs(end.clientY - touch.clientY) * 1.5
      ) {
        e.preventDefault()
        step(dx < 0 ? 1 : -1)
      }
      touch = null
    },
    { passive: false },
  )
  function updatePlan(state, now) {
    const next = plannedPhase(state, now)
    if (next.index === forecast?.index && next.label === forecast.label) return
    const initial = !forecast
    forecast = next
    phase = next.index
    if (drawing) showDrawing(initial)
  }
  function updatePhotos(rows) {
    const latest = photos[0] && key(photos[0]),
      selected = photos[index] && key(photos[index])
    photos = [...rows].sort(
      (a, b) => b.taken.localeCompare(a.taken) || b.slot - a.slot,
    )
    if (!photos.length) {
      index = 0
      $('coverPhoto').removeAttribute('src')
      if (!drawing || fig.hasAttribute('aria-busy')) backToToday()
      toggle.hidden = $('coverFilm').hidden = true
      return
    }
    const previous = photos.findIndex((r) => key(r) === selected)
    index = previous < 0 || latest !== key(photos[0]) ? 0 : previous
    // Mantener el esquema o la foto elegidos al refrescar permisos y etiquetas.
    toggle.hidden = false
    $('coverFilm').hidden = photos.length < 2
    if (drawing && !fig.hasAttribute('aria-busy')) return
    if (current && key(current) === key(photos[index])) {
      request++
      return describePhoto(photos[index])
    }
    if (current && !photos.some((r) => key(r) === key(current))) showDrawing()
    showPhoto()
  }
  return { updatePhotos, updatePlan }
}
