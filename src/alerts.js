import { summary } from './news.js?v=4.1.0'

const $ = (id) => document.getElementById(id)
const kinds = ['photo', 'entry', 'comment', 'plan']

// Una marca por categoría evita que una sincronización parcial oculte otros avisos.
export function collectUpdates(events, marks) {
  const next = { ...marks },
    fresh = []
  for (const event of events) {
    const since = marks[event.type]
    if (!Number.isFinite(since) || event.at <= since) continue
    next[event.type] = Math.max(next[event.type], event.at)
    fresh.push({
      ...event,
      times: (event.times || [event.at]).filter((at) => at > since),
    })
  }
  return { marks: next, message: summary(fresh, 1) }
}
export function alerts() {
  const key = 'adrio:alerts:' + location.pathname
  const boxes = [...$('alertForm').querySelectorAll('fieldset input')]
  const dialog = $('preferences'),
    native = $('systemAlerts'),
    status = $('alertStatus')
  const supported =
    'Notification' in window &&
    'serviceWorker' in navigator &&
    window.isSecureContext
  const tag =
    'adrio-shell:' + new URL('./', location.href).pathname + ':updates'
  $('nativeRow').hidden = !supported
  let prefs,
    latest = []
  function read() {
    prefs = { marks: {}, system: false }
    try {
      const data = JSON.parse(localStorage.getItem(key))
      for (const type of kinds)
        if (Number.isFinite(data?.marks?.[type]))
          prefs.marks[type] = data.marks[type]
      prefs.system = data?.system === true
    } catch {}
    $('alertsOpen').classList.toggle(
      'subscribed',
      Object.keys(prefs.marks).length > 0,
    )
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(prefs))
      return true
    } catch {
      return false
    }
  }
  read()
  window.addEventListener('storage', (e) => {
    if (e.key === key || !e.key) read()
  })
  function reflect() {
    for (const box of boxes) box.checked = box.value in prefs.marks
    native.checked =
      supported && prefs.system && Notification.permission === 'granted'
    $('stopAlerts').disabled = !Object.keys(prefs.marks).length
    $('alertsOpen').classList.toggle('subscribed', !$('stopAlerts').disabled)
  }
  $('alertsOpen').onclick = () => {
    reflect()
    status.textContent = ''
    dialog.showModal()
  }
  $('stopAlerts').onclick = () => {
    prefs = { marks: {}, system: false }
    $('bulletin').hidden = true
    const saved = save()
    reflect()
    status.textContent = saved
      ? 'Avisos desactivados.'
      : 'No se pudo guardar la preferencia del dispositivo.'
    if (supported)
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => reg?.getNotifications({ tag }))
        .then((notifications) => notifications?.forEach((n) => n.close()))
        .catch(() => {})
  }
  $('alertForm').onsubmit = async (e) => {
    e.preventDefault()
    const types = boxes.filter((b) => b.checked).map((b) => b.value)
    if (!types.length) {
      $('stopAlerts').onclick()
      return
    }
    const request = supported && native.checked
    let granted = false
    if (request)
      try {
        granted = (await Notification.requestPermission()) === 'granted'
      } catch {}
    const marks = {}
    for (const type of types)
      marks[type] =
        prefs.marks[type] ??
        latest
          .filter((ev) => ev.type === type)
          .reduce((max, ev) => Math.max(max, ev.at), Date.now())
    prefs = { marks, system: granted }
    const saved = save()
    reflect()
    status.textContent = !saved
      ? 'Avisos activos solo hasta cerrar esta pestaña.'
      : request && !granted
        ? 'Avisos guardados en el portal. El navegador no ha concedido permiso para notificaciones.'
        : 'Avisos guardados en este dispositivo.'
  }
  $('closeBulletin').onclick = () => ($('bulletin').hidden = true)
  function go() {
    $('bulletin').hidden = true
    if (!document.querySelector('dialog[open]') && !$('moreNews').hidden)
      $('moreNews').click()
  }
  $('readBulletin').onclick = go
  navigator.serviceWorker?.addEventListener('message', (e) => {
    if (e.data === 'adrio:updates') go()
  })
  return (events) => {
    latest = events
    if (!Object.keys(prefs.marks).length || document.hidden) return
    const update = collectUpdates(events, prefs.marks)
    if (!update.message) return
    prefs.marks = update.marks
    save()
    $('readBulletin').textContent = 'Novedades · ' + update.message + ' ↗'
    $('bulletin').hidden = false
    if (supported && prefs.system && Notification.permission === 'granted')
      navigator.serviceWorker
        .getRegistration()
        .then((reg) =>
          reg?.showNotification('Adrio III · Novedades', {
            body: update.message,
            tag,
            icon: './assets/icon-192.png',
          }),
        )
        .catch(() => {})
  }
}
