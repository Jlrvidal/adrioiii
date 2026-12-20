import { element as el } from './chart.js?v=4.7.0'
import { day } from './phases.js'

const madrid = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' })
const monthTitle = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const weekday = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  timeZone: 'UTC',
})
const photoKey = (row) => row.legacy || row.taken + '/' + row.slot + '.jpg'

// Agrupar por fecha de captura y de observación. Solo la publicación del calendario
// llega como instante y necesita conversión a la hora local de la obra.
export function chapters(photos, feed, revisions) {
  const groups = new Map()
  const captureDays = new Map(photos.map((row) => [photoKey(row), row.taken]))
  function get(date) {
    if (!groups.has(date))
      groups.set(date, {
        date,
        photos: [],
        posts: [],
        plans: 0,
        attached: new Set(),
      })
    return groups.get(date)
  }
  for (const post of feed) {
    const group = get(post.date)
    group.posts.push(post)
    const photo = post.row?.photo
    // Una corrección de la fecha de captura no modifica la de la observación.
    if (
      photo &&
      (!captureDays.has(photo) || captureDays.get(photo) === post.date)
    )
      group.attached.add(photo)
  }
  for (const photo of photos) {
    const group = get(photo.taken)
    if (!group.attached.has(photoKey(photo))) group.photos.push(photo)
  }
  for (const revision of revisions) {
    const at = Date.parse(revision.published_at)
    if (revision.revision > 0 && Number.isFinite(at))
      get(madrid.format(at)).plans++
  }
  const months = new Map()
  for (const date of [...groups.keys()].sort().reverse()) {
    const key = date.slice(0, 7)
    if (!months.has(key))
      months.set(key, {
        key,
        days: [],
        photos: 0,
        entries: 0,
        comments: 0,
        plans: 0,
      })
    const chapter = months.get(key),
      group = groups.get(date)
    chapter.days.push(group)
    chapter.photos += group.photos.length + group.attached.size
    chapter.plans += group.plans
    for (const post of group.posts) chapter[post.row ? 'entries' : 'comments']++
  }
  return [...months.values()]
}

export function totals(chapter) {
  return [
    ['photos', 'foto', 'fotos'],
    ['entries', 'observación', 'observaciones'],
    ['comments', 'comentario', 'comentarios'],
    ['plans', 'actualización del calendario', 'actualizaciones del calendario'],
  ]
    .filter(([key]) => chapter[key])
    .map(
      ([key, one, many]) =>
        chapter[key] + ' ' + (chapter[key] === 1 ? one : many),
    )
    .join(' · ')
}

export function journal() {
  const box = document.getElementById('entries')
  const nav = document.getElementById('chapterNav')
  const select = document.getElementById('chapterMonth')
  const fold = document.getElementById('foldChapters')
  const sections = new Map()
  const folded = new Set()
  const images = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || !target.isConnected) continue
        images.unobserve(target)
        target.load()
      }
    },
    { rootMargin: '180px' },
  )
  function reflect() {
    fold.textContent = [...sections.values()].some((d) => d.open)
      ? 'Contraer meses'
      : 'Desplegar meses'
  }
  fold.onclick = () => {
    const expand = ![...sections.values()].some((d) => d.open)
    for (const d of sections.values()) d.open = expand
    reflect()
  }
  select.onchange = () => {
    const chapter = sections.get(select.value)
    if (!chapter) return
    chapter.open = true
    chapter.querySelector('summary').focus({ preventScroll: true })
    chapter.scrollIntoView({ block: 'start' })
    select.value = ''
  }
  function draw(data, album, renderPost) {
    images.disconnect()
    for (const [key, d] of sections)
      d.open ? folded.delete(key) : folded.add(key)
    sections.clear()
    select.replaceChildren(new Option('Seleccionar mes', ''))
    nav.hidden = !data.length
    select.parentElement.hidden = data.length < 2
    for (const chapter of data) {
      const details = el('details', '', 'chapter')
      const head = el('summary')
      const title = monthTitle
        .format(new Date(chapter.key + '-01T12:00Z'))
        .replace(' de ', ' ')
      details.dataset.month = chapter.key
      details.open = !folded.has(chapter.key)
      details.ontoggle = reflect
      sections.set(chapter.key, details)
      select.add(
        new Option(title[0].toUpperCase() + title.slice(1), chapter.key),
      )
      head.append(el('strong', title), el('span', totals(chapter)))
      details.append(head)
      for (const group of chapter.days) {
        const section = el('section', '', 'dayStory')
        const date = el('time')
        date.dateTime = group.date
        date.setAttribute('aria-label', day(group.date))
        date.append(
          el('b', group.date.slice(8)),
          el('span', weekday.format(new Date(group.date + 'T12:00Z'))),
        )
        const body = el('div', '', 'storyContent')
        if (group.photos.length) {
          const grid = el('div', '', 'dayMosaic')
          for (const [i, row] of group.photos.entries()) {
            const button = el('button', '', 'photoOpen')
            const img = el('img')
            img.alt = 'Foto ' + (i + 1) + ' del ' + day(row.taken)
            button.append(img)
            button.onclick = () => album.openPhoto(row, button)
            button.load = async () => {
              try {
                img.src = await album.thumbnail(row)
              } catch {
                button.textContent = 'Abrir fotografía'
              }
            }
            images.observe(button)
            grid.append(button)
          }
          body.append(grid)
        }
        for (const post of group.posts) body.append(renderPost(post))
        if (group.plans) {
          const link = el(
            'a',
            group.plans === 1
              ? 'Calendario actualizado ↗'
              : group.plans + ' actualizaciones del calendario ↗',
            'planNote',
          )
          link.href = '#calendario'
          body.append(link)
        }
        section.append(date, body)
        details.append(section)
      }
      box.append(details)
    }
    reflect()
  }
  return draw
}
