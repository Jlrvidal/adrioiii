import { seriesKey, seriesName } from './series.js?v=4.8.0'
import { day } from './phases.js'

const $ = (id) => document.getElementById(id)
// El mismo recorte centrado que object-fit: cover. La guía no se dibuja en el lienzo.
export function crop(width, height, ratio) {
  const w = Math.min(width, height * ratio),
    h = Math.min(height, width / ratio)
  const scale = Math.min(1, 1600 / Math.max(w, h))
  return [
    (width - w) / 2,
    (height - h) / 2,
    w,
    h,
    Math.max(1, Math.round(w * scale)),
    Math.max(1, Math.round(h * scale)),
  ]
}

export function framingCamera({ photos, source, accept }) {
  const dialog = $('cameraDialog'),
    ref = $('cameraRef'),
    guide = $('cameraGuide'),
    video = $('cameraVideo'),
    shot = $('cameraShot'),
    frame = $('cameraFrame'),
    status = $('cameraStatus'),
    start = $('startCamera'),
    take = $('takePhoto'),
    opacity = $('cameraOpacity')
  let stream,
    file,
    attempt = 0,
    rows = []
  const stopTracks = (media) =>
    media?.getTracks().forEach((track) => track.stop())
  function stop() {
    stopTracks(stream)
    stream = null
    video.pause()
    video.srcObject = null
    video.hidden = true
  }
  function discard() {
    file = null
    if (shot.hasAttribute('src')) URL.revokeObjectURL(shot.src)
    shot.removeAttribute('src')
    shot.hidden = true
  }
  function cleanup() {
    attempt++
    stop()
    discard()
    guide.removeAttribute('src')
    ref.replaceChildren()
    rows = []
    status.textContent = ''
  }
  function close() {
    cleanup()
    if (dialog.open) dialog.close()
  }
  dialog.onclose = () => {
    if (!dialog.open) cleanup()
  }
  window.addEventListener('pagehide', close)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open) close()
  })
  function blend() {
    guide.style.opacity = opacity.value / 100
    $('cameraPercent').textContent = opacity.value + ' %'
  }
  opacity.oninput = blend
  function state(mode) {
    ref.disabled = mode !== 'ready'
    start.hidden = mode === 'live' || mode === 'review'
    start.disabled = mode !== 'ready'
    take.hidden = $('cameraBlend').hidden = mode !== 'live'
    take.disabled = false
    $('retakePhoto').hidden = $('usePhoto').hidden = mode !== 'review'
    shot.hidden = mode !== 'review'
    guide.hidden = mode === 'review'
    guide.style.opacity = 1
    frame.classList.toggle('live', mode === 'live')
    if (mode === 'live') blend()
  }
  async function reference() {
    const token = ++attempt,
      row = rows[Number(ref.value)]
    state('loading')
    guide.removeAttribute('src')
    status.textContent = 'Cargando referencia…'
    try {
      const img = new Image()
      img.src = await source(row)
      await img.decode()
      if (token !== attempt || !dialog.open) return
      guide.src = img.src
      frame.style.setProperty('--ratio', img.naturalWidth / img.naturalHeight)
      state('ready')
      status.textContent =
        'Busca la misma posición y activa la cámara para superponer la referencia.'
      if (!navigator.mediaDevices?.getUserMedia) {
        start.disabled = true
        status.textContent =
          'Cámara no disponible. Cierra la guía y elige una foto en el álbum.'
      }
    } catch {
      if (token !== attempt) return
      ref.disabled = false
      status.textContent = 'No se pudo abrir la referencia. Elige otra foto.'
    }
  }
  ref.onchange = reference
  async function activate() {
    const token = ++attempt
    discard()
    state('loading')
    status.textContent = 'Esperando a la cámara…'
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1440 },
        },
        audio: false,
      })
      if (token !== attempt || !dialog.open || document.hidden) {
        stopTracks(media)
        return
      }
      stream = media
      media.getVideoTracks()[0].onended = () => {
        if (token !== attempt || stream !== media) return
        attempt++
        stop()
        state('ready')
        status.textContent =
          'La cámara se ha detenido. Puedes volver a activarla.'
      }
      video.srcObject = media
      video.hidden = false
      await video.play()
      if (token !== attempt || !dialog.open) return
      state('live')
      status.textContent =
        'Alinea los bordes del edificio con la guía. Solo se guardará la imagen de la cámara.'
    } catch (e) {
      if (token !== attempt) return
      stop()
      state('ready')
      status.textContent =
        e.name === 'NotAllowedError'
          ? 'No hay permiso para usar la cámara. Puedes cerrar y elegir un archivo.'
          : 'No se pudo iniciar la cámara. Vuelve a intentarlo o elige un archivo.'
    }
  }
  start.onclick = $('retakePhoto').onclick = activate
  take.onclick = async () => {
    if (!stream || !video.videoWidth || !video.videoHeight) return
    const token = ++attempt
    take.disabled = true
    const canvas = document.createElement('canvas')
    try {
      const [x, y, w, h, width, height] = crop(
        video.videoWidth,
        video.videoHeight,
        frame.clientWidth / frame.clientHeight,
      )
      canvas.width = width
      canvas.height = height
      canvas
        .getContext('2d', { alpha: false })
        .drawImage(video, x, y, w, h, 0, 0, width, height)
      stop()
      const jpeg = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.92),
      )
      if (token !== attempt || !dialog.open) return
      if (!jpeg || jpeg.type !== 'image/jpeg') throw Error()
      file = new File([jpeg], 'obra.jpg', { type: jpeg.type })
      shot.src = URL.createObjectURL(file)
      state('review')
      status.textContent =
        'Revisa la captura. Al usarla quedará preparada en el álbum, pendiente de tu envío.'
    } catch {
      if (token !== attempt) return
      stop()
      state('ready')
      status.textContent =
        'No se pudo capturar la imagen. Activa de nuevo la cámara.'
    } finally {
      canvas.width = canvas.height = 0
    }
  }
  $('usePhoto').onclick = () => {
    if (!file || $('sharePhoto').disabled) return
    const chosen = file
    close()
    accept(chosen)
  }
  function open(preferred) {
    if ($('sharePhoto').disabled || dialog.open) return
    rows = [...photos()].sort(
      (a, b) => b.taken.localeCompare(a.taken) || a.slot - b.slot,
    )
    if (!rows.length) return
    ref.replaceChildren(
      ...rows.map(
        (row, i) =>
          new Option(
            seriesName(seriesKey(row)) +
              ' · ' +
              day(row.taken) +
              ' · ' +
              row.slot,
            i,
          ),
      ),
    )
    ref.selectedIndex = Math.max(0, rows.indexOf(preferred))
    opacity.value = 40
    dialog.showModal()
    dialog.scrollTop = 0
    reference()
  }
  $('openCamera').onclick = () => open()
  return { open, close }
}
