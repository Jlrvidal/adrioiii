import { element } from './chart.js?v=3.4.0'
import { day } from './phases.js'
import { jpegSource } from './photos.js?v=3.4.0'

export function moderation(db, published, reveal) {
  const panel = document.getElementById('photoModeration')
  const list = document.getElementById('pendingPhotos')
  const status = document.getElementById('moderationStatus')
  let admin = false
  let generation = 0
  // Foto que llega desde el enlace del correo (?revisar=<id>).
  let target = null
  let signature
  const dialog = document.getElementById('pendingDialog')
  const large = document.getElementById('pendingLarge')
  dialog.onclose = () => large.removeAttribute('src')
  const log = document.getElementById('modLog'),
    details = document.getElementById('logDetails')
  async function historyLog() {
    if (!admin || !details.open) return
    const { data, error } = await db.rpc('adrio_moderation_log')
    if (!admin) return
    log.replaceChildren()
    if (error || !data?.length)
      log.textContent = error
        ? 'Registro no disponible. Comprueba la migración 008.'
        : 'Sin decisiones registradas.'
    else
      for (const row of data)
        log.append(
          element(
            'p',
            new Date(row.decided_at).toLocaleString('es-ES', {
              timeZone: 'Europe/Madrid',
            }) +
              ' · ' +
              row.decision +
              ' · Foto del ' +
              day(row.photo_day),
          ),
        )
  }
  details.ontoggle = historyLog

  async function refresh() {
    if (!admin) return
    const current = ++generation
    const { data, error } = await db.rpc('adrio_pending_photos')
    if (!admin || current !== generation) return
    if (error) {
      signature = null
      list.replaceChildren('No se pudieron consultar las fotos pendientes.')
      return
    }
    document.getElementById('pendingCount').textContent = data.length
      ? '(' + data.length + ')'
      : ''
    const next = JSON.stringify(data)
    if (signature === next && !target) return
    signature = next
    list.replaceChildren()
    if (!data.length) list.textContent = 'No hay fotos pendientes.'
    for (const row of data) {
      const entry = element('article')
      entry.dataset.id = row.id
      const image = element('img')
      const approve = element('button', 'Aprobar')
      const reject = element('button', 'Rechazar')
      image.alt = 'Foto pendiente del ' + day(row.submitted_on)
      const date = element('time', day(row.submitted_on))
      date.dateTime = row.submitted_on
      const actions = element('div', '', 'actions')
      actions.append(approve, reject)
      const zoom = element('button', '', 'reviewPhoto')
      zoom.title = 'Ampliar foto pendiente'
      zoom.disabled = approve.disabled = true
      zoom.append(image)
      zoom.onclick = () => {
        if (admin && image.src) {
          large.src = image.src
          dialog.showModal()
        }
      }
      entry.append(zoom, date, actions)
      list.append(entry)
      db.rpc('adrio_pending_photo', { id: row.id }).then(({ data, error }) => {
        if (!admin || !entry.isConnected) return
        if (error || !data) {
          zoom.replaceWith(element('p', 'Foto no disponible.'))
          signature = null
        } else {
          image.src = jpegSource(data)
          zoom.disabled = approve.disabled = false
        }
      })

      async function decide(action) {
        if (!admin) return
        approve.disabled = reject.disabled = true
        status.textContent = ''
        const { error } = await db.rpc('adrio_' + action + '_photo', {
          id: row.id,
        })
        if (!admin) return
        if (error) {
          status.textContent = error.message
          approve.disabled = reject.disabled = false
          return
        }
        status.textContent =
          action === 'approve' ? 'Foto aprobada.' : 'Foto rechazada.'
        await Promise.all([
          refresh(),
          historyLog(),
          action === 'approve' && published(),
        ])
      }
      approve.onclick = () => decide('approve')
      reject.onclick = () => decide('reject')
    }
    if (target) {
      reveal()
      const entry = [...list.children].find((e) => e.dataset.id === target)
      target = null
      const url = new URL(location.href)
      url.searchParams.delete('revisar')
      history.replaceState(null, '', url)
      if (entry) {
        entry.classList.add('reviewFocus')
        status.textContent = 'Esta es la foto del aviso.'
        entry.scrollIntoView({ block: 'center' })
      } else {
        status.textContent = 'La foto del aviso ya se ha revisado.'
        panel.scrollIntoView({ block: 'start' })
      }
    }
  }

  return {
    refresh,
    // El enlace del correo apunta a una foto concreta de la cola.
    focus(id) {
      target = id
      if (admin) refresh()
    },
    waiting: () => Boolean(target),
    setAdmin(value) {
      if (admin === value) return
      admin = value
      panel.hidden = !admin
      if (admin) refresh()
      else {
        generation++
        signature = null
        dialog.close()
        large.removeAttribute('src')
        log.replaceChildren()
        details.open = false
        document.getElementById('pendingCount').textContent = ''
        list.replaceChildren()
        status.textContent = ''
      }
    },
  }
}
