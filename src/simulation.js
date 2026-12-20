import { delivery, format, monthISO } from './schedule.js'
import { descriptions } from './phases.js'
import { building } from './building.js?v=4.8.0'

const $ = (id) => document.getElementById(id)
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))

// El avance representa tiempo transcurrido, nunca certificaciones de la obra.
export function constructionAt(state, time, scenario = 'pesimista') {
  const plan = state.plans[scenario]
  const active = [],
    progress = plan.map(({ s, d }, i) => {
      if (s <= time && time < s + d) active.push(i)
      return time < s ? null : clamp((time - s) / d, 0, 1)
    })
  const last = plan.findLastIndex((p) => p.s <= time)
  const index = active.at(-1) ?? Math.max(0, last)
  const label = active.length
    ? 'Hoy · Previsión realista'
    : last < 0
      ? 'Próxima fase · Realista'
      : last === plan.length - 1
        ? 'Fin del plan realista'
        : 'Entre fases · Realista'
  return { index, label, progress, active }
}

export function simulation(openPhase, openMonth) {
  const scene = building($('building')),
    rail = $('buildTime'),
    play = $('buildPlay'),
    finish = $('finishBuilding')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let state,
    now,
    start,
    end,
    time,
    selected,
    previous,
    following = true,
    visible = true,
    frame = 0,
    lastText = '',
    lastMonth,
    counts = new Map()
  const bounded = (t) => clamp(t, start, end)

  function pause() {
    cancelAnimationFrame(frame)
    frame = 0
    play.dataset.playing = 'false'
    play.title = 'Reproducir construcción'
    play.setAttribute('aria-label', play.title)
    $('coverInfo').setAttribute('aria-live', 'polite')
  }
  function inspect(i = selected) {
    pause()
    openPhase(i)
  }
  function monthPhotos() {
    const count = counts.get(lastMonth) || 0
    $('periodPhotos').hidden = !count
    $('periodPhotos').textContent =
      count + (count === 1 ? ' foto ↗' : ' fotos ↗')
  }
  $('periodPhotos').onclick = () => {
    pause()
    openMonth(lastMonth)
  }
  function show(t, focus, assemble = false, notify = true) {
    time = bounded(t)
    const snapshot = constructionAt(state, following ? now : time)
    selected = focus ?? snapshot.index
    const others = snapshot.active.filter((i) => i !== selected)
    const label = previous
      ? 'Simulación · Edificio terminado'
      : following
        ? snapshot.label
        : 'Simulación · Realista'
    const { s, d } = state.plans.pesimista[selected]
    const text = [label, selected, s, d, ...others].join(':')
    if (text !== lastText) {
      lastText = text
      $('coverLabel').textContent = label
      const title = descriptions[selected][1]
      $('coverCaption').textContent = title
      $('coverNumber').textContent =
        'Fase ' + (selected + 1) + ' de ' + descriptions.length
      $('coverWindow').textContent = format(s) + ' – ' + format(s + d)
      $('coverExplanation').textContent = descriptions[selected][2]
      $('pagerText').textContent = 'Cambiar fase'
      $('coverCaption').setAttribute('aria-label', 'Ver fase · ' + title)
      $('coverLink').setAttribute(
        'aria-label',
        title +
          '. Pulsa una parte para ver su fase. Usa las flechas para girar.',
      )
      $('concurrent').replaceChildren(
        ...others.map((i) => {
          const button = document.createElement('button')
          button.textContent = '+ ' + descriptions[i][1]
          button.setAttribute(
            'aria-label',
            'Ver fase simultánea · ' + descriptions[i][1],
          )
          button.onclick = () => inspect(i)
          return button
        }),
      )
    }
    const month = Math.floor(time)
    if (lastMonth !== monthISO(month)) {
      lastMonth = monthISO(month)
      $('buildDate').textContent = format(month)
      monthPhotos()
    }
    rail.value = time
    rail.parentElement.style.setProperty(
      '--pos',
      ((time - start) / (end - start)) * 100 + '%',
    )
    rail.setAttribute(
      'aria-valuetext',
      $('buildDate').textContent +
        ' · ' +
        [selected, ...others].map((i) => descriptions[i][1]).join(' y '),
    )
    $('coverToday').disabled = following
    scene.render(snapshot.progress, assemble, Boolean(frame), Boolean(previous))
    if (notify)
      $('building').dispatchEvent(
        new CustomEvent('plan-date', {
          detail: { time, following, playing: Boolean(frame) },
        }),
      )
  }
  function setPreview(value) {
    previous = value
    finish.setAttribute('aria-pressed', String(Boolean(value)))
    finish.querySelector('span').textContent = value
      ? value.following
        ? 'Volver a hoy'
        : 'Volver al mes'
      : 'Ver terminado'
    finish.title = value
      ? 'Recuperar la vista anterior'
      : 'Simular el edificio al final del calendario realista'
  }
  finish.onclick = () => {
    pause()
    if (previous) {
      const restore = previous
      setPreview(null)
      following = restore.following
      show(
        following ? now : restore.time,
        following ? undefined : restore.selected,
        true,
      )
    } else {
      setPreview({ time, following, selected })
      following = false
      show(end, undefined, true)
    }
  }
  function home() {
    if (previous) setPreview(null)
    pause()
    following = true
    lastText = ''
    show(now, undefined, true)
  }
  function seek(t, focus) {
    if (previous) setPreview(null)
    pause()
    following = false
    show(t, focus)
  }
  function step(dir) {
    const plan = state.plans.pesimista
    const i = (selected + dir + plan.length) % plan.length
    const p = plan[i]
    seek(i === plan.length - 1 ? end : p.s + p.d * 0.5, i)
  }
  $('coverToday').onclick = () => {
    home()
    $('coverCaption').focus({ preventScroll: true })
  }
  rail.oninput = () => seek(rail.valueAsNumber)
  rail.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key))
      return
    e.preventDefault()
    seek(
      ['ArrowRight', 'ArrowUp'].includes(e.key)
        ? Math.floor(time) + 1
        : Math.ceil(time) - 1,
    )
  }
  play.onclick = () => {
    if (previous) setPreview(null)
    if (frame) return pause()
    const from = following || time >= end ? start : time
    following = false
    const duration = clamp((end - start) * 780, 12000, 55000)
    const begin = performance.now()
    let last = 0
    function tick(stamp) {
      if (document.hidden || !visible || document.querySelector('dialog[open]'))
        return pause()
      const next = bounded(
        from + (Math.max(0, stamp - begin) * (end - start)) / duration,
      )
      if (next >= end) {
        show(end)
        pause()
        return
      }
      if (
        stamp - last > 40 &&
        (!reduced.matches || Math.floor(next) !== Math.floor(time))
      ) {
        show(reduced.matches ? Math.floor(next) : next)
        last = stamp
      }
      frame = requestAnimationFrame(tick)
    }
    play.title = 'Pausar construcción'
    play.setAttribute('aria-label', play.title)
    play.dataset.playing = 'true'
    $('coverInfo').setAttribute('aria-live', 'off')
    show(from)
    frame = requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) pause()
    }).observe($('portada'))

  function updatePlan(next, date) {
    const plan = next.plans.pesimista
    const changed = state?.plans.pesimista !== plan
    if (!changed && date === now) return
    const initial = !state
    state = next
    now = date
    if (changed) {
      if (previous) previous.selected = undefined
      start = plan[0].s
      end = delivery(plan)
      rail.min = start
      rail.max = end
      $('buildStart').textContent = format(start)
      $('buildEnd').textContent = format(end)
      $('buildTicks').replaceChildren(
        ...plan.slice(1).map((p) => {
          const tick = document.createElement('i')
          tick.style.left = ((p.s - start) / (end - start)) * 100 + '%'
          return tick
        }),
      )
      pause()
    }
    if (visible && (following || changed))
      show(previous ? end : following ? now : time, undefined, initial, false)
  }
  return {
    updatePlan,
    snapshot() {
      pause()
      return {
        time: following ? now : time,
        selected,
        following,
        exterior: Boolean(previous),
        angle: scene.angle(),
      }
    },
    setTime(t, live) {
      if (previous) setPreview(null)
      if (!visible) return
      pause()
      following = live
      show(live ? now : t, undefined, false, false)
    },
    step,
    inspect,
    pause,
    updatePhotos(rows) {
      counts = new Map()
      for (const row of rows) {
        const m = row.taken.slice(0, 7)
        counts.set(m, (counts.get(m) || 0) + 1)
      }
      monthPhotos()
    },
    setVisible(value) {
      visible = value
      for (const id of ['simulation', 'turnBuilding', 'building'])
        $(id).style.display = value ? '' : 'none'
      if (value) home()
      else pause()
    },
    rotate: scene.rotate,
    angle: scene.angle,
  }
}
