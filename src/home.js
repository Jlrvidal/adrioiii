import { dailyFrames } from './series.js?v=4.7.0'
import { element as el } from './chart.js?v=4.7.0'
import { constructionAt } from './simulation.js?v=4.7.0'
import { delivery, format, today } from './schedule.js'
import { descriptions, day } from './phases.js'
import {
  floorNames,
  homeLabel,
  homePlan,
  normalizeHome,
  homeActivity,
} from './home-data.js?v=4.7.0'
import { homeKey, sealHome, unsealHome } from './home-storage.js?v=4.7.0'

const $ = (id) => document.getElementById(id)
const text = (id, value) => {
  $(id).textContent = value
}
const idleMs = 10 * 60 * 1000
const fields = {
  portal: 'homePortal',
  level: 'homeLevel',
  door: 'homeDoor',
  rooms: 'homeRooms',
  area: 'homeArea',
  garage: 'homeParking',
  space: 'homeSpace',
  locker: 'homeStorage',
  box: 'homeBox',
}
const surface = (n) =>
  (n / 100).toLocaleString('es-ES', { maximumFractionDigits: 2 })
const storageKey = homeKey + ':' + location.pathname.replace(/index\.html$/, '')
function saved() {
  try {
    return localStorage.getItem(storageKey)
  } catch {
    return undefined
  }
}

export function residence({ gallery, book, notes, explorer, store, schedule }) {
  const dialog = $('homeDialog'),
    remember = $('homeSave'),
    apply = $('homeApply')
  let profile = null,
    unlocking = false,
    epoch = 0,
    timer,
    since = 0,
    openedWith
  const previous = store()?.stamp ? delivery(schedule().plans.pesimista) : null
  try {
    since =
      Number(localStorage.getItem('adrio:lastVisit:' + location.pathname)) || 0
  } catch {}
  const options = (id, names, first = 0) =>
    names.forEach((name, i) => $(id).add(new Option(name, String(first + i))))
  options('homePortal', ['Elige', '1', '2', '3'])
  options('homeLevel', ['Elige', ...floorNames], 1)
  for (const d of ['', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'])
    $('homeDoor').add(new Option(d || '—', d))
  options('homeRooms', ['—', '1', '2', '3', '4', '5'])
  for (const id of ['homeParking', 'homeStorage'])
    options(id, ['—', 'Sótano −1', 'Sótano −2'])
  const locationFields = () => ({
    portal: +$('homePortal').value,
    level: +$('homeLevel').value,
    door: $('homeDoor').value,
  })
  function match() {
    const plan = homePlan(locationFields())
    const rooms = $('homeRooms')
    if (plan) rooms.value = plan.rooms
    else if (rooms.disabled) rooms.value = 0
    rooms.disabled = !!plan
    text(
      'homeMatch',
      plan
        ? plan.code + ' · ' + plan.facing + '. Ubicación aproximada en 3D.'
        : 'La maqueta señala tu planta y portal. Solo se resaltan puertas documentadas.',
    )
    $('homeSpace').disabled = !+$('homeParking').value
    $('homeBox').disabled = !+$('homeStorage').value
  }
  for (const id of [
    'homePortal',
    'homeLevel',
    'homeDoor',
    'homeParking',
    'homeStorage',
  ])
    $(id).onchange = match
  function clearSecrets() {
    $('homePassword').value = $('homeConfirm').value = ''
  }
  function clearDialog() {
    epoch++
    openedWith = undefined
    clearSecrets()
    for (const id of Object.values(fields)) {
      const input = $(id)
      if (input.tagName === 'SELECT') input.selectedIndex = 0
      else input.value = ''
      input.disabled = false
    }
    remember.checked = false
    $('homeExtras').open = false
    apply.disabled = false
    text('homeMatch', '')
    text('homeError', '')
    text('homePrivacy', '')
  }
  function privacy() {
    clearSecrets()
    $('homeSecret').hidden = !unlocking && !remember.checked
    $('homeRepeat').hidden = unlocking
    text(
      'homeAdvice',
      unlocking
        ? 'Usa la frase que elegiste en este navegador. Si la has olvidado, puedes borrar la ficha y crear otra.'
        : 'Usa una frase única de al menos 14 caracteres, distinta a tus contraseñas. No se puede recuperar. Evita guardarla en equipos compartidos.',
    )
    text(
      'homePrivacy',
      remember.disabled
        ? 'Solo disponible en modo temporal en este navegador.'
        : remember.checked
          ? 'Solo se guarda aquí. Se bloquea al ocultar la pestaña o tras 10 min sin actividad.'
          : (openedWith ? 'Se eliminará la copia cifrada al aplicar. ' : '') +
            'Modo temporal. La ficha se descarta al cambiar de pestaña, recargar o tras 10 min sin actividad.',
    )
    apply.textContent = unlocking
      ? 'Desbloquear'
      : remember.checked
        ? 'Cifrar y guardar'
        : 'Ver mi vivienda'
  }
  remember.onchange = privacy
  // Cambiar cualquier campo durante Web Crypto cancela ese guardado.
  dialog.addEventListener('input', () => {
    if (!apply.disabled) return
    epoch++
    apply.disabled = false
  })
  function arm() {
    if (!profile && !dialog.open) return
    clearTimeout(timer)
    timer = setTimeout(lock, idleMs)
  }
  $('homeEdit').onclick = () => {
    clearDialog()
    openedWith = saved()
    unlocking = openedWith != null && !profile
    $('homeFields').hidden = unlocking
    text('homeDialogTitle', unlocking ? 'Desbloquear ficha' : 'Mi vivienda')
    if (profile) {
      for (const [key, id] of Object.entries(fields)) {
        const value = profile[key]
        $(id).value =
          key === 'area' && value
            ? surface(value)
            : ['area', 'space', 'box'].includes(key) && !value
              ? ''
              : value
      }
      $('homeExtras').open = !!(profile.garage || profile.locker)
    }
    remember.disabled = !globalThis.crypto?.subtle || openedWith === undefined
    remember.checked = !unlocking && openedWith != null
    if (!unlocking) match()
    privacy()
    dialog.showModal()
    dialog.scrollTop = 0
    $(unlocking ? 'homePassword' : 'homePortal').focus({ preventScroll: true })
    arm()
  }
  dialog.addEventListener('close', () => {
    if (!dialog.open) {
      clearDialog()
      if (!profile) clearTimeout(timer)
    }
  })
  function read() {
    const raw = $('homeArea').value.trim()
    const number = (id) =>
      $(id).disabled
        ? 0
        : /^\d{0,3}$/.test($(id).value)
          ? Number($(id).value)
          : NaN
    return normalizeHome({
      ...locationFields(),
      rooms: +$('homeRooms').value,
      area: /^(\d{1,3}([.,]\d{1,2})?)?$/.test(raw)
        ? Math.round(Number(raw.replace(',', '.')) * 100)
        : NaN,
      garage: +$('homeParking').value,
      space: number('homeSpace'),
      locker: +$('homeStorage').value,
      box: number('homeBox'),
    })
  }
  function error(message) {
    text('homeError', message)
    $('homeError').scrollIntoView({ block: 'nearest' })
  }
  apply.onclick = async () => {
    const token = ++epoch
    const persist = remember.checked
    let next
    if (!unlocking) {
      try {
        next = read()
      } catch {
        return error(
          'Elige portal y planta. Comprueba los números y la superficie (hasta dos decimales).',
        )
      }
      if (
        persist &&
        ($('homePassword').value.trim().length < 14 ||
          $('homePassword').value !== $('homeConfirm').value)
      )
        return error(
          'Las dos frases deben coincidir y tener al menos 14 caracteres.',
        )
      if (
        !persist &&
        openedWith != null &&
        !confirm('¿Eliminar la copia cifrada y usar solo la ficha temporal?')
      )
        return
    }
    apply.disabled = true
    text('homeError', '')
    try {
      const pending = unlocking
        ? unsealHome(openedWith, $('homePassword').value)
        : persist
          ? sealHome(next, $('homePassword').value)
          : null
      clearSecrets()
      const result = await pending
      if (token !== epoch || !dialog.open || document.hidden) return
      if (saved() !== openedWith) {
        lock()
        return
      }
      if (unlocking) next = result
      else if (persist) localStorage.setItem(storageKey, result)
      else if (openedWith != null) localStorage.removeItem(storageKey)
      profile = next
      dialog.close()
      clearDialog()
      render()
      arm()
      $('homeLocate').focus({ preventScroll: true })
    } catch {
      if (token === epoch)
        error(
          unlocking
            ? 'No se pudo abrir la ficha. Revisa la frase o borra la copia si está dañada.'
            : 'No se pudo guardar la ficha. Comprueba el almacenamiento de este navegador.',
        )
    } finally {
      if (token === epoch) apply.disabled = false
    }
  }
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.type === 'password') {
      e.preventDefault()
      apply.click()
    }
  })
  function lock() {
    clearTimeout(timer)
    profile = null
    if (dialog.open) dialog.close()
    clearDialog()
    gallery.closeHomeSeries()
    explorer.clearHome()
    render()
  }
  $('homeLock').onclick = lock
  $('homeForget').onclick = () => {
    if (!confirm('¿Borrar la ficha de Mi vivienda de este navegador?')) return
    try {
      localStorage.removeItem(storageKey)
    } catch {
      lock()
      text(
        'homeStatus',
        'No se pudo borrar la copia. Revisa los datos del sitio en el navegador.',
      )
      return
    }
    lock()
    text('homeStatus', 'Ficha eliminada de este navegador.')
  }
  window.addEventListener('storage', (e) => {
    if (e.key === storageKey || e.key === null) lock()
  })
  window.addEventListener('pagehide', lock)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (profile || dialog.open)) lock()
  })
  for (const name of ['keydown', 'pointerdown', 'wheel', 'touchstart'])
    document.addEventListener(name, arm, { passive: true, capture: true })
  $('homeLocate').onclick = () =>
    explorer.locate(profile.level, profile.portal, homePlan(profile)?.footprint)
  $('homePhotos').onclick = () =>
    explorer.zone('portal' + profile.portal, 'ground')
  function portalSeries(mode) {
    const id = 'portal' + profile.portal
    const frames = dailyFrames(
      gallery.rows().filter((row) => row.zone_id === id),
    )
    if (frames.length > 1)
      gallery.openSeries(
        mode,
        $('home' + (mode === 'pair' ? 'Compare' : 'Movie')),
        frames,
        'Portal ' + profile.portal,
      )
  }
  $('homeCompare').onclick = () => portalSeries('pair')
  $('homeMovie').onclick = () => portalSeries('time')
  $('homeGarage').onclick = () => explorer.zone('parking', 'b' + profile.garage)
  $('homeLocker').onclick = () => explorer.zone('parking', 'b' + profile.locker)
  function render() {
    const stored = saved() != null
    $('myHome').hidden = false
    $('homeBody').hidden = $('homeLock').hidden = !profile
    $('homeForget').hidden = !stored
    text('homeStatus', '')
    text('homeEdit', profile ? 'Editar' : stored ? 'Desbloquear' : 'Configurar')
    text('homeTitle', profile ? homeLabel(profile) : 'Mi vivienda')
    const feed = $('homeFeed')
    feed.replaceChildren()
    if (!profile) {
      text(
        'homeHint',
        stored
          ? 'Tu ficha está cifrada en este navegador.'
          : 'Localiza tu planta y sigue las fotos y comentarios de tu portal.',
      )
      $('homeDetails').open = false
      for (const id of [
        'homeInfo',
        'homePhaseLabel',
        'homePhase',
        'homeDelivery',
        'homeChange',
        'homeCount',
        'homeFresh',
        'homeGarage',
        'homeLocker',
      ])
        text(id, '')
      for (const id of ['homeGarage', 'homeLocker', 'homeMovie', 'homeCompare'])
        $(id).hidden = true
      return
    }
    const p = profile,
      plan = homePlan(p)
    text(
      'homeHint',
      [
        'Mi vivienda',
        p.rooms
          ? p.rooms === 1
            ? '1 dormitorio'
            : p.rooms + ' dormitorios'
          : '',
        p.area ? surface(p.area) + ' m² útiles' : '',
        stored ? 'Ficha cifrada · Abierta' : 'Ficha temporal',
      ]
        .filter(Boolean)
        .join(' · '),
    )
    text('homeLock', stored ? 'Bloquear' : 'Cerrar ficha')
    const state = schedule(),
      phase = constructionAt(state, today()),
      estimate = delivery(state.plans.pesimista)
    const source = store()?.source
    text('homePhaseLabel', phase.label)
    text(
      'homePhase',
      phase.active.map((i) => descriptions[i][1]).join(' · ') ||
        (!phase.progress.some((x) => x != null)
          ? descriptions[0][1]
          : 'Sin fase activa'),
    )
    text('homeDelivery', format(estimate))
    text(
      'homeChange',
      source === 'cached'
        ? 'Última copia local'
        : source !== 'remote'
          ? 'Calendario inicial'
          : previous != null && estimate !== previous
            ? 'Antes, ' + format(previous)
            : '',
    )
    const { rows, fresh, items } = homeActivity(
      p,
      gallery.rows(),
      book.rows,
      notes.items(),
      since,
    )
    text(
      'homeCount',
      gallery.ready()
        ? rows.length === 1
          ? '1 foto'
          : rows.length + ' fotos'
        : 'Sin conexión al álbum',
    )
    text(
      'homeFresh',
      fresh
        ? (fresh === 1 ? '1 nueva' : fresh + ' nuevas') + ' desde tu visita'
        : '',
    )
    $('homeMovie').hidden = $('homeCompare').hidden =
      dailyFrames(rows).length < 2
    text('homePhotos', rows.length ? 'Ver fotos' : 'Ver portal en el mapa')
    for (const [id, title, level, n] of [
      ['homeGarage', 'Garaje', p.garage, p.space],
      ['homeLocker', 'Trastero', p.locker, p.box],
    ]) {
      $(id).hidden = !level
      text(id, level ? title + ' −' + level + (n ? ' · n.º ' + n : '') : '')
    }
    text(
      'homeInfo',
      (plan
        ? plan.code + ' · ' + plan.facing + '. Posición aproximada.'
        : 'La maqueta identifica la planta y el portal. Falta la ubicación de esta puerta.') +
        ' Las previsiones corresponden al edificio completo.',
    )
    if (!items.length)
      feed.append(el('small', 'Sin comentarios disponibles para este portal.'))
    for (const item of items.slice(0, 6)) {
      const line = el('p')
      line.append(el('time', day(item.date)), el('span', item.text))
      feed.append(line)
    }
  }
  render()
  return render
}
