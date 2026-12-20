import { pages } from './album.js?v=4.0.0'
const $ = (id) => document.getElementById(id)
// TAR ustar sin recomprimir JPEG. Los nombres se generan localmente.
export function tarEntry(name, bytes) {
  if (
    !/^[a-zA-Z0-9_./-]{1,99}$/.test(name) ||
    name.includes('..') ||
    name.startsWith('/')
  )
    throw Error()
  const header = new Uint8Array(512)
  const put = (i, text) => header.set(new TextEncoder().encode(text), i)
  const octal = (n) => n.toString(8).padStart(11, '0')
  put(0, name)
  put(100, '0000600')
  put(108, '0000000')
  put(116, '0000000')
  put(124, octal(bytes.size))
  put(136, octal(Math.floor(Date.now() / 1000)))
  put(148, '        0')
  put(257, 'ustar')
  put(263, '00')
  put(
    148,
    header
      .reduce((a, b) => a + b, 0)
      .toString(8)
      .padStart(6, '0') + '\0 ',
  )
  return new Blob([
    header,
    bytes,
    new Uint8Array((512 - (bytes.size % 512)) % 512),
  ])
}
export async function backup(api, store, gallery, book, notes) {
  if (
    !store?.admin ||
    !confirm(
      'Se descargarán el contenido publicado y el historial de planificación. Guarda esta copia en un lugar seguro.',
    )
  )
    return
  const status = $('backupStatus')
  $('backup').disabled = true
  try {
    status.textContent = 'Preparando la copia…'
    await Promise.all([
      gallery.refresh(),
      notes.refresh(),
      book.refresh(),
      store.refresh(),
    ])
    if (
      !gallery.ready() ||
      !book.available ||
      !notes.ready() ||
      store.source !== 'remote'
    )
      throw Error()
    const history = await pages(() => api.db.rpc('adrio_history'))
    const snapshot = {
      created: new Date().toISOString(),
      revision: store.revision,
      calendar: store.published,
      history,
      entries: book.rows,
      comments: notes.items(),
      photos: gallery.rows(),
    }
    const files = [
      tarEntry('portal.json', new Blob([JSON.stringify(snapshot)])),
    ]
    const names = new Set()
    for (const [i, row] of snapshot.photos.entries()) {
      if (!store.admin) throw Error()
      const name = row.legacy || row.taken + '/' + row.slot + '.jpg'
      names.add(name)
      status.textContent =
        'Guardando foto ' + (i + 1) + ' de ' + snapshot.photos.length + '…'
      const data = await gallery.source(row)
      const binary = atob(data.split(',')[1])
      files.push(
        tarEntry(
          'fotos/' + name,
          new Blob([Uint8Array.from(binary, (c) => c.charCodeAt(0))]),
        ),
      )
    }
    for (const entry of snapshot.entries) {
      if (!entry.photo || names.has(entry.photo)) continue
      if (!store.admin || !entry.photo.endsWith('.webp')) throw Error()
      const { data, error } = await api.db.storage
        .from('adrio-diary')
        .download(entry.photo)
      if (error) throw error
      files.push(tarEntry('fotos/' + entry.photo, data))
    }
    await Promise.all([
      gallery.refresh(),
      notes.refresh(),
      book.refresh(),
      store.refresh(),
    ])
    if (
      !store.admin ||
      !gallery.ready() ||
      !book.available ||
      !notes.ready() ||
      store.source !== 'remote' ||
      snapshot.revision !== store.revision ||
      JSON.stringify([snapshot.photos, snapshot.entries, snapshot.comments]) !==
        JSON.stringify([gallery.rows(), book.rows, notes.items()])
    )
      throw Error()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([...files, new Uint8Array(1024)], { type: 'application/x-tar' }),
    )
    link.download = 'adrio-iii-' + snapshot.created.slice(0, 10) + '.tar'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    status.textContent =
      'Copia preparada con ' +
      names.size +
      ' fotos del álbum y el contenido publicado.'
  } catch {
    status.textContent =
      'No se generó una copia completa. Comprueba la conexión y vuelve a intentarlo sin editar el portal.'
  } finally {
    $('backup').disabled = false
  }
}
