import { delivery, format, monthISO } from './schedule.js'
import { descriptions } from './phases.js'
import { building } from './building.js?v=3.7.0'
import { constructionAt } from './simulation.js?v=3.7.0'

const $ = (id) => document.getElementById(id)
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
const scenes = new WeakMap()

function draw(svg, progress, highlight) {
  if (!scenes.has(svg)) scenes.set(svg, building(svg))
  scenes.get(svg).render(progress, false, false)
  for (const g of svg.querySelectorAll('[data-layer]'))
    g.classList.toggle('illuminated', Number(g.dataset.layer) === highlight)
}

export function illustratePhase(index) {
  const svg = $('detailModel').querySelector('svg')
  draw(
    svg,
    descriptions.map((_, i) => (i <= index ? 1 : null)),
    index,
  )
}

export function calendarSpan(state) {
  const { pesimista: real, optimista: opt } = state.plans
  const difference = delivery(real) - delivery(opt)
  const n = Math.abs(difference)
  return {
    start: Math.min(real[0].s, opt[0].s),
    end: Math.max(delivery(real), delivery(opt)),
    difference: n
      ? n + (n === 1 ? ' mes' : ' meses') + ' de diferencia'
      : 'Misma entrega',
  }
}

export function planning(changeScale) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  const root = $('calendario'),
    layout = $('planningLayout'),
    chart = $('chart'),
    pane = chart.parentElement,
    rail = $('planTime'),
    toggle = $('expandCalendar')
  let state,
    mode,
    now,
    compare = false,
    live = true,
    autoPreview = false,
    time,
    span,
    gallery,
    detail,
    canSync,
    lastPhoto = '',
    timer,
    highlight,
    painted = '',
    onScreen = false
  const models = [
    ['pesimista', $('realModel')],
    ['optimista', $('optModel')],
  ]

  // Mantener el calendario en el mismo nodo conserva filtros, foco y edición.
  const background = [
    document.querySelector('header'),
    ...root.parentElement.children,
  ].filter((el) => el !== root)
  let expanded = false,
    previousScroll = 0
  function expand(on) {
    if (on === expanded) return
    if (on) previousScroll = window.scrollY
    expanded = on
    root.classList.toggle('expanded', on)
    document.body.classList.toggle('calendarOpen', on)
    for (const el of background) el.inert = on
    toggle.setAttribute('aria-pressed', String(on))
    toggle.title = on ? 'Salir de pantalla completa' : 'Pantalla completa'
    toggle.setAttribute('aria-label', toggle.title)
    if (on) root.scrollTop = 0
    else if (document.fullscreenElement === root)
      document.exitFullscreen().catch(() => {})
    if (!on) window.scrollTo({ top: previousScroll, behavior: 'instant' })
    toggle.focus({ preventScroll: true })
  }
  toggle.onclick = () => {
    expand(!expanded)
    if (expanded && document.fullscreenEnabled && root.requestFullscreen)
      root.requestFullscreen().catch(() => {}) // En móviles sin API queda la vista ampliada.
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && expanded) expand(false)
  })
  document.addEventListener('keydown', (e) => {
    if (
      e.key === 'Escape' &&
      expanded &&
      !document.querySelector('dialog[open]')
    )
      expand(false)
  })
  function openMonth(month) {
    expand(false)
    gallery.openMonth(month)
  }

  function preview(month) {
    const peek = $('monthPeek')
    const sample = gallery?.monthSample(month)
    const key = sample ? sample.id + '/' + sample.count : ''
    if (key === lastPhoto) return
    lastPhoto = key
    clearTimeout(timer)
    peek.hidden = !sample
    const img = peek.querySelector('img')
    img.hidden = true
    img.removeAttribute('src')
    if (!sample) return
    peek.querySelector('span').textContent =
      sample.count + (sample.count === 1 ? ' foto ↗' : ' fotos ↗')
    peek.setAttribute(
      'aria-label',
      'Abrir fotos de ' + format(Math.floor(time)),
    )
    peek.onclick = () => openMonth(month)
    timer = setTimeout(async () => {
      try {
        const src = await sample.load()
        if (lastPhoto === key) {
          img.src = src
          img.hidden = false
        }
      } catch {
        /* El enlace al mes sigue disponible. */
      }
    }, 180)
  }

  function paint() {
    if (!state) return
    const t = live ? now : time
    const value = clamp(t, span.start, span.end)
    rail.value = value
    const label = format(Math.floor(t))
    $('planDate').textContent = label
    rail.setAttribute('aria-valuetext', label)
    $('prevMonth').disabled = Math.floor(t) <= span.start
    $('nextMonth').disabled = t >= span.end
    const cursor = $('planCursor')
    if (cursor) {
      const [first, end] = chart.dataset.range.split('/').map(Number)
      cursor.hidden = live || Math.abs(t - now) < 0.025
      cursor.style.left = ((t - first) / (end - first)) * 100 + '%'
    }
    const active = new Set()
    for (const [scenario, button] of models) {
      button.hidden = !compare && mode !== scenario
      if (button.hidden) continue
      const {
        progress,
        active: indices,
        index,
      } = constructionAt(state, t, scenario)
      for (const i of indices) active.add(i)
      const title = indices.length
        ? indices.map((i) => descriptions[i][1]).join(' + ')
        : t < state.plans[scenario][0].s
          ? 'Inicio previsto'
          : t >= delivery(state.plans[scenario])
            ? 'Fin previsto'
            : 'Entre fases'
      button.querySelector('b').textContent = title
      button.onclick = () => detail(index)
      if (onScreen) draw(button.querySelector('svg'), progress, highlight)
    }
    $('dateSummary').textContent = compare
      ? span.difference
      : live
        ? 'Previsión de hoy'
        : 'Simulación'
    for (const el of root.querySelectorAll('[data-stage]')) {
      const i = Number(el.dataset.stage)
      el.classList.toggle('atTime', active.has(i))
      el.classList.toggle('picked', i === highlight)
    }
    if (onScreen) preview(monthISO(Math.floor(t)))
  }

  function setTime(next, follow = false, focus) {
    autoPreview = false
    live = follow
    time = clamp(next, span.start, span.end)
    highlight = focus
    paint()
    if (canSync) gallery?.setCoverTime(time, live)
  }
  function jump(next, focus) {
    setTime(next, false, focus)
    center(
      $('planCursor')?.hidden
        ? document.querySelector('.todayline')
        : $('planCursor'),
      true,
    )
  }
  function selectPhase(i, scenario = mode) {
    const p = state.plans[scenario][i]
    jump(p.s + p.d - 0.01, i)
    detail(i)
  }
  $('building').addEventListener('plan-date', ({ detail: event }) => {
    if (!state || !canSync) return
    autoPreview = false
    live = event.following
    time = event.time
    highlight = undefined
    if (!event.playing || onScreen) paint()
  })
  if ('IntersectionObserver' in window)
    new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting
        if (onScreen) paint()
      },
      { rootMargin: '220px' },
    ).observe(layout)
  else onScreen = true

  $('prevMonth').onclick = () => jump(Math.floor(live ? now : time) - 1)
  $('nextMonth').onclick = () => jump(Math.floor(live ? now : time) + 1)
  rail.oninput = () => setTime(rail.valueAsNumber)
  rail.onchange = () => center($('planCursor'), true)
  rail.onkeydown = (e) => {
    if (['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      $(
        ['ArrowRight', 'ArrowUp'].includes(e.key) ? 'nextMonth' : 'prevMonth',
      ).click()
    }
  }
  function center(marker, smooth = false) {
    if (!marker || marker.hidden || pane.hidden) return
    const x =
      marker.getBoundingClientRect().left - pane.getBoundingClientRect().left
    const left =
      pane.scrollLeft +
      x -
      (pane.clientWidth + chart.querySelector('.caption').clientWidth) / 2
    pane.scrollTo({
      left,
      behavior: smooth && motion.matches ? 'smooth' : 'instant',
    })
  }
  function today() {
    setTime(now, true)
    center(chart.querySelector('.todayline'), true)
  }
  $('goToday').onclick = today

  // Una pinza cambia un solo nivel y conserva el mes bajo los dedos.
  let pinch
  const distance = ([a, b]) =>
    Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  pane.addEventListener(
    'touchstart',
    (e) => {
      pinch = null
      if (e.touches.length !== 2 || e.target.closest('.editable')) return
      const [a, b] = e.touches,
        track = chart.querySelector('.gridhead').getBoundingClientRect()
      const mid = (a.clientX + b.clientX) / 2
      const [first, last] = chart.dataset.range.split('/').map(Number)
      pinch = {
        initial: distance(e.touches),
        month: first + ((last - first) * (mid - track.left)) / track.width,
        mid,
      }
    },
    { passive: true },
  )
  pane.addEventListener(
    'touchmove',
    (e) => {
      if (!pinch || e.touches.length !== 2) return
      e.preventDefault()
      if (pinch.used) return
      const factor = distance(e.touches) / pinch.initial
      if (factor > 0.76 && factor < 1.28) return
      pinch.used = true
      const levels = ['12', '3', '1'],
        idx = levels.indexOf($('scale').value) + (factor > 1 ? 1 : -1)
      if (!levels[idx]) return
      changeScale(levels[idx])
      const [first, last] = chart.dataset.range.split('/').map(Number)
      const track = chart.querySelector('.gridhead').getBoundingClientRect()
      pane.scrollLeft +=
        track.left +
        (track.width * (pinch.month - first)) / (last - first) -
        pinch.mid
    },
    { passive: false },
  )
  pane.addEventListener('touchend', () => {
    pinch = null
  })
  pane.addEventListener('touchcancel', () => {
    pinch = null
  })

  function update(options) {
    const entering = options.compare && !compare
    const next = options.state
    const datesChanged = state !== next
    ;({ state, mode, now, compare, gallery, detail, canSync } = options)
    span = calendarSpan(state)
    rail.min = span.start
    rail.max = span.end
    // Al salir de la vista previa automática, recuperar el seguimiento de hoy.
    if (!compare && autoPreview) {
      live = true
      autoPreview = false
    }
    if (live) time = clamp(now, span.start, span.end)
    else time = clamp(time, span.start, span.end)
    if (entering && live) {
      const from = now < span.end ? Math.max(now, span.start) : span.start
      time = Math.floor((from + span.end) / 2)
      live = false
      autoPreview = true
    }
    if (datesChanged) highlight = undefined
    layout.classList.toggle('split', compare)
    paint()
    const view = compare ? 'compare' : mode
    if (view !== painted && motion.matches && painted)
      $('calendarModel').animate(
        [
          { opacity: 0.55, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 280, easing: 'ease-out' },
      )
    painted = view
  }
  return {
    update,
    selectPhase,
    jump,
    openMonth,
    close: () => expand(false),
    center: () => center(chart.querySelector('.todayline')),
  }
}
