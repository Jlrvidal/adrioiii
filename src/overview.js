import { illustratePhase } from './planning.js?v=4.2.1'
import { delivery, format, phases, scenarioNames } from './schedule.js'
import { descriptions, guides, icon, day } from './phases.js'
import { element as el, comparison } from './chart.js?v=4.2.1'
const $ = (id) => document.getElementById(id)
function list(title, items, cls) {
  const box = el('section', '', 'phaseGuide ' + cls),
    ul = el('ul')
  for (const item of items) ul.append(el('li', item))
  box.append(el('h3', title), ul)
  return box
}
export function elapsedPercent(plan, now) {
  const first = plan[0].s,
    last = delivery(plan)
  return Math.max(
    0,
    Math.min(100, Math.floor((100 * (now - first)) / (last - first))),
  )
}
export function remaining(end, now) {
  const months = end - Math.floor(now)
  if (months < 0) return 'Fecha prevista superada'
  if (!months) return 'Este mes'
  const y = Math.floor(months / 12),
    m = months % 12
  const parts = []
  if (y) parts.push(y + (y === 1 ? ' año' : ' años'))
  if (m) parts.push(m + (m === 1 ? ' mes' : ' meses'))
  return 'En ' + parts.join(' y ')
}
export function overview(state, mode, now, known, entries, photos, compare) {
  const actual = state.completed.filter(Boolean).length
  const elapsed = elapsedPercent(state.plans.pesimista, now)
  $('elapsedArc').setAttribute('stroke-dashoffset', 100 - elapsed)
  $('elapsedPercent').textContent = elapsed + '%'
  $('count').textContent = known ? actual + ' de 7' : 'Sin datos'
  // Una marca por fase, rellena cuando su hito está confirmado.
  $('countBar').replaceChildren(
    ...state.completed.map((done, i) => {
      const button = el('button')
      button.title = phases[i][1] + (done && known ? ' · Confirmada' : '')
      button.setAttribute('aria-label', button.title)
      button.append(el('i', '', done && known ? 'on' : ''))
      button.onclick = () => detail(i)
      return button
    }),
  )
  for (const [scenario, id] of [
    ['pesimista', 'late'],
    ['optimista', 'early'],
  ]) {
    const end = delivery(state.plans[scenario])
    const next = format(end)
    if ($(id).textContent !== next) {
      if (
        $(id).textContent &&
        matchMedia('(prefers-reduced-motion:no-preference)').matches
      )
        $(id).animate(
          [
            { opacity: 0.4, transform: 'translateY(4px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 300 },
        )
      $(id).textContent = next
    }
    $(id + 'Delta').textContent = remaining(end, now)
  }
  function detail(i) {
    phaseDetail(i, state, mode, entries, photos, compare)
  }
  return detail
}

export function phaseDetail(i, state, mode, entries, photos, compare = false) {
  const p = state.plans[mode][i],
    box = $('phaseBody')
  $('phaseDialogTitle').textContent = phases[i][1]
  box.replaceChildren(
    icon(i),
    el('small', descriptions[i][0]),
    el('p', descriptions[i][2], 'phaseLead'),
    el(
      'p',
      (state.completed[i]
        ? 'Periodo confirmado: '
        : 'Previsión ' + scenarioNames[mode] + ': ') +
        format(p.s) +
        ' – ' +
        format(p.s + p.d) +
        ' · ' +
        p.d +
        ' meses.',
      'phaseWhen',
    ),
    list('Qué se suele hacer', guides[i].work, 'work'),
    list('Qué puede acelerarla', guides[i].faster, 'faster'),
    list('Qué puede retrasarla', guides[i].slower, 'slower'),
    el(
      'p',
      (i
        ? 'Empieza cuando avanza la fase de ' +
          descriptions[i - 1][1].toLowerCase() +
          ', y puede solaparse con ella. '
        : 'Es la primera fase de la obra. ') +
        (i < 6
          ? 'Después viene: ' + phases[i + 1][1].toLowerCase() + '.'
          : 'Es el último paso antes de recibir las llaves.'),
      'phaseNote',
    ),
  )
  if (compare) {
    const c = comparison(state, i)
    box
      .querySelector('.phaseWhen')
      .replaceChildren(
        ...(state.completed[i] ? [el('strong', 'Periodo confirmado')] : []),
        el('span', 'Realista · ' + c.real),
        el('span', 'Optimista · ' + c.opt),
        el(
          'strong',
          c.difference === 'Mismo fin'
            ? 'Mismo fin en ambos escenarios'
            : 'La previsión optimista termina ' + c.difference,
        ),
      )
  }
  // Enlace al álbum filtrado por esta fase, si tiene fotos.
  const shots = photos?.phaseCount(i) ?? 0
  if (shots) {
    const go = el(
      'button',
      'Ver las fotos de esta fase (' + shots + ')',
      'phasePhotos',
    )
    go.type = 'button'
    go.onclick = () => {
      $('phaseDialog').close()
      photos.showPhase(i)
    }
    box.querySelector('.phaseWhen').after(go)
  }
  const notes = entries.filter((r) => r.phase === p.id)
  if (notes.length) {
    box.append(el('h3', 'Observaciones de obra'))
    for (const row of notes)
      box.append(
        el('p', day(row.observed) + ' · ' + row.title + ' — ' + row.body),
      )
  }
  box.append(
    el(
      'small',
      'Tareas habituales en una obra de este tipo. El orden exacto y los detalles dependen del proyecto.',
      'phaseDisclaimer',
    ),
  )
  illustratePhase(i)
  $('phaseDialog').showModal()
  $('phaseDialog').scrollTop = 0
}
