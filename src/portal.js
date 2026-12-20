import { guidance } from './guides.js?v=4.8.0'
import { residence } from './home.js?v=4.8.0'
import {
  defaults,
  scenarioNames,
  phases,
  edit,
  complete,
  correctMilestone,
  decode,
  delivery,
  today,
  monthISO,
  offsetOf,
  format,
} from './schedule.js'
import { administration, panel } from './admin.js?v=4.8.0'
import { security } from './security.js?v=4.8.0'
import { backup } from './backup.js?v=4.8.0'
import { connect } from './backend.js'
import { ScheduleStore } from './sync.js?v=4.8.0'
import { renderChart, element } from './chart.js?v=4.8.0'
import { diary } from './diary.js?v=4.8.0'
import { album, comments } from './album.js?v=4.8.0'
import { moderation } from './moderation.js?v=4.8.0'
import { overview, phaseDetail } from './overview.js?v=4.8.0'
import { alerts } from './alerts.js?v=4.8.0'
import { buildingExplorer } from './explorer.js?v=4.8.0'
import { portalTools } from './tools.js?v=4.8.0'
import { news } from './news.js?v=4.8.0'
import { planning } from './planning.js?v=4.8.0'
import { day } from './phases.js'
const $ = (id) => document.getElementById(id)
const showNews = news(alerts())
const phone = matchMedia('(max-width: 720px)')
guidance(phone)
const scale = $('scale')
scale.value = phone.matches ? '3' : '1'
phone.onchange = () => {
  scale.value = phone.matches ? '3' : '1'
  extrasChanged()
}
scale.onchange = extrasChanged
const explorer = planning((value) => {
  scale.value = value
  extrasChanged()
})
$('phaseDialog').addEventListener(
  'click',
  (e) => {
    if (e.target.closest('.phasePhotos')) explorer.close()
  },
  true,
)
$('quickReview').addEventListener('click', explorer.close, true)
const sections = [...document.querySelectorAll('.navlinks a')].map((link) => [
  link,
  document.querySelector(link.hash),
])
let activeSection, sectionFrame
function currentSection() {
  sectionFrame = 0
  const edge = Math.max(80, Math.min(220, window.innerHeight * 0.32))
  const active =
    !$('admin').hidden && $('admin').getBoundingClientRect().top <= edge
      ? null
      : window.scrollY + innerHeight >=
          document.documentElement.scrollHeight - 2
        ? sections.at(-1)
        : sections.findLast(
            ([, section]) => section.getBoundingClientRect().top <= edge,
          )
  if (activeSection === active) return
  activeSection?.[0].removeAttribute('aria-current')
  active?.[0].setAttribute('aria-current', 'location')
  activeSection = active
}
function scheduleSection() {
  if (!sectionFrame) sectionFrame = requestAnimationFrame(currentSection)
}
window.addEventListener('scroll', scheduleSection, { passive: true })
window.addEventListener('resize', scheduleSection)
// Las fotos y los capítulos pueden desplazar la sección visible sin hacer scroll.
if ('ResizeObserver' in window) {
  const size = new ResizeObserver(scheduleSection)
  for (const [, section] of sections) size.observe(section)
}
currentSection()
if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed')
        reveal.unobserve(entry.target)
      }
  })
  for (const [, section] of sections)
    if (section.id !== 'portada') reveal.observe(section)
}
const requestedScenario = new URL(location.href).searchParams.get('escenario')
let mode = requestedScenario === 'optimista' ? 'optimista' : 'pesimista'
let visitorPreview = false,
  compare = requestedScenario === 'comparar',
  gallery,
  moderator,
  notes,
  book,
  extraVersion = 0,
  extraLoading = false,
  lastExtra = -1,
  refreshHome = () => {},
  refreshExplorer = () => {}
let api,
  store,
  configError = '',
  signedIn = false,
  identity = 0,
  preview,
  previewBase,
  checkedUser
const fallback = defaults(),
  system = matchMedia('(prefers-color-scheme: dark)')
try {
  $('theme').value = localStorage.getItem('adrio:theme') ?? 'system'
} catch {}
function theme() {
  document.documentElement.dataset.theme =
    $('theme').value === 'system'
      ? system.matches
        ? 'dark'
        : 'light'
      : $('theme').value
}
theme()
system.onchange = theme
$('theme').onchange = () => {
  theme()
  try {
    localStorage.setItem('adrio:theme', $('theme').value)
  } catch {}
}
const warn = (t) => {
  $('warning').textContent = t
}
function safe(action) {
  return async (...args) => {
    try {
      return await action(...args)
    } catch (e) {
      warn(e.message)
      $('notice').textContent = e.message
    }
  }
}
function commit(next) {
  warn('')
  store.stage(next)
}
function manual(state, enabled) {
  $('manual').replaceChildren()
  if (!enabled) return
  state.plans[mode].forEach((p, i) => {
    const row = element('div', '', 'edit')
    row.append(element('strong', phases[i][1]), element('br'))
    for (const side of ['Inicio', 'Fin']) {
      const label = element('label', side),
        input = element('input')
      input.type = 'month'
      input.value = monthISO(side === 'Inicio' ? p.s : p.s + p.d)
      input.disabled = state.completed[i]
      input.onchange = safe(() => {
        const n = offsetOf(input.value)
        commit(
          edit(
            state,
            mode,
            i,
            side === 'Inicio' ? n : p.s,
            side === 'Fin' ? n - p.s : p.d,
          ),
        )
      })
      label.append(input)
      row.append(label)
    }
    const done = element(
      'button',
      state.completed[i] ? 'Hito confirmado' : 'Confirmar fase completada',
    )
    done.disabled = state.completed[i]
    done.onclick = safe(() => {
      if (confirm('¿Confirmar y bloquear estas fechas en ambos escenarios?'))
        commit(complete(state, mode, i))
    })
    row.append(done)
    if (state.completed[i]) {
      const correction = element('details'),
        summary = element('summary', 'Corregir fechas confirmadas')
      correction.append(summary)
      const dates = ['Inicio real', 'Fin real'].map((title, j) => {
        const label = element('label', title),
          input = element('input')
        input.type = 'month'
        input.value = monthISO(p.s + (j ? p.d : 0))
        label.append(input)
        correction.append(label)
        return input
      })
      const apply = element('button', 'Revisar corrección')
      apply.onclick = safe(() => {
        const next = correctMilestone(
          state,
          i,
          ...dates.map((input) => offsetOf(input.value)),
        )
        inspect(next)
      })
      correction.append(apply)
      row.append(correction)
    }
    $('manual').append(row)
  })
}
const updateAdmin = administration(() => store)
let mfa
let lastState, lastMode, lastEnabled, lastDay
// El croquis ya está en el HTML antes de cargar los módulos. No esperar al álbum,
// a una duración mínima ni a la red si ya hay una copia pública en el dispositivo.
const cover = $('portada')
function revealModel() {
  clearTimeout(sketchTimeout)
  cover.classList.remove('sketching')
}
const sketchTimeout = setTimeout(revealModel, 2600)
cover.addEventListener('pointerdown', revealModel, { once: true })
cover.addEventListener('focusin', revealModel, { once: true })
function render() {
  if (store?.editing) return
  const state = (visitorPreview ? store?.published : store?.state) ?? fallback,
    now = today(),
    enabled = Boolean(
      !visitorPreview &&
        store?.admin &&
        store.revision !== null &&
        !store.conflict &&
        !store.busy,
    )
  $('status').textContent =
    store?.draft && !visitorPreview
      ? 'Borrador sin publicar'
      : store?.stamp
        ? store.source === 'cached'
          ? 'Última publicación disponible'
          : 'Publicación sincronizada'
        : 'Calendario orientativo inicial, pendiente de publicación.'
  $('diag').textContent =
    configError ||
    (api?.normalized ? 'Se normalizó la ruta de la API. ' : '') +
      (store?.message || 'Sin conexión')
  const canModerate = Boolean(store?.admin && !visitorPreview)
  gallery?.setAdmin(canModerate)
  moderator?.setAdmin(canModerate)
  book?.setAdmin(canModerate)
  notes?.setAdmin(Boolean(store?.admin && !visitorPreview))
  // El estado normal no aporta nada al visitante: solo se muestra si hay algo
  // que avisar (borrador, copia guardada, calendario sin publicar).
  $('status').classList.toggle(
    'srOnly',
    $('status').textContent === 'Publicación sincronizada',
  )
  if (gallery) {
    showNews(gallery, book, notes, store)
    book.sync(gallery, store)
  }
  gallery?.updateSchedule(now)
  if (gallery) {
    refreshExplorer()
    refreshHome()
  }
  if (store?.stamp || store?.loadFailed || !api) revealModel()
  const updated = lastUpdate()
  $('stamp').textContent = updated
    ? 'Última actualización: ' + day(updated)
    : store?.loadFailed || configError
      ? 'No se ha podido actualizar el seguimiento.'
      : 'Consultando la publicación…'
  $('login').hidden = signedIn
  $('logout').hidden = !signedIn
  $('admin').hidden = !store?.admin || visitorPreview
  $('returnEdit').hidden = !store?.admin || !visitorPreview
  $('login').disabled = false
  $('discard').disabled = !store?.draft || store.busy
  $('reset').disabled =
    $('import').disabled =
    $('history').disabled =
      !enabled || store.busy || Boolean(store.draft)
  updateAdmin(store, canModerate)
  mfa?.update()
  for (const m of [...Object.keys(scenarioNames), 'comparar'])
    $(scenarioNames[m] ?? m).setAttribute(
      'aria-pressed',
      String(m === (compare ? 'comparar' : mode)),
    )
  $('today').textContent =
    'Hoy · ' +
    new Date().toLocaleDateString('es-ES', {
      dateStyle: 'long',
      timeZone: 'Europe/Madrid',
    })
  $('compareKey').hidden = !compare || scale.value === 'list'
  $('toolhint').textContent =
    scale.value === 'list'
      ? 'Pulsa una fase para ver los detalles.'
      : enabled && !compare
        ? scale.value === '1'
          ? 'Arrastra las barras para editar o pulsa el nombre de la fase para ver los detalles.'
          : 'Para editar las barras, cambia la vista a Meses.'
        : 'Pulsa una fase o su barra para ver qué incluye.'
  if (
    lastState !== state ||
    lastMode !== mode ||
    lastEnabled !== enabled ||
    lastDay !== now ||
    lastExtra !== extraVersion
  ) {
    const detail = overview(
      state,
      mode,
      now,
      Boolean(store?.stamp),
      book?.rows ?? [],
      gallery,
      compare,
    )
    renderChart($('chart'), state, mode, now, enabled && !compare, {
      scale: scale.value,
      center: explorer.center,
      photoDays: gallery?.dates() ?? [],
      openMonth: explorer.openMonth,
      jump: explorer.jump,
      compare,
      detail: explorer.selectPhase,
      lock: (v) => {
        store.editing = v
      },
      commit: safe(commit),
      warn,
    })
    explorer.update({
      state,
      mode,
      now,
      compare,
      gallery,
      detail,
      canSync: !store?.draft || visitorPreview,
    })
    manual(state, enabled && !compare)
    lastState = state
    lastMode = mode
    lastEnabled = enabled
    lastExtra = extraVersion
    lastDay = now
  }
}
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
const bars = () => [...document.querySelectorAll('#chart .bar')]
for (const m of [...Object.keys(scenarioNames), 'comparar'])
  $(scenarioNames[m] ?? m).onclick = () => {
    const animate = motion.matches && !store?.admin && scale.value !== 'list'
    const before = animate
      ? bars().map(({ style }) => ({ left: style.left, width: style.width }))
      : []
    compare = m === 'comparar'
    mode = compare ? 'pesimista' : m
    extraVersion++
    render()
    if (animate && compare)
      for (const bar of document.querySelectorAll('#chart .secondBar')) {
        const first = bar.previousElementSibling
        bar.animate(
          [
            { left: first.style.left, width: first.style.width, opacity: 0 },
            { left: bar.style.left, width: bar.style.width, opacity: 0.9 },
          ],
          { duration: 420, easing: 'ease-out' },
        )
      }
    if (animate)
      bars().forEach((bar, i) => {
        const { style } = bar
        const next = { left: style.left, width: style.width }
        if (
          before[i] &&
          (before[i].left !== next.left || before[i].width !== next.width)
        )
          bar.animate([before[i], next], {
            duration: 420,
            easing: 'cubic-bezier(.2,.7,.25,1)',
          })
      })
  }
for (const button of document.querySelectorAll('.forecast')) {
  button.onclick = () => {
    const tab = $(button.dataset.scenario)
    tab.click()
    tab.focus({ preventScroll: true })
    $('calendario').scrollIntoView({
      behavior: motion.matches ? 'smooth' : 'instant',
    })
  }
}
$('goEdit').onclick = () => {
  if (compare) $('realista').click()
  scale.value = '1'
  extrasChanged()
  $('calendario').scrollIntoView()
}
$('viewAsVisitor').onclick = () => {
  visitorPreview = true
  extraVersion++
  render()
  window.scrollTo(0, 0)
}
$('returnEdit').onclick = () => {
  visitorPreview = false
  extraVersion++
  render()
  $('admin').scrollIntoView()
}
try {
  api = connect(window.ADRIO, window.supabase)
  mfa = security(
    api,
    () => store?.admin && !visitorPreview && gallery?.modern(),
  )
  const storage = {
    getItem: (k) => localStorage.getItem(k),
    setItem: (k, v) => localStorage.setItem(k, v),
    removeItem: (k) => localStorage.removeItem(k),
  }
  store = new ScheduleStore(api, storage, render)
  store.loadCache()
} catch (e) {
  configError = e.message
  if (!window.ADRIO) {
    const cachedStore = new ScheduleStore(
      {
        scope: document.querySelector('meta[name=adrio-cache-origin]').content,
      },
      localStorage,
      render,
    )
    cachedStore.loadCache()
    if (cachedStore.stamp) store = cachedStore
  }
}
// Fecha más reciente entre calendario, fotos, observaciones y comentarios.
function lastUpdate() {
  const madrid = (iso) =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(
      new Date(iso),
    )
  const days = [
    store?.stamp && madrid(store.stamp),
    gallery?.latestPublication(madrid),
    ...(book?.rows ?? []).map((r) => madrid(r.published_at)),
    notes?.latest() && madrid(notes.latest()),
  ].filter(Boolean)
  return days.sort().at(-1)
}
function extrasChanged() {
  extraVersion++
  render()
}
notes = comments(api?.db, () => {
  book?.redraw()
  extrasChanged()
})
book = diary(api, extrasChanged, notes)
const publishedSchedule = () => store?.published ?? fallback
gallery = album(api?.db, extrasChanged, publishedSchedule, (i) =>
  phaseDetail(i, publishedSchedule(), 'pesimista', book.rows, gallery),
)
const modelExplorer = buildingExplorer(
  gallery,
  publishedSchedule,
  () => store,
  book,
)
refreshExplorer = modelExplorer.refresh
refreshHome = residence({
  gallery,
  book,
  notes,
  explorer: modelExplorer,
  store: () => store,
  schedule: publishedSchedule,
})
portalTools({
  gallery,
  book,
  notes,
  schedule: publishedSchedule,
  store: () => store,
  openPhase: (i) =>
    phaseDetail(i, publishedSchedule(), 'pesimista', book.rows, gallery),
})
moderator = moderation(api?.db, gallery.refresh, () => panel('picturesPanel'))
$('backup').onclick = () => backup(api, store, gallery, book, notes)
const review = new URLSearchParams(location.search).get('revisar')
if (/^[0-9a-f-]{36}$/i.test(review || '')) moderator.focus(review)
async function extras() {
  if (extraLoading || document.hidden || store?.editing || viewingEdit()) return
  extraLoading = true
  try {
    await Promise.all([
      book.refresh(),
      gallery.refresh(),
      notes.refresh(),
      moderator.refresh(),
    ])
  } finally {
    extraLoading = false
  }
}
function viewingEdit() {
  return Boolean(
    document.querySelector('dialog[open]') ||
      $('manual').contains(document.activeElement),
  )
}
function refresh() {
  if (api && !document.hidden && !viewingEdit()) store?.refresh()
}
async function verifyOwner(seq) {
  try {
    const ok = await api.authorized()
    if (seq !== identity) return
    api.owner = ok === true ? checkedUser : null
    store.authorize(ok === true)
    $('notice').textContent =
      ok === true ? '' : 'Sesión con acceso de solo lectura.'
    if (!ok) await mfa.prompt().catch(() => {})
    await store.refresh()
  } catch {
    if (seq === identity) {
      store.authorize(false)
      $('notice').textContent =
        'No se pudo verificar el permiso de administración.'
    }
  }
}
if (api) {
  store.viewingEdit = viewingEdit
  api.auth.onAuthStateChange((event, session) => {
    const uid = session?.user?.id,
      seq = ++identity
    signedIn = Boolean(uid)
    mfa.session(session)
    if (uid !== checkedUser || !uid) {
      store.authorize(false)
      api.owner = null
      $('notice').textContent = ''
      for (const id of ['versions', 'preview', 'reviewDialog', 'pendingDialog'])
        $(id).close()
    }
    if (!uid) visitorPreview = false
    checkedUser = uid
    render()
    // Enlace de un aviso por correo sin sesión: pedir acceso directamente.
    if (event === 'INITIAL_SESSION' && !uid && moderator.waiting()) {
      $('login').click()
      $('autherror').textContent =
        'Inicia sesión para revisar la foto pendiente del aviso.'
    }
    if (uid) setTimeout(() => verifyOwner(seq), 0)
    else if (event === 'SIGNED_OUT') store.refresh()
  })
  refresh()
  window.addEventListener('online', () => {
    if (checkedUser && !store.admin) verifyOwner(identity)
    else refresh()
  })
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return
  if (lastDay !== today()) render()
  refresh()
  extras()
})
render()
extras().then(() => {
  if (!$('auth').open && !review) gallery.followLink()
  if (/^#observacion-[a-f0-9-]{36}$/.test(location.hash)) {
    const target = document.getElementById(location.hash.slice(1))
    if (target) {
      target.closest('details').open = true
      target.scrollIntoView()
    }
  }
})
setInterval(() => {
  if (!document.hidden && !store?.editing) {
    render()
    refresh()
    extras()
  }
}, 60000)
$('login').onclick = () => {
  $('autherror').textContent = api
    ? ''
    : 'El acceso está temporalmente fuera de servicio.'
  $('enter').disabled = !api
  $('auth').showModal()
}
$('auth').onclose = () => {
  $('password').value = ''
  $('visible').checked = false
  $('password').type = 'password'
}
$('visible').onchange = () => {
  $('password').type = $('visible').checked ? 'text' : 'password'
}
$('cancel').onclick = () => $('auth').close()
$('authform').onsubmit = async (e) => {
  e.preventDefault()
  if (!api) return
  $('enter').disabled = true
  $('autherror').textContent = 'Verificando…'
  try {
    const { error } = await api.auth.signInWithPassword({
      email: $('email').value.trim(),
      password: $('password').value,
    })
    if (error) throw error
    $('auth').close()
  } catch (e) {
    $('autherror').textContent =
      e.code === 'invalid_credentials'
        ? 'Correo o contraseña incorrectos.'
        : 'No se pudo iniciar sesión. Comprueba la conexión y la configuración de acceso.'
  } finally {
    $('enter').disabled = false
  }
}
$('logout').onclick = safe(async () => {
  if (store.busy) throw Error('Espera a que termine el guardado.')
  const { error } = await api.auth.signOut({ scope: 'local' })
  if (error) throw error
})
$('retry').onclick = () => store.refresh()
$('discard').onclick = safe(() => {
  if (
    confirm(
      '¿Descartar el borrador de este dispositivo y cargar la última publicación?',
    )
  )
    store.discard()
})
function shareURL() {
  const u = new URL(location.pathname, location.origin)
  u.searchParams.set('escenario', compare ? 'comparar' : scenarioNames[mode])
  return u.href
}
$('copy').onclick = safe(async () => {
  await navigator.clipboard.writeText(shareURL())
  $('notice').textContent = 'Enlace copiado.'
})
$('share').onclick = safe(async () => {
  const url = shareURL()
  const plans = (store?.published ?? fallback).plans
  const estimate = compare
    ? 'Entrega realista: ' +
      format(delivery(plans.pesimista)) +
      ' · Entrega optimista: ' +
      format(delivery(plans.optimista))
    : 'Entrega ' + scenarioNames[mode] + ': ' + format(delivery(plans[mode]))
  const text =
    'Seguimiento de Obra Adrio III · ' + estimate + '. Previsión no oficial.'
  if (navigator.share) {
    try {
      await navigator.share({ text, url })
      return
    } catch (e) {
      if (e.name === 'AbortError') return
    }
  }
  window.open(
    'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url),
    '_blank',
    'noopener,noreferrer',
  )
})
$('export').onclick = () => {
  const url = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          { revision: store.revision, state: store.state },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    ),
  )
  const a = element('a')
  a.href = url
  a.download = 'adrio-iii.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function inspect(raw) {
  preview = decode(raw)
  previewBase = store.revision
  $('comparison').replaceChildren()
  for (const [m, name] of Object.entries(scenarioNames)) {
    $('comparison').append(element('h3', name))
    preview.plans[m].forEach((p, i) =>
      $('comparison').append(
        element(
          'p',
          phases[i][1] +
            ' · ' +
            format(p.s) +
            ' – ' +
            format(p.s + p.d) +
            (preview.completed[i] ? ' · Completada' : ''),
        ),
      ),
    )
  }
  $('preview').showModal()
}
$('apply').onclick = safe(() => {
  if (store.revision !== previewBase || store.draft)
    throw Error('La publicación ha cambiado. Abre de nuevo la vista previa.')
  store.stage(preview, true)
  panel('planningPanel')
  $('preview').close()
  $('versions').close()
})
$('back').onclick = () => $('preview').close()
$('reset').onclick = () => inspect(defaults())
$('import').onchange = safe(async (e) => {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  if (f.size > 32768) throw Error('El archivo supera 32 KiB.')
  const raw = JSON.parse(await f.text())
  inspect(raw.state ?? raw)
})
$('history').onclick = safe(async () => {
  const rows = await api.history()
  if (!store.admin) return
  $('list').replaceChildren()
  for (const row of rows) {
    const b = element(
      'button',
      'Revisión ' +
        row.revision +
        ' · ' +
        new Date(row.updated_at).toLocaleString('es-ES'),
    )
    b.onclick = safe(() => inspect(row.state))
    $('list').append(b)
  }
  if (!rows.length) $('list').textContent = 'Sin versiones anteriores.'
  $('versions').showModal()
})

if (!api && !window.ADRIO)
  window.addEventListener('online', () => location.reload(), { once: true })
if ('serviceWorker' in navigator && window.isSecureContext)
  navigator.serviceWorker.register('./sw.js').catch(() => {})
