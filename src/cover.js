import { day } from './phases.js'
import { simulation } from './simulation.js?v=4.8.0'

const $ = (id) => document.getElementById(id)
export function cover(source, archive, key, chooseDay, openPhase, openMonth) {
  const fig = $('coverFig'),
    link = $('coverLink'),
    toggle = $('switchCover')
  const model = simulation(openPhase, openMonth)
  let photos = [],
    index = 0,
    request = 0,
    current = null,
    drawing = true
  function setMode(isDrawing) {
    drawing = isDrawing
    fig.classList.toggle('withPhoto', !drawing)
    $('coverPhoto').hidden = drawing
    $('coverPrev').hidden = $('coverNext').hidden =
      !drawing && photos.length < 2
    toggle.querySelector('span').textContent = drawing
      ? 'Ver fotos'
      : 'Ver edificio'
    fig.removeAttribute('aria-busy')
    model.setVisible(drawing)
  }
  function showDrawing() {
    request++
    link.querySelectorAll('img:not(#coverPhoto)').forEach((img) => img.remove())
    current = null
    setMode(true)
  }
  async function showPhoto() {
    model.pause()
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
        showDrawing()
        $('coverLabel').textContent = 'Foto no disponible'
      }
    }
  }
  function describePhoto(row) {
    current = row
    setMode(false)
    $('coverLabel').textContent =
      'Foto ' + (photos.length - index) + ' / ' + photos.length
    $('coverNumber').textContent = ''
    $('coverWindow').textContent = ''
    $('coverExplanation').textContent =
      'Pulsa la foto para ampliarla o la fecha para abrir ese día en el álbum.'
    $('pagerText').textContent =
      photos.length > 1 ? 'Cambiar foto' : 'Foto del álbum'
    const text = day(row.taken)
    $('coverCaption').textContent = text
    $('coverCaption').setAttribute(
      'aria-label',
      'Ver día en el álbum · ' + text,
    )
    $('concurrent').replaceChildren()
    link.setAttribute('aria-label', 'Ampliar foto · ' + text)
  }
  function step(dir) {
    if (drawing) {
      model.step(dir)
    } else if (photos.length > 1) {
      index = (index - dir + photos.length) % photos.length
      showPhoto()
    }
  }
  $('coverPrev').onclick = () => step(-1)
  $('coverNext').onclick = () => step(1)
  toggle.onclick = () => (drawing ? showPhoto() : showDrawing())
  $('coverFilm').onclick = () => {
    model.pause()
    $('openTimeline').click()
  }
  $('coverCaption').onclick = () =>
    current ? chooseDay(current.taken, true) : model.inspect()
  let drag,
    ignoreClick = false
  link.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    ignoreClick = false
    drag = {
      id: e.pointerId,
      x: e.clientX,
      angle: model.angle(),
      layer: e.target.closest('[data-layer]')?.dataset.layer,
    }
    link.setPointerCapture(e.pointerId)
  }
  link.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return
    const dx = e.clientX - drag.x
    if (Math.abs(dx) > 6) ignoreClick = true
    if (drawing && ignoreClick) model.rotate(drag.angle + dx * 0.32)
  }
  link.onpointerup = (e) => {
    if (e.pointerId !== drag?.id) return
    const dx = e.clientX - drag.x
    if (!drawing && Math.abs(dx) > 44) {
      ignoreClick = true
      step(dx < 0 ? 1 : -1)
    }
    drag.id = null
  }
  link.onpointercancel = () => {
    drag = null
    ignoreClick = true
  }
  link.ondragstart = () => false
  link.onclick = (e) => {
    if (e.detail && ignoreClick) return
    if (current) archive.open('single', current)
    else
      model.inspect(
        e.detail && drag?.layer !== undefined ? Number(drag.layer) : undefined,
      )
  }
  $('turnBuilding').onclick = () =>
    model.rotate(model.angle() >= 65 ? 20 : model.angle() + 25)
  fig.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      const dir = e.key === 'ArrowLeft' ? -1 : 1
      if (drawing && (e.target === link || e.target === $('turnBuilding')))
        model.rotate(model.angle() + dir * 8)
      else step(dir)
    }
  }
  function updatePhotos(rows) {
    model.updatePhotos(rows)
    const latest = photos[0] && key(photos[0]),
      selected = photos[index] && key(photos[index])
    photos = [...rows].sort(
      (a, b) => b.taken.localeCompare(a.taken) || b.slot - a.slot,
    )
    if (!photos.length) {
      index = 0
      $('coverPhoto').removeAttribute('src')
      if (!drawing || fig.hasAttribute('aria-busy')) showDrawing()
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
  return {
    snapshot: model.snapshot,
    updatePhotos,
    updatePlan: model.updatePlan,
    setTime: model.setTime,
  }
}
