import { element as el } from './chart.js?v=3.6.0'
import { phases, scenarioNames, format, delivery } from './schedule.js'
const $ = (id) => document.getElementById(id)
export function panel(id) {
  for (const button of document.querySelectorAll('[data-panel]')) {
    const selected = button.dataset.panel === id
    button.setAttribute('aria-pressed', String(selected))
    $(button.dataset.panel).hidden = !selected
  }
}
export function administration(getStore) {
  let reviewed
  panel('planningPanel')
  for (const button of document.querySelectorAll('[data-panel]'))
    button.onclick = () => panel(button.dataset.panel)
  $('manage').onclick = () => $('admin').scrollIntoView()
  $('manageAlbum').onclick = () => $('album').scrollIntoView()
  $('writeComment').onclick = () => {
    $('diario').scrollIntoView()
    $('commentText').focus({ preventScroll: true })
  }
  $('saveDraft').onclick = () => getStore().saveDraft()
  $('reviewDraft').onclick = $('quickReview').onclick = () => {
    const store = getStore()
    if (
      !store?.admin ||
      store.conflict ||
      !store.draft ||
      store.busy ||
      store.revision !== store.draft.base
    )
      return
    reviewed = store.draft
    const box = $('changes')
    box.replaceChildren()
    const old = store.published,
      next = reviewed.state
    for (const [key, name] of Object.entries(scenarioNames)) {
      const a = old.plans[key],
        b = next.plans[key]
      const table = el('table')
      const head = el('tr')
      for (const text of ['Fase', 'Publicada', 'Borrador'])
        head.append(el('th', text))
      table.append(head)
      const period = (p, done) =>
        format(p.s) + ' – ' + format(p.s + p.d) + (done ? ' ✓' : '')
      function add(title, from, to) {
        if (from === to) return
        const row = el('tr')
        row.append(el('th', title), el('td', from), el('td', to))
        table.append(row)
      }
      b.forEach((p, i) =>
        add(
          phases[i][1],
          period(a[i], old.completed[i]),
          period(p, next.completed[i]),
        ),
      )
      add('Entrega', format(delivery(a)), format(delivery(b)))
      if (table.children.length > 1)
        box.append(el('h3', 'Previsión ' + name), table)
    }
    $('reviewInfo').textContent = box.childElementCount
      ? 'Revisión ' +
        reviewed.base +
        ' · ✓ indica un hito confirmado.' +
        (reviewed.restore
          ? ' Esta corrección o restauración puede modificar hitos confirmados.'
          : '')
      : 'No hay diferencias con el calendario publicado.'
    $('publishPlan').disabled = !box.childElementCount
    $('reviewDialog').showModal()
  }
  $('continueEditing').onclick = () => $('reviewDialog').close()
  $('publishPlan').onclick = async () => {
    const store = getStore()
    if (
      !reviewed ||
      reviewed !== store.draft ||
      store.conflict ||
      store.busy ||
      !store.admin
    )
      return
    $('publishPlan').disabled = true
    $('reviewDialog').close()
    await store.publish(reviewed)
    reviewed = null
    if (store.admin && store.draft) {
      panel('planningPanel')
      $('admin').scrollIntoView()
    }
  }
  return (store, active) => {
    $('manage').hidden = !active
    $('draftBar').hidden = !active || !store?.draft
    $('saveDraft').disabled =
      $('reviewDraft').disabled =
      $('quickReview').disabled =
        !active ||
        !store?.draft ||
        store.busy ||
        store.conflict ||
        store.revision !== store.draft.base
    const message = !store?.draft
      ? 'Los cambios se guardan en este dispositivo hasta que los publiques.'
      : store.busy
        ? 'Publicando…'
        : store.conflict
          ? 'Conflicto de versiones. Exporta el borrador antes de descartarlo.'
          : !store.saved
            ? 'No se pudo guardar en este dispositivo. Exporta el borrador.'
            : store.message.startsWith('Publicación sin confirmar')
              ? store.message
              : 'Borrador guardado en este dispositivo · sin publicar'
    $('draft').textContent = $('draftStatus').textContent = message
    if (!active) {
      reviewed = null
      $('reviewDialog').close()
      $('changes').replaceChildren()
      $('comparison').replaceChildren()
      $('list').replaceChildren()
    }
  }
}
