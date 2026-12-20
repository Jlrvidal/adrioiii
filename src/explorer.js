import { studio } from './studio.js?v=4.7.0'
import { storeyExplorer } from './floors.js?v=4.7.0'
import { photoMap } from './zones.js?v=4.7.0'
import { building } from './building.js?v=4.7.0'
import { constructionAt } from './simulation.js?v=4.7.0'
import { element as el } from './chart.js?v=4.7.0'
import { phases, format, today } from './schedule.js'
import { descriptions, day, icon } from './phases.js'

const $ = (id) => document.getElementById(id)
const allLayers = () => phases.map(() => true)
const clamp = (v, max) => Math.min(max, Math.max(-max, v))

// Las capas describen el sistema constructivo. El calendario es independiente
// de la selección de capas y de las fechas que el administrador esté editando.
export function layerProgress(view, selected, visible, snapshot) {
  if (view === 'phase' && snapshot) return snapshot.progress
  return phases.map((_, i) => {
    if (view === 'layers') return visible[i] ? 1 : null
    return view === 'exterior' ||
      view === 'aerial' ||
      view === 'map' ||
      i <= selected
      ? 1
      : null
  })
}

export function buildingExplorer(gallery, schedule, store, book) {
  const map = photoMap(gallery, book)
  const dialog = $('buildingExplorer'),
    stage = $('explorerStage'),
    svg = $('explorerModel')
  const panel = dialog.querySelector('.explorerPanel')
  const stageTitle = stage.getAttribute('aria-label')
  const tabs = [...$('explorerModes').children]
  let floors
  let scene, visible, selected, view, snapshot, initialAngle, zoom, dx, dy, drag
  let lastRows, lastAvailable, lastPhase
  const items = phases.map(([, title], i) => {
    const row = el('div', '', 'layerRow'),
      pick = el('button', '', 'chooseLayer'),
      toggle = el('input')
    pick.append(
      el('span', String(i + 1).padStart(2, '0')),
      icon(i),
      el('b', descriptions[i][1]),
    )
    pick.setAttribute('aria-label', title)
    pick.title = title
    pick.onclick = () => choose(i)
    toggle.type = 'checkbox'
    toggle.setAttribute('aria-label', 'Mostrar capa de ' + title)
    toggle.onchange = () => {
      visible[i] = toggle.checked
      if (toggle.checked) selected = i
      else if (i === selected) selected = visible.indexOf(true)
      render()
    }
    const label = el('label')
    label.append(toggle, $('layerEye').content.cloneNode(true))
    label.title = 'Mostrar u ocultar ' + title.toLowerCase()
    row.append(pick, label)
    $('explorerList').append(row)
    return { pick, toggle, label }
  })

  function photos() {
    const rows = gallery.rows(),
      available = gallery.ready()
    if (
      lastRows === rows &&
      lastAvailable === available &&
      lastPhase === selected
    )
      return
    lastRows = rows
    lastAvailable = available
    lastPhase = selected
    const list = $('explorerPhotos'),
      more = $('explorerAlbum')
    list.replaceChildren()
    const matches = rows.filter((row) => gallery.inPhase(row, selected))
    more.hidden = !matches.length
    more.textContent = 'Ver álbum (' + matches.length + ') ↗'
    $('explorerEmpty').textContent = matches.length
      ? ''
      : available
        ? 'Aún no hay fotos de esta fase.'
        : 'Álbum no disponible en este momento.'
    for (const row of matches.slice(0, 3)) {
      const button = el('button'),
        img = el('img'),
        date = day(row.taken)
      const kind = row.phase_id ? 'Asignada' : 'Por fecha'
      button.setAttribute(
        'aria-label',
        'Foto ' + row.slot + ' del ' + date + ' · ' + kind,
      )
      img.alt = ''
      button.append(
        img,
        el('span', row.taken.split('-').reverse().join('/')),
        el('small', kind),
      )
      button.onclick = () => gallery.openPhasePhoto(row, button, matches)
      list.append(button)
      gallery.thumbnail(row).then(
        (src) => {
          if (img.isConnected) img.src = src
        },
        () => {
          img.alt = 'Sin vista previa'
        },
      )
    }
  }

  function openZoneMap(id) {
    view = 'map'
    snapshot = null
    $('zoneSelect').value = id
    render()
    map.locate(id)
  }
  const orbital = studio(reset, openGarage, gallery, openZoneMap)
  const cameraAngle = () =>
    orbital.enabled()
      ? orbital.angle()
      : view === 'floors'
        ? floors.angle()
        : scene.angle()
  function camera() {
    dx = clamp(dx, ((zoom - 1) * stage.clientWidth) / 2)
    dy = clamp(dy, ((zoom - 1) * stage.clientHeight) / 2)
    if (orbital.enabled()) orbital.camera(zoom, dx, dy)
    const target = view === 'floors' ? $('storeyModel') : svg
    target.style.transform =
      'translate(' + dx + 'px,' + dy + 'px) scale(' + zoom + ')'
    $('cameraHome').textContent = Math.round(zoom * 100) + '%'
    $('lessZoom').disabled = zoom <= 1
    $('moreZoom').disabled = zoom >= 2.5
    $('spinLeft').disabled = !orbital.enabled() && cameraAngle() <= 20
    $('spinRight').disabled = !orbital.enabled() && cameraAngle() >= 70
    $('modelGesture').textContent =
      zoom > 1 ? 'Arrastra para desplazar' : 'Arrastra para girar'
  }
  function reset(animate = false) {
    zoom = 1
    dx = dy = 0
    if (orbital.enabled()) orbital.reset(animate === true)
    else if (view === 'floors') floors.move(36)
    else scene.rotate(view === 'exterior' ? 32 : 45)
    camera()
  }
  function rotate(amount) {
    if (orbital.enabled()) orbital.rotate(cameraAngle() + amount)
    else if (view === 'floors') floors.move(cameraAngle() + amount)
    else scene.rotate(cameraAngle() + amount)
    camera()
  }
  function magnify(step) {
    zoom = Math.max(1, Math.min(2.5, zoom + step))
    camera()
  }
  function choose(i, fromDrawing = false) {
    selected = i
    if (view === 'layers') visible[i] = true
    else if (view === 'phase' || !fromDrawing) {
      view = 'phase'
      snapshot = null
    }
    render()
  }
  function render(photoZone) {
    const mapping = view === 'map',
      layers = view === 'layers',
      outside = mapping || view === 'exterior' || view === 'aerial'
    const state = schedule(),
      p = state.plans.pesimista[selected]
    const count = visible.filter(Boolean).length
    const progress = layerProgress(view, selected, visible, snapshot)
    const changedView = dialog.dataset.view !== view
    dialog.dataset.view = view
    orbital.show(view === 'exterior')
    if (view === 'exterior' && photoZone) orbital.enterPhotos(photoZone)
    const byFloor = view === 'floors'
    for (const tab of tabs)
      tab.setAttribute('aria-pressed', String(tab.dataset.view === view))
    $('storeyPanel').hidden = !byFloor
    $('zonePins').hidden = $('zonePanel').hidden = !mapping
    if (byFloor) {
      floors ??= storeyExplorer(gallery, (zone, plan) => {
        view = 'map'
        render()
        map.locate(zone, plan)
      })
      stage.tabIndex = 0
      stage.setAttribute(
        'aria-label',
        'Edificio por plantas. Usa las flechas arriba y abajo para cambiar de planta, e izquierda y derecha para girar.',
      )
      panel.scrollTop = 0
      floors.enter()
      reset()
      return
    }
    floors?.leave()
    scene.render(progress, false, false, outside, mapping || view === 'aerial')
    if (layers && !visible[1])
      svg.querySelector('.garageDepth').style.display = 'none'
    stage.tabIndex = mapping ? -1 : 0
    stage.setAttribute(
      'aria-label',
      mapping ? 'Mapa de fotografías por zona' : stageTitle,
    )
    if (changedView) panel.scrollTop = 0
    if (changedView) reset()
    if (
      changedView &&
      window.matchMedia('(prefers-reduced-motion:no-preference)').matches
    )
      svg.animate([{ opacity: 0.42 }, { opacity: 1 }], {
        duration: 240,
        easing: 'ease-out',
      })
    if (initialAngle != null) {
      scene.rotate(initialAngle)
      initialAngle = null
      camera()
    }
    for (const g of svg.querySelectorAll('[data-layer]')) {
      const i = Number(g.dataset.layer)
      // La escena normal siempre incluye la excavación. Aquí se puede retirar.
      if (layers) g.style.display = visible[i] ? '' : 'none'
      g.classList.toggle('chosenLayer', i === selected)
    }
    for (const [i, { pick, toggle, label }] of items.entries()) {
      pick.setAttribute('aria-pressed', String(i === selected))
      label.hidden = !layers
      toggle.checked = visible[i]
      toggle.disabled = count === 1 && visible[i]
    }
    $('layerHeading').textContent = layers
      ? 'Capas visibles · ' + count + '/7'
      : 'Fases de obra'
    $('restoreLayers').hidden = !layers
    $('restoreLayers').disabled = count === phases.length
    $('explorerToday').hidden = layers
    $('isolateLayer').hidden = layers && count === 1
    $('isolateLayer').textContent = 'Aislar esta capa'
    if (!orbital.enabled())
      $('modelState').textContent = svg.classList.contains('garageDetail')
        ? 'Garajes · Sección ampliada'
        : view === 'aerial'
          ? 'Planta de conjunto · Simulación'
          : outside
            ? 'Simulación · Exterior terminado'
            : layers
              ? 'Modelo por capas'
              : snapshot
                ? 'Plan realista · ' + format(Math.floor(snapshot.time))
                : 'Hasta ' + descriptions[selected][1].toLowerCase()
    const saved = store()
    const period =
      state.completed[selected] && saved?.stamp
        ? 'Periodo confirmado'
        : saved?.source === 'remote'
          ? 'Previsión realista'
          : saved?.stamp
            ? 'Previsión guardada'
            : 'Calendario orientativo'
    $('phaseNumber').textContent = 'Fase ' + (selected + 1) + ' de 7'
    $('explorerPhase').textContent = phases[selected][1]
    $('phasePeriod').textContent =
      period + ' · ' + format(p.s) + ' – ' + format(p.s + p.d)
    const garages = selected === 1 && !outside && progress[1] !== null
    $('garageLinks').hidden = !garages
    $('phasePurpose').textContent = garages
      ? 'El −1 está justo bajo la calle y el −2 es el nivel inferior.' +
        (svg.classList.contains('garageDetail')
          ? ' Toca una planta para verla en el mapa.'
          : '')
      : descriptions[selected][2]
    $('depthNote').hidden =
      outside ||
      (layers && !visible[1]) ||
      (progress[1] ?? 0) >= 1 ||
      (progress[0] === null && progress[1] === null)

    $('siteNote').hidden = !outside
    if (mapping) map.refresh(changedView)
    else if (!orbital.inPhotos()) photos()
  }
  function goToday() {
    const time = today()
    snapshot = { time, ...constructionAt(schedule(), time) }
    selected = snapshot.index
    view = 'phase'
    render()
    reset()
  }
  tabs.forEach(
    (tab) =>
      (tab.onclick = () => {
        if (view === tab.dataset.view) return
        view = tab.dataset.view
        if (view !== 'floors' && view !== 'phase') snapshot = null
        if (view === 'exterior' || view === 'aerial')
          selected = phases.length - 1
        if (view === 'layers') visible[selected] = true
        render()
      }),
  )
  function openGarage(level) {
    view = 'map'
    snapshot = null
    render()
    const button = $('floorSwitch').querySelector(
      '[data-floor="b' + Math.abs(level) + '"]',
    )
    button.click()
    button.focus({ preventScroll: true })
  }
  for (const button of $('garageLinks').children)
    button.onclick = () => openGarage(button.dataset.depth)
  $('isolateLayer').onclick = () => {
    visible = phases.map((_, i) => i === selected)
    view = 'layers'
    snapshot = null
    render()
  }
  $('restoreLayers').onclick = () => {
    visible = allLayers()
    render()
  }
  $('explorerToday').onclick = goToday
  $('explorerAlbum').onclick = () => {
    dialog.close()
    gallery.showPhase(selected)
  }
  $('spinLeft').onclick = () => rotate(-10)
  $('spinRight').onclick = () => rotate(10)
  $('cameraHome').onclick = reset
  $('lessZoom').onclick = () => magnify(-0.25)
  $('moreZoom').onclick = () => magnify(0.25)
  stage.onkeydown = (e) => {
    if (view === 'map') return
    if (view === 'floors' && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      floors.step(e.key === 'ArrowUp' ? 1 : -1)
      return
    }
    const action = {
      ArrowLeft: $('spinLeft'),
      ArrowRight: $('spinRight'),
      '+': $('moreZoom'),
      '=': $('moreZoom'),
      '-': $('lessZoom'),
      Home: $('cameraHome'),
    }[e.key]
    if (action && !e.ctrlKey && !e.metaKey) {
      e.preventDefault()
      action.click()
    }
  }
  const pointers = new Map()
  function distance() {
    const [a, b] = pointers.values()
    return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
  }
  stage.onpointerdown = (e) => {
    if (
      view === 'map' ||
      e.target.closest('#photoPins button') ||
      e.button !== 0 ||
      pointers.size >= 2
    )
      return
    stage.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    if (pointers.size === 2) {
      drag = { distance: distance(), zoom }
      return
    }
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      dx,
      dy,
      angle: cameraAngle(),
      tilt: orbital.tilt(),
      storey: view === 'floors' ? e.target : null,
      layer: e.target.closest('[data-layer]')?.dataset.layer,
      garage:
        svg.classList.contains('garageDetail') &&
        (e.target.closest('[data-garage]')?.dataset.garage ||
          e.target.closest('[data-depth]')?.dataset.depth),
    }
  }
  stage.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, e)
    if (pointers.size === 2 && drag?.distance) {
      magnify((drag.zoom * distance()) / drag.distance - zoom)
      return
    }
    if (drag?.id !== e.pointerId) return
    const x = e.clientX - drag.x,
      y = e.clientY - drag.y
    if (!drag.moved && Math.hypot(x, y) < 5) return
    drag.moved = true
    if (zoom === 1 && orbital.enabled())
      orbital.rotate(drag.angle + x * 0.34, drag.tilt + y * 0.24)
    else if (zoom === 1 && view === 'floors') floors.move(drag.angle + x * 0.24)
    else if (zoom === 1) scene.rotate(drag.angle + x * 0.24)
    else {
      dx = drag.dx + x
      dy = drag.dy + y
    }
    camera()
  }
  stage.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId) || drag?.id !== e.pointerId) return
    if (!drag.moved && drag.storey) floors.hit(drag.storey)
    else if (!drag.moved && drag.garage) openGarage(drag.garage)
    else if (!drag.moved && drag.layer !== undefined)
      choose(Number(drag.layer), true)
    drag = null
  }
  stage.onlostpointercapture = stage.onpointercancel = (e) => {
    if (pointers.delete(e.pointerId)) drag = null
  }
  window.addEventListener('resize', () => {
    if (dialog.open) camera()
  })
  $('zoneModel').onclick = () => {
    const zone = $('zoneSelect').value
    view = 'exterior'
    snapshot = null
    selected = phases.length - 1
    render(zone)
    $('spotZone').focus({ preventScroll: true })
  }
  $('openPhotoModel').onclick = () => open(false, false, true)
  $('openMap').onclick = () => open(true)
  $('navExplorer').onclick = $('openExplorer').onclick = () => open(false)
  let personal = false
  function open(mapping, fromHome = false, photoMode = false) {
    personal = fromHome
    const start = gallery.coverSnapshot()
    scene ??= building(svg)
    visible = allLayers()
    selected = start.selected
    view = mapping
      ? 'map'
      : fromHome
        ? 'floors'
        : photoMode || start.exterior
          ? 'exterior'
          : 'phase'
    snapshot =
      mapping || fromHome || photoMode || start.exterior
        ? null
        : { time: start.time, ...constructionAt(schedule(), start.time) }
    if (photoMode) selected = phases.length - 1
    initialAngle = fromHome || photoMode ? null : mapping ? 45 : start.angle
    delete dialog.dataset.view
    dialog.showModal()
    panel.scrollTop = 0
    render(photoMode ? 'all' : null)
  }
  dialog.onclose = () => {
    if (dialog.open) return
    personal = false
    orbital.show(false)
    pointers.clear()
    drag = lastRows = null
    floors?.leave()
    floors?.clear()
    map.clear()
    $('explorerPhotos').replaceChildren()
  }
  return {
    locate(level, portal, shape) {
      open(false, true)
      floors.locate(level, portal, shape)
    },
    zone(id, plan) {
      // Elegir la zona antes de dibujar evita cargar miniaturas de otros portales.
      $('zoneSelect').value = id
      open(true, true)
      map.locate(id, plan)
    },
    clearHome() {
      if (!personal) return
      if ($('viewer').open) $('viewer').close()
      dialog.close()
      dialog.onclose()
    },
    refresh() {
      if (!dialog.open) return
      if (view === 'map') map.refresh()
      else if (view === 'floors') floors.photos()
      else if (orbital.inPhotos()) orbital.refresh()
      else photos()
    },
  }
}
