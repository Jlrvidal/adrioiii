import {
  phases,
  edit,
  delivery,
  format,
  monthISO,
  offsetOf,
} from './schedule.js'
import { icon, descriptions, yearParts, yearColor } from './phases.js'
export function element(tag, text = '', cls = '') {
  const el = document.createElement(tag)
  el.textContent = text
  el.className = cls
  return el
}
export function comparison(state, i) {
  const real = state.plans.pesimista[i],
    opt = state.plans.optimista[i]
  const delta = opt.s + opt.d - (real.s + real.d)
  const n = Math.abs(delta)
  const difference = !delta
    ? 'Mismo fin'
    : n + (n === 1 ? ' mes' : ' meses') + (delta < 0 ? ' antes' : ' después')
  return {
    real: format(real.s) + ' – ' + format(real.s + real.d),
    opt: format(opt.s) + ' – ' + format(opt.s + opt.d),
    difference,
  }
}
function photoPeriod(months, openMonth) {
  if (months.length === 1) return openMonth(months[0])
  const dialog = document.getElementById('photoPeriods')
  document.getElementById('monthOptions').replaceChildren(
    ...months.map((month) => {
      const button = element('button', format(offsetOf(month)))
      button.onclick = () => {
        dialog.close()
        openMonth(month)
      }
      return button
    }),
  )
  dialog.showModal()
}
export function renderChart(root, state, mode, now, canEdit, actions) {
  const plan = state.plans[mode]
  const all = [...state.plans.pesimista, ...state.plans.optimista]
  const unit = Number(actions.scale) || 1
  // Enero de 2027 tiene índice 1. Alinear los bloques con el año natural.
  const floor = (n) => Math.floor((n - 1) / unit) * unit + 1
  const start = Math.min(...all.map((p) => p.s))
  const first = floor(Math.min(start - 1, now))
  const last = floor(Math.max(Math.ceil(now), delivery(all)) + 1) + unit
  const span = last - first,
    pct = (n) => (100 * n) / span + '%'
  const groups = new Map(),
    earlier = new Set()
  for (const date of actions.photoDays) {
    const month = date.slice(0, 7),
      n = offsetOf(month)
    if (n < start) earlier.add(month)
    else if (n < last) {
      const bucket = floor(n)
      if (!groups.has(bucket)) groups.set(bucket, new Set())
      groups.get(bucket).add(month)
    }
  }
  const prior = document.getElementById('priorPhotos')
  prior.hidden = !earlier.size
  prior.textContent = 'Fotos previas al inicio'
  prior.onclick = () => photoPeriod([...earlier], actions.openMonth)
  const compact = document.getElementById('compactList')
  compact.hidden = actions.scale !== 'list'
  root.parentElement.hidden = !compact.hidden
  document.getElementById('yearKey').hidden = !compact.hidden
  const range = [first, last, actions.scale].join('/')
  const recenter = root.dataset.range !== range
  root.dataset.range = range
  root.replaceChildren()
  root.classList.toggle('dual', Boolean(actions.compare))
  root.dataset.unit = unit
  const min = unit === 1 ? 24 : unit === 3 ? 14 : 42
  root.style.minWidth = 'calc(var(--label) + ' + (span / unit) * min + 'px)'
  root.style.setProperty('--step', pct(unit))
  const head = element('div', '', 'row'),
    axis = element('div', '', 'gridhead')
  const years = element('div', '', 'years'),
    months = element('div', '', 'months'),
    overlay = element('div', '', 'overlay')
  head.append(element('div', 'Fases de obra', 'caption'), axis)
  axis.append(years, months)
  root.append(head)
  for (let n = first; n < last; ) {
    const [year, month] = monthISO(n).split('-').map(Number),
      width = Math.min(13 - month, last - n)
    const y = element('span', String(year))
    if (unit === 3 && width === 3) y.textContent = String(year).slice(-2)
    y.title = String(year)
    y.style.width = pct(width)
    y.style.background = yearColor(year)
    y.dataset.year = year
    if (unit === 12) {
      y.classList.add('selectPeriod')
      const yearStart = n
      y.onclick = () => actions.jump(yearStart)
    }
    years.append(y)
    const line = element('span', '', 'yearline')
    line.style.left = pct(n - first)
    line.style.width = pct(width)
    line.style.background = yearColor(year)
    overlay.append(line)
    n += width
  }
  months.hidden = unit === 12
  for (let n = first; unit !== 12 && n < last; n += unit) {
    const month = Number(monthISO(n).slice(5))
    const quarter = 'T' + Math.ceil(month / 3)
    const m = element('span', unit === 3 ? quarter : format(n).split(' ')[0])
    m.style.width = pct(unit)
    if ((month - 1) % 3 === 0) m.classList.add('qStart')
    m.classList.add('selectPeriod')
    m.title =
      'Ver edificio · ' +
      (unit === 3 ? quarter + ' ' + monthISO(n).slice(0, 4) : format(n))
    m.onclick = () => actions.jump(n)
    months.append(m)
  }
  if (groups.size) {
    const row = element('div', '', 'row')
    const track = element('div', '', 'track albumTrack')
    row.append(element('div', 'Fotos de obra', 'caption'), track)
    for (const [n, dates] of groups) {
      const choices = [...dates]
      const button = element('button', '▣', 'albumMark')
      button.title =
        'Ver fotos de ' + choices.map((m) => format(offsetOf(m))).join(', ')
      button.setAttribute('aria-label', button.title)
      button.style.left = pct(n - first)
      button.style.width = pct(unit)
      button.onclick = () => photoPeriod(choices, actions.openMonth)
      track.append(button)
    }
    root.append(row)
  }
  const marker = element('div', '', 'todayline')
  marker.style.left = pct(now - first)
  marker.append(element('b', 'HOY'))
  const cursor = element('div', '', 'planCursor')
  cursor.id = 'planCursor'
  cursor.hidden = true
  overlay.append(marker, cursor)
  function segments(bar, p) {
    let pos = 0
    const stops = yearParts(p.s, p.d).flatMap(({ year, months }) => {
      const from = pos
      pos += months
      return [
        yearColor(year) + ' ' + (100 * from) / p.d + '%',
        yearColor(year) + ' ' + (100 * pos) / p.d + '%',
      ]
    })
    bar.style.backgroundImage = 'linear-gradient(90deg,' + stops.join(',') + ')'
  }
  const widgets = []
  function paint(list) {
    list.forEach((p, i) => {
      const { bar, info, label } = widgets[i],
        status = state.completed[i]
          ? 'Completada'
          : p.s + p.d <= now
            ? 'Fin previsto superado'
            : p.s <= now
              ? 'Prevista hoy'
              : 'Prevista'
      segments(bar, p)
      bar.style.left = pct(p.s - first)
      bar.style.width = pct(p.d)
      bar.classList.toggle('over', !state.completed[i] && p.s + p.d <= now)
      bar
        .closest('.row')
        .classList.toggle('upcoming', p.s > now && !state.completed[i])
      info.textContent =
        format(p.s) + ' – ' + format(p.s + p.d) + ' · ' + status
      if (actions.compare) {
        const c = comparison(state, i)
        info.textContent = 'R · ' + c.real
        info.append(
          element('span', 'O · ' + c.opt),
          element('strong', c.difference),
        )
        if (state.completed[i]) info.append(element('span', '✓ Completada'))
      }
      label.textContent =
        (actions.compare ? 'R · ' : '') +
        (state.completed[i] ? '✓ ' : '') +
        p.d +
        ' m'
      bar.title =
        phases[i][1] + ' · ' + info.textContent + ' · ' + p.d + ' meses'
    })
  }
  compact.replaceChildren()
  plan.forEach((p, i) => {
    if (!compact.hidden) {
      const item = element('button')
      item.dataset.stage = i
      item.append(icon(i), element('strong', phases[i][1]))
      if (actions.compare) {
        const c = comparison(state, i)
        item.append(
          element('span', 'Realista · ' + c.real),
          element('span', 'Optimista · ' + c.opt),
          element('b', c.difference),
        )
      } else
        item.append(
          element(
            'span',
            format(p.s) + ' – ' + format(p.s + p.d) + ' · ' + p.d + ' m',
          ),
        )
      if (state.completed[i]) item.append(element('b', '✓ Completada'))
      item.onclick = () => actions.detail(i)
      compact.append(item)
    }
    const row = element('div', '', 'row'),
      caption = element('button', descriptions[i][1], 'caption'),
      info = element('small')
    row.dataset.stage = i
    row.classList.toggle('upcoming', p.s > now && !state.completed[i])
    caption.prepend(icon(i))
    caption.setAttribute('type', 'button')
    caption.onclick = () => actions.detail(i)
    const track = element('div', '', 'track'),
      bar = element('div', '', 'bar'),
      label = element('span')
    caption.append(info)
    row.append(caption, track)
    track.append(bar)
    if (actions.compare) {
      const p2 = state.plans.optimista[i],
        second = element('div', 'O · ' + p2.d + ' m', 'secondBar')
      bar.classList.add('firstBar')
      segments(second, p2)
      second.style.left = pct(p2.s - first)
      second.style.width = pct(p2.d)
      second.onclick = () => actions.detail(i, 'optimista')
      track.append(second)
    }
    root.append(row)
    bar.classList.toggle('done', state.completed[i])
    if (canEdit && unit === 1 && !state.completed[i]) {
      bar.classList.add('editable')
      const left = element('span', '‹', 'handle'),
        right = element('span', '›', 'handle')
      bar.append(left, label, right)
      let drag
      bar.onpointerdown = (e) => {
        if (drag || e.button !== 0 || !e.isPrimary) return
        e.preventDefault()
        bar.setPointerCapture(e.pointerId)
        actions.lock(true)
        drag = {
          pointer: e.pointerId,
          x: e.clientX,
          width: track.clientWidth,
          side:
            e.target === left ? 'left' : e.target === right ? 'right' : 'move',
        }
      }
      bar.onpointermove = (e) => {
        if (drag?.pointer !== e.pointerId) return
        const delta = Math.round(((e.clientX - drag.x) * span) / drag.width)
        const s = p.s + (drag.side === 'right' ? 0 : delta),
          d =
            p.d +
            (drag.side === 'move' ? 0 : drag.side === 'left' ? -delta : delta)
        try {
          drag.next = delta ? edit(state, mode, i, s, d) : null
          paint(drag.next?.plans[mode] ?? plan)
          actions.warn('')
        } catch (err) {
          drag.next = null
          paint(plan)
          actions.warn(err.message)
        }
      }
      function finish(e, commit) {
        if (drag?.pointer !== e.pointerId) return
        const next = drag.next
        drag = null
        actions.lock(false)
        if (commit && next) actions.commit(next)
        else paint(plan)
      }
      bar.onpointerup = (e) => finish(e, true)
      bar.onlostpointercapture = bar.onpointercancel = (e) => finish(e, false)
    } else {
      bar.append(label)
      bar.onclick = () => actions.detail(i)
    }
    widgets.push({ bar, info, label })
  })
  paint(plan)
  root.append(overlay)
  const key = document.getElementById('yearKey')
  key.replaceChildren()
  for (const y of years.children) {
    const item = element('span', y.dataset.year)
    item.style.setProperty('--swatch', yearColor(+y.dataset.year))
    key.append(item)
  }
  if (recenter && compact.hidden) actions.center()
}
