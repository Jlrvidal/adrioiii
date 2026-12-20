import { photoLayer } from './orbit-photos.js?v=4.8.0'
const $ = (id) => document.getElementById(id)
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
const poses = {
  corner: [28, 6],
  square: [79, 23],
  rear: [178, 11],
  side: [-114, 13],
  courtyard: [-56, 48],
  section: [5, 5],
}
export function studio(reset, openGarage, gallery, openMap) {
  const canvas = $('orbitModel'),
    stage = $('explorerStage'),
    tools = $('studioTools'),
    panel = $('orbitTools')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const level = $('orbitStep'),
    sun = $('orbitLight'),
    labels = $('cutLabels')
  const lite = $('liteModel'),
    status = $('orbitStatus')
  const state = {
    yaw: 28,
    pitch: 6,
    boom: 0,
    step: 7,
    light: 22,
    section: false,
    zoom: 1,
    dx: 0,
    dy: 0,
  }
  let draw,
    loading,
    active = false,
    shot = 'corner',
    frame = 0,
    flight = 0,
    steps
  let lightMode = !!(
    navigator.connection?.saveData ||
    navigator.deviceMemory <= 2 ||
    navigator.hardwareConcurrency <= 2
  )
  const enabled = () => active && !!draw && !lightMode
  const photos = photoLayer(
    gallery,
    () => {
      display()
      reset(true)
    },
    openMap,
  )
  let savedStep = 7
  function enterPhotos(zone) {
    if (!photos.active()) savedStep = state.step
    pause()
    cancel()
    level.value = state.step = 7
    photos.open(zone)
    display()
    reset(true)
  }
  $('showSpots').onclick = () => {
    if (photos.active()) return
    const preferred = {
      corner: 'front',
      square: 'side',
      rear: 'rear',
      side: 'side',
      courtyard: 'patio',
      section: 'parking',
    }[shot]
    enterPhotos(preferred)
  }
  $('showModel').onclick = () => {
    if (!photos.active()) return
    photos.close()
    level.value = state.step = savedStep
    pause()
    display()
    reset(true)
  }
  function paint() {
    frame = 0
    if (!enabled()) return
    const project = draw(state)
    if (!project) return
    photos.position(project, state)
    for (const [i, label] of [...labels.children].entries()) {
      const [x, y] = project([-3.8, -4.62, -0.52 - i])
      label.style.left = (x + 1) * 50 + '%'
      label.style.top = (1 - y) * 50 + '%'
    }
  }
  function update() {
    if (!frame && enabled()) frame = requestAnimationFrame(paint)
  }
  function cancel() {
    cancelAnimationFrame(flight)
    flight = 0
  }
  const tour = $('buildTour')
  let timer = 0,
    started
  function pause() {
    clearTimeout(timer)
    timer = 0
    tour.textContent =
      state.step === 7 ? 'Reproducir construcción' : 'Reproducir desde aquí'
    tour.setAttribute('aria-pressed', 'false')
  }
  function play() {
    if (timer) {
      pause()
      return
    }
    const from = state.step === 7 ? 0 : state.step
    started = performance.now()
    tour.textContent = 'Pausar construcción'
    tour.setAttribute('aria-pressed', 'true')
    function advance() {
      if (!enabled() || document.hidden) {
        pause()
        return
      }
      const elapsed = performance.now() - started
      const step = Math.min(7, from + Math.floor(elapsed / 1800))
      if (state.step !== step) {
        level.value = state.step = step
        describe()
      }
      state.boom =
        step === 7 || reduced.matches ? 0 : Math.sin(elapsed * 0.00061) * 0.59
      update()
      if (step === 7) {
        pause()
        return
      }
      timer = setTimeout(advance, reduced.matches ? 1800 : 70)
    }
    advance()
  }
  tour.onclick = play
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  function describe() {
    if (!enabled()) return
    if (photos.active()) {
      $('modelState').textContent =
        photos.zone() === 'none'
          ? 'Fotos sin ubicar'
          : 'Fotos · ' + photos.title()
      labels.hidden = !state.section
      labels.children[0].hidden = false
      return
    }
    const name = steps[state.step]
    $('orbitFloor').textContent = name
    level.setAttribute('aria-valuetext', name)
    $('sunLabel').textContent =
      state.light < 35 ? 'Mañana' : state.light > 65 ? 'Tarde' : 'Mediodía'
    sun.setAttribute(
      'aria-valuetext',
      $('sunLabel').textContent + ' · ' + state.light + ' %',
    )
    $('modelState').textContent =
      (state.section ? 'Sección' : 'Simulación') + ' · ' + name
    labels.hidden = !state.section || state.step === 0
    labels.children[0].hidden = state.step < 2
    $('cutInfo').hidden = labels.hidden
    $('cutInfo').children[0].hidden = state.step < 2
    $('orbitHint').textContent =
      shot === 'square'
        ? 'Plaza peatonal en el lateral derecho. El arbolado y los bancos son ilustrativos.'
        : ['rear', 'side', 'courtyard'].includes(shot)
          ? 'Las terrazas y los paños de ladrillo continúan por las alas traseras. La distribución de los huecos es aproximada.'
          : state.section
            ? 'Sección orientativa. Los interiores ilustran la escala de cada nivel. Elige un sótano para consultar su mapa.'
            : 'Gira 360° y cambia la altura al arrastrar. La puerta del garaje está a la derecha del frente de calle.'
    for (const button of $('orbitViews').children)
      button.setAttribute('aria-pressed', String(shot === button.dataset.shot))
  }
  function pose(next, animate) {
    cancel()
    shot = next
    const [target, pitch] =
        photos.view() || poses[photos.active() ? 'corner' : next],
      from = state.yaw,
      tilt = state.pitch
    const yaw = from + ((((target - from) % 360) + 540) % 360) - 180
    state.section = photos.active()
      ? photos.zone() === 'parking'
      : shot === 'section'
    describe()
    const start = performance.now()
    function tick(now) {
      const t =
        !animate || reduced.matches ? 1 : clamp((now - start) / 820, 0, 1)
      const f = t * t * (3 - 2 * t)
      state.yaw = t === 1 ? target : from + (yaw - from) * f
      state.pitch = tilt + (pitch - tilt) * f
      update()
      flight = t < 1 ? requestAnimationFrame(tick) : 0
    }
    tick(start)
  }
  function display() {
    const on = enabled()
    tools.hidden = !active
    const showing = photos.active()
    canvas.hidden = !on
    panel.hidden = !on || showing
    photos.display(on)
    $('showModel').setAttribute('aria-pressed', String(!showing))
    $('showSpots').setAttribute('aria-pressed', String(showing))
    $('buildingExplorer').classList.toggle('spotActive', showing)
    stage.classList.toggle('orbital', on)
    $('buildingExplorer').classList.toggle('orbitActive', on)
    lite.setAttribute('aria-pressed', String(lightMode))
    lite.textContent = lightMode ? 'Activar 3D' : 'Vista ligera'
    labels.hidden = true
    if (!on) pause()
    if (on) describe()
    else if (active)
      $('modelState').textContent = 'Simulación · Exterior terminado'
    update()
  }
  function fail() {
    cancel()
    draw = null
    lightMode = true
    status.textContent =
      'El navegador no ha podido activar WebGL 2. Puedes seguir explorando en la vista ligera.'
    display()
    if (active) reset()
  }
  async function load() {
    if (draw || loading || lightMode) return
    status.textContent = 'Preparando la maqueta…'
    try {
      loading = true
      const [orbit, mesh] = await Promise.all([
        import('./orbit.js?v=4.8.0'),
        import('./mesh.js?v=4.8.0'),
      ])
      steps = mesh.steps
      if (!active || lightMode) {
        status.textContent = ''
        return
      }
      draw = orbit.createOrbit(canvas)
      if (!draw) {
        fail()
        return
      }
      status.textContent = ''
      display()
      reset()
    } catch (error) {
      console.warn('Vista 3D no disponible', error)
      fail()
    } finally {
      loading = false
    }
  }
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    fail()
  })
  new ResizeObserver(update).observe(stage)
  lite.onclick = () => {
    cancel()
    lightMode = !lightMode
    status.textContent = ''
    display()
    reset()
    load()
  }
  for (const button of $('orbitViews').children)
    button.onclick = () => {
      shot = button.dataset.shot
      reset(true)
    }
  for (const button of $('cutInfo').children)
    button.onclick = () => openGarage(button.dataset.depth)
  level.oninput = () => {
    state.step = level.valueAsNumber
    pause()
    describe()
    update()
  }
  sun.oninput = () => {
    state.light = sun.valueAsNumber
    describe()
    update()
  }
  reduced.addEventListener('change', () => {
    if (flight) pose(shot, false)
  })
  return {
    enabled,
    enterPhotos,
    inPhotos: photos.active,
    refresh() {
      if (photos.active()) {
        photos.refresh()
        update()
      }
    },
    show(value) {
      if (value === active) return
      active = value
      if (!active) photos.close()
      cancel()
      if (active) {
        shot = 'corner'
        level.value = state.step = 7
        state.boom = 0
        pause()
        load()
      }
      display()
    },
    reset(animate = false) {
      pose(shot, animate)
    },
    camera(zoom, dx, dy) {
      Object.assign(state, { zoom, dx, dy })
      update()
    },
    angle: () => state.yaw,
    tilt: () => state.pitch,
    rotate(yaw, pitch = state.pitch) {
      cancel()
      state.yaw = state.section ? clamp(yaw, -30, 30) : yaw
      state.pitch = state.section ? clamp(pitch, 2, 23) : clamp(pitch, 2, 82)
      update()
    },
  }
}
