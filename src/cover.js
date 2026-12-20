import { day, descriptions } from './phases.js'
import { building } from './building.js?v=3.4.0'

const $ = (id) => document.getElementById(id)
export function cover(source, archive, key, chooseDay) {
  const fig = $('coverFig'),
    link = $('coverLink'),
    toggle = $('switchCover'),
    sketch = $('building')
  const illustrate = building(sketch)
  let photos = [],
    index = 0,
    phase = descriptions.length - 1,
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
    toggle.querySelector('span').textContent = drawing
      ? 'Volver a fotos'
      : 'Explorar fases'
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
      failed
        ? 'Foto no disponible · Esquema orientativo'
        : 'Esquema orientativo',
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
      if (seq === request) showDrawing(true, true)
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
  toggle.onclick = () => (drawing ? showPhoto() : showDrawing(true))
  $('coverFilm').onclick = () => $('openTimeline').click()
  $('coverCaption').onclick = () => {
    if (current) chooseDay(current.taken, true)
    else $('countBar').children[phase]?.click()
  }
  link.onclick = () => {
    if (current) archive.open('single', current)
    else $('countBar').children[phase]?.click()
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
  showDrawing(true)
  return (rows) => {
    const latest = photos[0] && key(photos[0]),
      selected = photos[index] && key(photos[index])
    photos = [...rows].sort(
      (a, b) => b.taken.localeCompare(a.taken) || b.slot - a.slot,
    )
    if (!photos.length) {
      index = 0
      $('coverPhoto').removeAttribute('src')
      showDrawing()
      return
    }
    const previous = photos.findIndex((r) => key(r) === selected)
    index = previous < 0 || latest !== key(photos[0]) ? 0 : previous
    // Mantener el esquema o la foto elegidos al refrescar permisos y etiquetas.
    if (drawing && latest && !fig.hasAttribute('aria-busy'))
      return showDrawing()
    if (current && key(current) === key(photos[index])) {
      request++
      return describePhoto(photos[index])
    }
    if (current && !photos.some((r) => key(r) === key(current))) showDrawing()
    showPhoto()
  }
}
