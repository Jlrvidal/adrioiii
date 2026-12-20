// BROWSER_EXECUTABLE and PLAYWRIGHT_MODULE optionally select preinstalled tools.
import { createServer } from 'node:http'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { defaults, phases, edit, monthISO, offsetOf } from '../src/schedule.js'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const root = new URL('../', import.meta.url)
const server = createServer(async (req, res) => {
  const path =
    new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
  try {
    const data = await readFile(new URL(path, root))
    res.writeHead(200, {
      'Content-Type': path.endsWith('.html')
        ? 'text/html'
        : path.endsWith('.css')
          ? 'text/css'
          : path.endsWith('.svg')
            ? 'image/svg+xml'
            : path.endsWith('.png')
              ? 'image/png'
              : path.endsWith('.webmanifest')
                ? 'application/manifest+json'
                : 'text/javascript',
    })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE,
    headless: true,
  })
  const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    }),
    errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const owner = 'c7bad662-fa5d-445d-a219-ed1976c58e84'
  let uid = owner,
    offline = true,
    writes = 0,
    rev = 0,
    state = defaults()
  const stamp = '2026-11-25T20:55:45Z'
  const legacy = {
    mode: 'optimista',
    data: state.plans.optimista.map((p, i) => ({
      name: phases[i][1],
      s: p.s,
      d: p.d,
      done: false,
    })),
  }
  let published = legacy,
    diaryRows = [],
    photoPath = '',
    photoBytes = '',
    comments = [],
    dailyPhotos = [],
    revisions = [],
    pendingPhotos = [],
    signedIn = false,
    diaryWrites = 0,
    indexReads = 0,
    failEntry = true,
    requireMfa = false,
    assured = false,
    lastToken,
    hasManifest = false
  const factor = {
    id: '0aeaa6b5-31d3-4930-a804-62d791772fbd',
    factor_type: 'totp',
    status: 'verified',
  }
  const fixed = new Date('2026-12-20T12:00:00Z')
  await page.clock.setFixedTime(fixed)
  await page.route('https://*.supabase.co/**', async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname
    const send = (json, status = 200) => route.fulfill({ status, json })
    if (path === '/rest/v1/schedule')
      return offline
        ? route.abort()
        : send({ revision: rev, state: published, updated_at: stamp })
    if (path === '/auth/v1/token') {
      if (req.postDataJSON().password === 'incorrecta')
        return send(
          {
            error_code: 'invalid_credentials',
            msg: 'Invalid login credentials',
          },
          400,
        )
      signedIn = true
      const user = {
        id: uid,
        aud: 'authenticated',
        role: 'authenticated',
        email: 'test@example.test',
        factors: requireMfa ? [factor] : [],
      }
      const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
      const jwt =
        enc({ alg: 'HS256', typ: 'JWT' }) +
        '.' +
        enc({
          sub: uid,
          role: 'authenticated',
          exp: Math.floor(fixed.getTime() / 1000) + 3600,
        }) +
        '.c2ln'
      return send(
        (lastToken = {
          access_token: jwt,
          refresh_token: 'fixture-refresh',
          expires_in: 3600,
          token_type: 'bearer',
          user,
        }),
      )
    }
    if (path === '/auth/v1/logout') {
      signedIn = false
      assured = false
      return send({})
    }
    if (path === '/auth/v1/factors')
      return send(
        {
          ...factor,
          status: 'unverified',
          totp: { qr_code: '<svg xmlns="http://www.w3.org/2000/svg"></svg>' },
        },
        200,
      )
    if (path.endsWith('/challenge'))
      return send({ id: owner, expires_at: fixed.getTime() / 1000 + 120 })
    if (path.endsWith('/verify')) {
      if (req.postDataJSON().code !== '654321')
        return send({ message: 'Código no válido' }, 400)
      assured = true
      requireMfa = true
      lastToken.user.factors = [factor]
      return send(lastToken)
    }
    if (path === '/rest/v1/rpc/adrio_is_admin')
      return send(uid === owner && (!requireMfa || assured))
    if (path === '/rest/v1/rpc/adrio_publish') {
      writes++
      published = req.postDataJSON().proposed
      return send({ revision: ++rev, updated_at: stamp })
    }
    if (path === '/rest/v1/rpc/adrio_history')
      return send([{ revision: 0, state: legacy, updated_at: stamp }])
    if (path === '/auth/v1/user')
      return send({ id: uid, factors: requireMfa ? [factor] : [] })
    if (path === '/rest/v1/rpc/adrio_album_manifest') {
      if (!hasManifest) return send({ code: 'PGRST202' }, 404)
      const months = {}
      for (const row of dailyPhotos) {
        const m = row.taken.slice(0, 7)
        months[m] = (months[m] || '') + JSON.stringify(row)
      }
      return send({
        version: 8,
        count: dailyPhotos.length,
        bytes: 1024,
        months,
      })
    }
    if (path === '/rest/v1/rpc/adrio_moderation_log')
      return send([
        { decided_at: stamp, decision: 'Aprobada', photo_day: '2026-12-01' },
      ])
    if (path === '/rest/v1/rpc/adrio_photo_index') {
      indexReads++
      const range = new URL(req.url()).searchParams.getAll('taken')
      return send(
        dailyPhotos.filter((r) =>
          range.every((c) =>
            c.startsWith('gte.') ? r.taken >= c.slice(4) : r.taken < c.slice(3),
          ),
        ),
      )
    }
    if (path === '/rest/v1/rpc/adrio_move_photo') {
      const { expected_version, new_date } = req.postDataJSON()
      const photo = dailyPhotos.find(
        (x) => x.photo_version === expected_version,
      )
      photo.taken = new_date
      return send(new_date + '/1.jpg')
    }
    if (path === '/rest/v1/rpc/adrio_save_entry') {
      if (failEntry) {
        failEntry = false
        return send({ message: 'No confirmado' }, 400)
      }
      const { entry_id, fields, image_base64 } = req.postDataJSON()
      const taken = fields.observed
      photoPath = taken + '/1.jpg'
      photoBytes = image_base64
      dailyPhotos.push({
        taken,
        slot: 1,
        photo_version: crypto.randomUUID(),
        zone_id: null,
        zone_note: null,
        perspective: null,
        phase_id: null,
        published_at: stamp,
      })
      diaryRows = [
        {
          id: entry_id,
          ...fields,
          photo: photoPath,
          version: 1,
          published_at: stamp,
        },
      ]
      diaryWrites++
      return send(entry_id)
    }
    if (
      path === '/rest/v1/rpc/adrio_set_photo_zone' ||
      path === '/rest/v1/rpc/adrio_set_photo_phase' ||
      path === '/rest/v1/rpc/adrio_set_photo_perspective'
    ) {
      if (!signedIn || uid !== owner) return send({ code: '42501' }, 403)
      const { taken_on, position_in_day, expected_version, new_phase } =
        req.postDataJSON()
      const photo = dailyPhotos.find(
        (row) =>
          row.taken === taken_on &&
          row.slot === position_in_day &&
          row.photo_version === expected_version,
      )
      if (!photo) return send({ message: 'La foto ha cambiado.' }, 400)
      if (path.endsWith('_zone')) {
        photo.zone_id = req.postDataJSON().new_zone
        photo.zone_note = req.postDataJSON().new_note
      } else if (path.endsWith('_perspective'))
        photo.perspective = req.postDataJSON().new_perspective
      else photo.phase_id = new_phase
      return send(null)
    }
    if (path === '/rest/v1/rpc/adrio_missing_previews') return send([])
    if (path === '/rest/v1/rpc/adrio_photo_preview') return send(photoBytes)
    if (path === '/rest/v1/rpc/adrio_photo') return send(photoBytes)
    const publishPhoto = (taken, bytes) => {
      const slot = [1, 2, 3].find(
        (n) => !dailyPhotos.some((r) => r.taken === taken && r.slot === n),
      )
      if (!slot)
        return send({ message: 'Ya hay tres fotos para este día' }, 400)
      photoBytes = bytes
      dailyPhotos.push({
        taken,
        slot,
        legacy: null,
        photo_version: crypto.randomUUID(),
        zone_id: null,
        zone_note: null,
        phase_id: null,
        perspective: null,
        published_at: fixed.toISOString(),
      })
      photoPath = taken + '/' + slot + '.jpg'
      return send(photoPath)
    }
    if (path === '/rest/v1/rpc/adrio_add_photo') {
      const taken = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Europe/Madrid',
      }).format(fixed)
      const bytes = req.postDataJSON().image_base64
      if (signedIn && uid === owner) return publishPhoto(taken, bytes)
      pendingPhotos.push({
        id: crypto.randomUUID(),
        submitted_on: taken,
        created_at: stamp,
        bytes,
      })
      return send('pendiente')
    }
    if (path === '/rest/v1/rpc/adrio_add_photo_on') {
      if (!signedIn || uid !== owner) return send({ code: '42501' }, 403)
      const { taken_on, image_base64 } = req.postDataJSON()
      return publishPhoto(taken_on, image_base64)
    }
    if (path === '/rest/v1/rpc/adrio_pending_photos')
      return send(
        pendingPhotos.map(({ id, submitted_on, created_at }) => ({
          id,
          submitted_on,
          created_at,
        })),
      )
    if (path === '/rest/v1/rpc/adrio_pending_photo')
      return send(
        pendingPhotos.find((row) => row.id === req.postDataJSON().id).bytes,
      )
    if (
      path === '/rest/v1/rpc/adrio_approve_photo' ||
      path === '/rest/v1/rpc/adrio_reject_photo'
    ) {
      const i = pendingPhotos.findIndex(
        (row) => row.id === req.postDataJSON().id,
      )
      const [row] = pendingPhotos.splice(i, 1)
      return path.endsWith('approve_photo')
        ? publishPhoto(row.submitted_on, row.bytes)
        : send(null)
    }
    if (path === '/rest/v1/rpc/adrio_remove_photo_checked') {
      const { taken_on, position_in_day } = req.postDataJSON()
      dailyPhotos = dailyPhotos.filter(
        (row) => row.taken !== taken_on || row.slot !== position_in_day,
      )
      return send(null)
    }
    if (path === '/rest/v1/adrio_comments') {
      if (req.method() === 'GET') return send(comments)
      if (req.method() === 'DELETE') return send(comments.pop())
      comments.push({ ...req.postDataJSON(), id: owner })
      return send(null, 201)
    }
    if (path === '/rest/v1/adrio_diary') {
      if (req.method() === 'GET') return send(diaryRows)
      if (uid !== owner) return send({}, 403)
      const values = req.postDataJSON()
      diaryWrites++
      if (req.method() === 'POST') {
        diaryRows = [
          { ...values, version: 1, published_at: stamp },
          ...diaryRows,
        ]
        return send({ id: values.id })
      }
      if (req.method() === 'PATCH') {
        Object.assign(diaryRows[0], values, { version: 2 })
        return send({ id: diaryRows[0].id })
      }
      if (req.method() === 'DELETE') {
        const row = diaryRows.shift()
        return send({ id: row.id })
      }
    }
    if (path.startsWith('/storage/v1/object/') && req.method() === 'POST') {
      photoPath = path
      return send({ Key: path })
    }
    if (path.startsWith('/storage/v1/object/') && req.method() === 'GET')
      return route.fulfill({
        contentType: 'image/webp',
        body: Buffer.from(
          'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==',
          'base64',
        ),
      })
    if (path.startsWith('/storage/v1/object/') && req.method() === 'DELETE')
      return send([])
    if (path === '/rest/v1/rpc/adrio_forecasts')
      return send([
        { revision: 0, published_at: stamp, optimista: 21, pesimista: 28 },
        ...revisions,
      ])
    throw Error(path)
  })
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  // El dibujo se sirve en el HTML y no depende de la conexión ni del SDK.
  let resumeLoad
  const blocked = new Promise((resolve) => {
    resumeLoad = resolve
  })
  await page.route(
    '**/src/app.js*',
    async (route) => {
      await blocked
      await route.continue()
    },
    { times: 1 },
  )
  await page.goto(url, { waitUntil: 'commit' })
  await page.locator('.sketching #blueprint').waitFor()
  assert.equal(
    await page
      .locator('#blueprint')
      .evaluate((el) => getComputedStyle(el).opacity),
    '1',
  )
  assert.ok(await page.locator('a[href="#calendario"]').last().isVisible())
  await page
    .locator('#blueprint .outlines path')
    .first()
    .evaluate(async (el) =>
      Promise.all(el.getAnimations().map((a) => a.finished)),
    )
  await shot('blueprint')
  resumeLoad()
  await page.locator('#portada:not(.sketching)').waitFor()
  await page.goto(url + '?access_token=fixture#sensitive')
  await page
    .locator('#status')
    .filter({ hasText: 'Calendario orientativo inicial' })
    .waitFor()
  assert.equal(
    await page.locator('#realista').getAttribute('aria-pressed'),
    'true',
  )
  for (let i = 0; i < 3; i++) {
    await page.locator('#optimista').click()
    await page.locator('#realista').click()
  }
  assert.equal(await page.locator('.bar').count(), 7)
  assert.equal(await page.locator('.handle').count(), 0)
  assert.equal(writes, 0)
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'share', {
      value: ({ url }) => {
        window.shared = url
        return Promise.resolve()
      },
    }),
  )
  await page.locator('#share').click()
  assert.equal(
    await page.evaluate(() => window.shared),
    url + '?escenario=realista',
  )
  for (const [slug, active] of [
    ['pesimista', 'realista'],
    ['realista', 'realista'],
    ['optimista', 'optimista'],
    ['comparar', 'comparar'],
  ]) {
    await page.goto(url + '?escenario=' + slug)
    await page.waitForSelector('#' + active + '[aria-pressed="true"]')
  }
  await page.goto(url)
  offline = false
  await page.reload()
  await page
    .locator('#status')
    .filter({ hasText: 'Publicación sincronizada' })
    .waitFor()
  // Cambio de mes con la página abierta, aun consultando la previsión optimista.
  const phaseAtCover = async (name, layers) => {
    await page
      .locator('#coverNumber')
      .filter({ hasText: /Fase [1-7] de 7/ })
      .waitFor()
    assert.match(
      await page.locator('#coverWindow').textContent(),
      /\d{4} – .+ \d{4}/,
    )
    assert.ok(
      (await page.locator('#coverExplanation').textContent()).length > 20,
    )
    await page.locator('#coverCaption').filter({ hasText: name }).waitFor()
    assert.equal(
      await page.locator('#building [data-layer]:visible').count(),
      layers,
    )
  }
  async function revealTools() {
    if (
      (await page.locator('#siteMenu').isVisible()) &&
      !(await page.locator('#siteSheet').isVisible())
    )
      await page.locator('#siteMenu').click()
  }
  async function chooseTheme(theme) {
    await revealTools()
    await page.locator('#theme').selectOption(theme)
    if (await page.locator('#siteSheet').isVisible())
      await page.locator('#siteSheet .dismiss').click()
  }
  async function resumeAt(date) {
    await page.clock.setFixedTime(new Date(date))
    await page.evaluate(() =>
      document.dispatchEvent(new Event('visibilitychange')),
    )
  }
  await page.locator('#optimista').click()
  await resumeAt('2027-02-28T22:59:59Z')
  await phaseAtCover('Cimentación', 1)
  await page.locator('#coverCaption').click()
  assert.match(
    await page.locator('#phaseBody .phaseWhen').textContent(),
    /Previsión realista/,
  )
  await page.locator('#phaseDialog form button').click()
  await resumeAt('2027-02-28T23:00:00Z')
  await phaseAtCover('Garajes', 2)
  assert.equal(
    await page.locator('#optimista').getAttribute('aria-pressed'),
    'true',
  )
  // Una publicación cambia la fase sin recargar la página.
  published = edit(defaults(), 'pesimista', 0, 0, 6)
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await phaseAtCover('Cimentación', 1)
  published = legacy
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await phaseAtCover('Garajes', 2)
  await resumeAt(fixed)
  await phaseAtCover('Cimentación', 1)
  // Una publicación histórica cuenta por su fecha de alta en Madrid.
  dailyPhotos.push({
    taken: '2021-01-02',
    slot: 1,
    legacy: null,
    photo_version: 'test',
    phase_id: null,
    published_at: '2026-11-29T23:30:00Z',
  })
  await page.reload()
  await page
    .locator('#stamp')
    .filter({ hasText: '30 de noviembre de 2026' })
    .waitFor()
  assert.equal(await page.locator('.photoPhase').count(), 0)
  await page.evaluate(() =>
    localStorage.setItem(
      'adrio:lastVisit:/',
      String(Date.parse('2026-11-28T00:00:00Z')),
    ),
  )
  comments = [
    {
      id: owner,
      created_at: '2026-11-29T22:30:00Z',
      posted_on: '2026-11-27',
      body: 'Trabajos en la fachada principal',
    },
  ]
  photoBytes = (
    await readFile(new URL('fixtures/album.jpg', import.meta.url))
  ).toString('base64')
  dailyPhotos[0].perspective = 'front'
  dailyPhotos.push({
    ...dailyPhotos[0],
    taken: '2020-05-04',
    photo_version: 'previous',
    published_at: null,
  })
  await page.reload()
  await page.waitForFunction(() =>
    document
      .querySelector('#visitNews')
      .textContent.includes('1 foto · 1 comentario'),
  )
  await page.locator('#switchCover').waitFor()
  await phaseAtCover('Cimentación', 1)
  assert.equal(await page.locator('#coverFig.withPhoto').count(), 0)
  await page.locator('#switchCover').click()
  await page.locator('#coverFig.withPhoto').waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  assert.equal(
    await page
      .locator('#portada #moreNews, #portada #visitNews, #newsPreview')
      .count(),
    0,
  )
  await page.evaluate(() => window.scrollTo(0, 0))
  await page
    .locator('#coverCaption')
    .filter({ hasText: '2 de enero de 2021' })
    .waitFor()
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        // Las animaciones de entrada vinculadas al scroll no terminan hasta llegar al diario.
        .filter(
          (a) =>
            a.timeline === document.timeline &&
            Number.isFinite(a.effect.getTiming().iterations),
        )
        .map((a) => a.finished.catch(() => {})),
    ),
  )
  await shot('photo-mobile')
  await page.locator('#diario #moreNews').click()
  assert.ok(await page.locator('#visitNews').isVisible())
  await page
    .locator('#newsDialog')
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  await shot('news-dialog')
  await page.locator('#newsDialog form button').click()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.locator('#coverPrev').click()
  await page
    .locator('#coverCaption')
    .filter({ hasText: '4 de mayo de 2020' })
    .waitFor()
  await page.locator('#coverCaption').click()
  assert.equal(await page.locator('#albumDate').inputValue(), '2020-05-04')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.locator('#coverLink').click({ position: { x: 100, y: 100 } })
  await page.locator('#viewer[open] #framePhoto[src]').waitFor()
  await page.locator('#closeView').click()
  await page.locator('#switchCover').click()
  const swipe = await page.context().newCDPSession(page)
  for (const [type, x] of [
    ['touchStart', 280],
    ['touchMove', 120],
    ['touchEnd', null],
  ]) {
    await swipe.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x ? [{ x, y: 190, id: 0 }] : [],
    })
  }
  await swipe.detach()
  await page.waitForFunction(
    () => Number(document.querySelector('#building').dataset.angle) < 45,
  )
  await phaseAtCover('Cimentación', 1)
  assert.equal(await page.locator('#phaseDialog').isVisible(), false)
  await page.locator('#turnBuilding').click()
  // El giro no debe impedir reproducir, pausar al salir y volver a hoy.
  await page.locator('#buildPlay').click()
  await page.waitForFunction(
    () => document.querySelector('#buildTime').valueAsNumber > 0.08,
  )
  await page.locator('#diario').scrollIntoViewIfNeeded()
  await page.locator('#buildPlay[data-playing="false"]').waitFor()
  await page.locator('#coverToday').click()
  await page.locator('#coverNext').click()
  await phaseAtCover('Garajes', 2)
  await page.locator('#coverToday').click()
  await phaseAtCover('Cimentación', 1)
  assert.ok(await page.locator('#coverToday').isDisabled())
  await page.locator('#coverCaption').click()
  await page.locator('#phaseDialog[open] form button').click()
  await page.locator('#switchCover').click()
  await page.locator('#coverFig.withPhoto').waitFor()
  await page.locator('#coverNext').press('ArrowRight')
  await page
    .locator('#coverCaption')
    .filter({ hasText: '2 de enero de 2021' })
    .waitFor()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await page.locator('#switchCover').waitFor()
  await phaseAtCover('Cimentación', 1)
  // La torre ocupa el patio y queda anclada en la excavación.
  const crane = page.locator('#building .crane')
  const mast = await crane.first().boundingBox()
  const lot = await page.locator('#building [data-layer="0"]').boundingBox()
  assert.ok(
    Math.abs(mast.x + mast.width / 2 - (lot.x + lot.width / 2)) <
      lot.width * 0.1,
  )
  assert.ok(mast.y + mast.height > lot.y + lot.height * 0.5)
  assert.equal(
    await crane
      .locator('path')
      .first()
      .evaluate((path) => getComputedStyle(path).stroke),
    'rgb(9, 101, 189)',
  )
  const depthLabels = page.locator('#building .garageDepth [data-depth]')
  assert.equal(await page.locator('#building .plannedDepth:visible').count(), 2)
  assert.equal(await page.locator('#building [data-garage]:visible').count(), 0)
  await shot('building-wide')
  const finish = page.locator('#finishBuilding')
  await finish.click()
  await phaseAtCover('Entrega', 5)
  await page.locator('#building.exterior[data-angle="32"]').waitFor()
  assert.equal(await page.locator('#building .crane:visible').count(), 0)
  assert.ok(await depthLabels.first().isHidden())
  await shot('exterior')
  assert.ok(await page.locator('#building .street').isVisible())
  assert.equal(await page.locator('#building .pool:visible').count(), 0)
  assert.equal(
    await page.locator('#building [data-elevation=principal]').count(),
    4,
  )
  assert.equal(await page.locator('#building .terraces:visible').count(), 6)
  assert.equal(
    await page.locator('#coverLabel').textContent(),
    'Simulación · Edificio terminado',
  )
  assert.equal(
    await page
      .locator('#blueprint')
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  )
  await finish.click()
  await phaseAtCover('Cimentación', 1)
  await page.locator('#building:not(.exterior)[data-angle="45"]').waitFor()
  assert.ok(await page.locator('#coverToday').isDisabled())
  assert.equal(await page.locator('#building .pool:visible').count(), 0)
  const slider = page.locator('#buildTime')
  const seek = async (time) =>
    slider.evaluate((el, t) => {
      el.value = t
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, time)
  assert.equal(await slider.getAttribute('max'), '28')
  await seek(3.5)
  await phaseAtCover('Garajes', 2)
  assert.match(await page.locator('#concurrent').textContent(), /Cimentación/)
  await page.locator('#concurrent button').click()
  await page
    .locator('#phaseDialog[open] h2')
    .filter({ hasText: 'Cimentación' })
    .waitFor()
  await page.locator('#phaseDialog form button').click()
  await seek(5.5)
  assert.ok(await page.locator('#building [data-garage="-2"]').isVisible())
  assert.ok(await page.locator('#building [data-garage="-1"]').isHidden())
  assert.ok(
    await page.locator('#building [data-depth="-1"].plannedDepth').isVisible(),
  )
  await seek(8)
  assert.equal(await page.locator('#building [data-garage]:visible').count(), 2)
  assert.equal(await page.locator('#building .plannedDepth').count(), 0)
  for (let n = 1; n <= 4; n++) {
    await seek(7 + (5 * n) / 4)
    assert.equal(
      await page
        .locator('#building [data-layer="2"] [data-slab]:visible')
        .count(),
      n,
    )
  }
  await seek(9.5)
  await finish.click()
  assert.equal(await slider.inputValue(), '28')
  await finish.click()
  assert.equal(await slider.inputValue(), '9.5')
  await shot('framing')
  await seek(14.5)
  await phaseAtCover('Instalaciones', 5)
  await shot('facade')
  await slider.press('End')
  await phaseAtCover('Entrega', 7)
  await chooseTheme('light')
  await shot('day')
  await chooseTheme('dark')
  await shot('night')
  await page
    .locator('#building [data-layer="4"] >g:first-of-type path:last-child')
    .click()
  assert.match(
    await page.locator('#phaseDialog[open] h2').textContent(),
    /Instalaciones/,
  )
  await page.locator('#phaseDialog form button').click()
  await page.locator('#coverLink').press('ArrowRight')
  await page.locator('#building[data-angle="53"]').waitFor()
  await shot('rotated')
  await page.locator('#coverLink').press('ArrowLeft')
  await page.locator('#building[data-angle="45"]').waitFor()
  await slider.press('Home')
  await phaseAtCover('Cimentación', 1)
  await slider.press('ArrowRight')
  assert.equal(await slider.inputValue(), '1')
  await page.locator('#coverToday').click()
  await page.locator('#buildPlay').click()
  await page.waitForFunction(
    () => document.querySelector('#buildTime').valueAsNumber >= 1,
  )
  await page.locator('#buildPlay').click()
  assert.equal(
    await page.locator('#buildPlay').getAttribute('data-playing'),
    'false',
  )
  await seek(27.7)
  await page.locator('#buildPlay').click()
  await page.locator('#buildPlay[data-playing="false"]').waitFor()
  assert.equal(await slider.inputValue(), '28')
  await page.locator('#coverToday').click()
  await phaseAtCover('Cimentación', 1)

  await page.locator('#switchCover').click()
  await page.locator('#coverFig.withPhoto').waitFor()
  await shot('photo-wide')
  await page.locator('#switchCover').click()
  assert.equal(
    await page
      .locator('#portada')
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  )
  await page.locator('.forecast[data-scenario=optimista]').click()
  assert.equal(
    await page.locator('#optimista').getAttribute('aria-pressed'),
    'true',
  )
  await page.locator('.forecast[data-scenario=realista]').click()
  assert.equal(
    await page.locator('#realista').getAttribute('aria-pressed'),
    'true',
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#coverPrev').click()
  await page.locator('#coverNext').click()
  await page.evaluate(() => window.scrollTo(0, 0))
  await shot('switch-mobile')
  await finish.click()
  await page.locator('#building.exterior[data-angle="32"]').waitFor()
  await shot('exterior-mobile')
  for (const w of [320, 768, 390]) {
    await page.setViewportSize({ width: w, height: 844 })
    assert.ok(
      await page.evaluate(() => {
        const tools = document
          .querySelector('.modelActions')
          .getBoundingClientRect()
        const photo = document
          .getElementById('switchCover')
          .getBoundingClientRect()
        return (
          tools.right <= photo.left &&
          document.documentElement.scrollWidth <= innerWidth
        )
      }),
      'Controles de la vista final a ' + w + 'px',
    )
    const road = await page.locator('#building .street').boundingBox()
    const coverBox = await page.locator('#coverFig').boundingBox()
    const stampBox = await page.locator('#stamp').boundingBox()
    assert.ok(
      road.x >= coverBox.x &&
        road.x + road.width <= coverBox.x + coverBox.width,
    )
    if (w === 768) assert.ok(road.x >= stampBox.x + stampBox.width - 1)
    if (w !== 390) await shot('exterior-' + w)
  }
  await finish.click()
  await page.locator('#building:not(.exterior)').waitFor()
  await seek(17.5)
  await shot('overlap-mobile')
  const railPosition = await slider.boundingBox()
  await seek(28)
  await shot('finished-mobile')
  assert.deepEqual(await slider.boundingBox(), railPosition)
  await page.locator('#coverToday').click()
  await page.locator('#coverFilm').click()
  await page.locator('#viewer[open] #timeView[aria-pressed=true]').waitFor()
  await page.locator('#closeView').click()
  await page.locator('#diario #moreNews').click()
  await page.locator('#newsDialog[open]').waitFor()
  assert.equal(await page.locator('#visitNews').isVisible(), false)
  await page
    .locator('#newsList .newsItem')
    .filter({ hasText: '1 foto' })
    .click()
  assert.equal(await page.locator('#albumDate').inputValue(), '2021-01-02')
  await page.locator('#dailyImages .photoOpen').first().click()
  await page.locator('#viewer[open] #framePhoto[src]').waitFor()
  assert.equal(await page.locator('#tagTools').isVisible(), false)
  await page.locator('#zoomIn').click()
  assert.equal(await page.locator('#zoomReset').textContent(), '150%')
  await page.locator('#zoomReset').click()
  const pinch = await page.context().newCDPSession(page)
  const fingers = [
    { x: 160, y: 310, id: 0 },
    { x: 210, y: 310, id: 1 },
  ]
  await pinch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: fingers,
  })
  await pinch.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [
      { ...fingers[0], x: 110 },
      { ...fingers[1], x: 260 },
    ],
  })
  await pinch.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  })
  await page.waitForFunction(
    () => document.querySelector('#zoomReset').textContent !== '100%',
    null,
    { timeout: 3000 },
  )
  await pinch.detach()
  await page.locator('#zoomReset').click()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.locator('#position').textContent(), '1 / 2')
  const rect = await page.locator('#stage').boundingBox()
  await page.mouse.move(rect.x + rect.width - 20, rect.y + 50)
  await page.mouse.down()
  await page.mouse.move(rect.x + 35, rect.y + 55)
  await page.mouse.up()
  assert.equal(await page.locator('#position').textContent(), '2 / 2')
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'share', {
      value: ({ url }) => (window.photoLink = url),
    }),
  )
  await page.locator('#shareImage').click()
  const deepLink = await page.evaluate(() => window.photoLink)
  assert.equal(deepLink, url + '?dia=2021-01-02&foto=test#album')
  await page.locator('#closeView').click()
  await page.locator('#sharePeriod').click()
  assert.equal(
    await page.evaluate(() => window.photoLink),
    url + '?dia=2021-01-02#album',
  )
  await page.locator('#viewMonth').click()
  await page.locator('#sharePeriod').click()
  assert.equal(
    await page.evaluate(() => window.photoLink),
    url + '?mes=2021-01#album',
  )
  await page.goto(deepLink)
  await page.locator('#viewer[open] #framePhoto[src]').waitFor()
  assert.equal(await page.locator('#visitNews').isVisible(), false)
  await page.locator('#closeView').click()
  await page.locator('#openCompare').click()
  await page.locator('#overlayPhoto[src]').waitFor()
  await page.locator('#reveal').press('ArrowRight')
  assert.equal(await page.locator('#reveal').inputValue(), '51')
  await shot('compare-mobile')
  assert.equal(
    await page
      .locator('#overlayPhoto')
      .evaluate((img) => getComputedStyle(img).objectFit),
    'contain',
  )
  await page.locator('#fillStage').click()
  assert.equal(
    await page
      .locator('#overlayPhoto')
      .evaluate((img) => getComputedStyle(img).objectFit),
    'cover',
  )
  await page.setViewportSize({ width: 320, height: 568 })
  assert.ok(
    await page
      .locator('.viewerShell')
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#afterPhoto').selectOption('0')
  await page.locator('#viewMessage').filter({ hasText: 'distintas' }).waitFor()
  await page.locator('#afterPhoto').selectOption('1')
  await page.locator('#closeView').click()
  await page.locator('#openTimeline').click()
  await page.locator('#fromDate').fill('2020-09-01')
  assert.equal(await page.locator('#play').isDisabled(), true)
  await page.locator('#fromDate').fill('2020-05-04')
  await page.locator('#speed').selectOption('500')
  await page.locator('#filmstrip button[aria-current] img[src]').waitFor()
  await shot('timeline-mobile')
  await page.locator('#play').click()
  await page.locator('#position').filter({ hasText: '2 / 2' }).waitFor()
  await page.locator('#play').filter({ hasText: 'Reproducir' }).waitFor()
  await page.locator('#scrub').press('Home')
  assert.equal(await page.locator('#position').textContent(), '1 / 2')
  await page.locator('#fullView').click()
  await page.waitForFunction(
    () =>
      document.fullscreenElement ||
      document.querySelector('#viewer').classList.contains('wide'),
  )
  await page.locator('#fullView').click()
  await page.locator('#closeView').click()
  await page.locator('#countBar button').first().click()
  await page.locator('#phaseDialog[open] form button').click()
  dailyPhotos = [
    { ...dailyPhotos[0], taken: '2026-12-05', photo_version: 'month-link' },
  ]
  await page.goto(url)
  await page.locator('#periodPhotos').waitFor()
  await page.evaluate(() => window.scrollTo(0, 0))
  await shot('month-link')
  const calendar = page.locator('#calendario')
  const showCalendar = () =>
    calendar.evaluate((el) =>
      el.scrollIntoView({ block: 'start', behavior: 'instant' }),
    )
  await showCalendar()
  await page.locator('#monthPeek img[src]').waitFor()
  await page.locator('#expandCalendar').click()
  await page.locator('#calendario.expanded').waitFor()
  await page.locator('#monthPeek').click()
  await page.waitForFunction(
    () =>
      !document.fullscreenElement &&
      !document.body.classList.contains('calendarOpen'),
  )
  assert.equal(await page.locator('#albumDate').inputValue(), '2026-12')
  await page.locator('#periodPhotos').click()
  assert.equal(await page.locator('#albumDate').inputValue(), '2026-12')
  await seek(1)
  assert.ok(await page.locator('#periodPhotos').isHidden())
  // La galería, el diario y la película comparten el mismo índice público.
  const snapshot = dailyPhotos[0]
  dailyPhotos = [
    ['20', 'rear'],
    ['19', 'front'],
    ['17', 'front'],
    ['14', 'side'],
    ['12', 'front'],
    ['08', 'inside'],
    ['05', 'general'],
  ].map(([d, perspective]) => ({
    ...snapshot,
    taken: '2026-12-' + d,
    photo_version: 'photo-' + d,
    zone_id: d === '14' ? 'portal2' : null,
    zone_note: d === '14' ? 'Prueba <patio>' : null,
    phase_id: d === '20' ? 'foundation' : null,
    perspective,
  }))
  revisions = [{ revision: 1, published_at: '2026-11-30T23:01Z' }]
  comments.push({
    id: 'story',
    posted_on: '2026-12-20',
    created_at: '2026-12-20T08:00Z',
    body: 'Trabajos en la planta baja.',
  })
  await page.goto(url)
  const december = page.locator('.chapter[data-month="2026-12"]')
  await december
    .locator('summary')
    .filter({
      hasText: '7 fotos · 1 comentario · 1 actualización del calendario',
    })
    .waitFor()
  // El explorador nace bajo demanda. La cámara y las capas no cambian la portada.
  assert.equal(await page.locator('#explorerModel path').count(), 0)
  const studio = page.locator('#buildingExplorer')
  const launch = page.locator('#openExplorer')
  const chooseLayer = studio.locator('.chooseLayer')
  const layers = studio.locator('.layerRow input')
  const model = studio.locator('#explorerModel')
  const selectedTime = await slider.inputValue()
  await launch.click()
  await studio.locator('#explorerPhotos img[src]').first().waitFor()
  assert.equal(
    await studio.locator('#explorerPhase').textContent(),
    'Cimentación',
  )
  assert.equal(await studio.locator('#explorerPhotos button').count(), 3)
  assert.deepEqual(
    await studio.locator('#explorerPhotos small').allTextContents(),
    ['Asignada', 'Por fecha', 'Por fecha'],
  )
  await shot('studio-mobile')
  const checkDepth = async () => {
    const upper = await model.locator('[data-depth="-1"]').boundingBox()
    const lower = await model.locator('[data-depth="-2"]').boundingBox()
    const bounds = await studio.locator('#explorerStage').boundingBox()
    assert.ok(
      upper.y + upper.height < lower.y &&
        upper.x >= bounds.x &&
        lower.y + lower.height <= bounds.y + bounds.height,
    )
  }
  await chooseLayer.nth(1).click()
  await model.locator('[data-garage="-1"]').waitFor()
  await page.waitForFunction(
    () =>
      document
        .querySelector('#explorerModel.garageDetail [data-depth="-1"]')
        ?.getBoundingClientRect().top +
        22 <
      document
        .querySelector('#explorerModel [data-depth="-2"]')
        .getBoundingClientRect().top,
  )
  await checkDepth()
  await shot('garage-mobile')
  await studio.locator('#spinRight').click()
  await model.locator('g[data-depth="-2"]').click()
  await studio.locator('#floorDrawing [data-plan="b2"]:visible').waitFor()
  await studio.locator('[data-view=phase]').click()
  await studio.locator('#garageLinks button').first().click()
  await studio.locator('#floorDrawing [data-plan="b1"]:visible').waitFor()
  await studio.locator('#zoneSelect').selectOption('all')
  await studio.locator('[data-view=phase]').click()
  await studio.locator('#explorerToday').click()
  await studio.locator('#explorerPhotos img[src]').first().waitFor()

  const fingersOnModel = await page.context().newCDPSession(page)
  await fingersOnModel.send('Emulation.setTouchEmulationEnabled', {
    enabled: true,
    maxTouchPoints: 2,
  })
  const sceneBox = await studio.locator('#explorerStage').boundingBox()
  const touchY = sceneBox.y + sceneBox.height / 2
  for (const [type, span] of [
    ['touchStart', 34],
    ['touchMove', 72],
    ['touchEnd', 0],
  ]) {
    await fingersOnModel.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: span
        ? [
            { x: 185 - span, y: touchY, id: 0 },
            { x: 185 + span, y: touchY, id: 1 },
          ]
        : [],
    })
  }
  await fingersOnModel.detach()
  assert.ok(parseInt(await studio.locator('#cameraHome').textContent()) > 150)
  await studio.locator('#cameraHome').click()
  await studio.locator('#explorerPhotos button').first().click()
  await page
    .locator('#viewer[open] #frameDate[datetime="2026-12-20"]')
    .waitFor()
  await page.keyboard.press('Escape')
  await page.locator('#viewer').waitFor({ state: 'hidden' })
  assert.ok(await studio.isVisible())
  await studio.locator('[data-view=layers]').click()
  await layers.nth(1).uncheck()
  assert.ok(await model.locator('.garageDepth').isHidden())
  await layers.nth(1).check()
  await checkDepth()
  await chooseLayer.nth(3).click()
  await layers.nth(0).uncheck()
  assert.equal(await model.locator('[data-layer]:visible').count(), 6)
  await studio.locator('#isolateLayer').click()
  assert.equal(await model.locator('[data-layer]:visible').count(), 1)
  assert.ok(await layers.nth(3).isDisabled())
  await studio.locator('#restoreLayers').click()
  assert.equal(await model.locator('[data-layer]:visible').count(), 7)
  await studio.locator('#moreZoom').click()
  assert.equal(await studio.locator('#cameraHome').textContent(), '125%')
  await studio.locator('#explorerStage').press('ArrowRight')
  await studio.locator('#explorerModel[data-angle="55"]').waitFor()
  await studio.locator('#cameraHome').click()
  await studio.locator('#explorerModel[data-angle="45"]').waitFor()
  await page.setViewportSize({ width: 1366, height: 850 })
  await shot('studio-layers')
  const mapTab = studio.locator('[data-view=map]')
  await mapTab.click()
  const pin = (name) => studio.locator('#zonePins [data-zone="' + name + '"]')
  const mapped = studio.locator('#zoneList article')
  await studio.locator('#zoneList img[src]').first().waitFor()
  assert.equal(await studio.locator('#zonePins button').count(), 9)
  const switchFloor = async (level) => {
    await studio.locator('#floorSwitch [data-floor="' + level + '"]').click()
    const drawing = studio.locator('#floorDrawing')
    if (level === 'site') {
      assert.ok(await drawing.isHidden())
      assert.ok(await pin('portal1').isVisible())
      return
    }
    const plan = drawing.locator('img[data-plan="' + level + '"]')
    await plan.evaluate((img) => img.decode())
    assert.ok(await plan.isVisible())
    assert.equal(await drawing.locator('img:visible').count(), 1)
    assert.ok(await pin('portal1').isHidden())
    assert.ok(
      await plan.evaluate(
        (img) =>
          Math.abs(img.offsetHeight - img.parentElement.offsetHeight) <= 1,
      ),
    )
    assert.ok(
      await studio
        .locator('.explorerPanel')
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    )
  }
  await switchFloor('ground')
  await studio.locator('#floorPins [data-zone=portal2]').click()
  assert.equal(await studio.locator('#zoneSelect').inputValue(), 'portal2')
  assert.equal(await mapped.count(), 1)
  await shot('planta-baja')
  await studio.locator('#floorPins [data-zone=parking]').click()
  assert.equal(await studio.locator('#zoneSelect').inputValue(), 'parking')
  assert.match(
    await studio.locator('#floorDescription').textContent(),
    /puerta del garaje.*plaza/,
  )
  await switchFloor('b1')
  assert.match(
    await studio.locator('#floorDescription').textContent(),
    /Aún no disponemos/,
  )
  assert.equal(await studio.locator('#zoneSelect').inputValue(), 'parking')
  await switchFloor('b2')
  assert.match(
    await studio.locator('#floorDescription').textContent(),
    /Z00PS2/,
  )
  assert.equal(await studio.locator('#zoneSelect').inputValue(), 'parking')
  await shot('garaje-2')
  await studio.locator('#zoneSelect').selectOption('all')
  assert.ok(await studio.locator('#floorDrawing').isHidden())
  await switchFloor('site')
  assert.equal(await mapped.count(), 6)
  await studio.locator('#zoneMore').click()
  assert.equal(await mapped.count(), 7)
  await pin('portal2').click()
  assert.equal(await mapped.count(), 1)
  assert.equal(
    await mapped.locator('.zoneComment').textContent(),
    'Prueba <patio>',
  )
  assert.equal(await mapped.locator('patio').count(), 0)
  await pin('side').click()
  assert.equal(await mapped.count(), 0)
  assert.ok(await studio.locator('#zoneCompare').isHidden())
  await pin('front').click()
  assert.equal(await mapped.count(), 3)
  assert.match(await mapped.first().textContent(), /19 de diciembre/)
  await studio.locator('#zoneOrder').click()
  assert.match(await mapped.first().textContent(), /12 de diciembre/)
  // V4.7. El salto desde el mapa conserva la zona y limita el visor a sus fotos.
  await studio.locator('#zoneModel').click()
  const spot = studio.locator('#spotZone')
  assert.equal(await spot.inputValue(), 'front')
  await studio.locator('#spotImage[src]').waitFor()
  assert.equal(await page.textContent('#spotPosition'), '3 de 3')
  assert.equal(await page.getAttribute('#spotDate', 'datetime'), '2026-12-19')
  await page.click('#spotPrev')
  assert.equal(await page.getAttribute('#spotDate', 'datetime'), '2026-12-17')
  await page.click('#spotPhoto')
  await page
    .locator(
      '#viewer[open][data-mode=single] #frameDate[datetime="2026-12-17"]',
    )
    .waitFor()
  assert.equal(await page.locator('#filmstrip button').count(), 3)
  await page.click('#closeView')
  await page.locator('#spotScrub').press('Home')
  assert.equal(await page.getAttribute('#spotDate', 'datetime'), '2026-12-12')
  await page.click('#spotCompare')
  await page.locator('#viewer[open][data-mode=pair]').waitFor()
  assert.equal(await page.locator('#beforePhoto option').count(), 3)
  assert.equal(await page.inputValue('#afterPhoto'), '2')
  assert.match(await page.textContent('#seriesContext'), /Fachada principal/)
  await page.click('#closeView')
  await page.click('#spotMovie')
  await page.locator('#viewer[open][data-mode=time]').waitFor()
  assert.equal(await page.locator('#filmstrip button').count(), 3)
  await page.click('#closeView')
  await spot.selectOption('portal2')
  assert.equal(await page.textContent('#spotNote'), 'Prueba <patio>')
  assert.equal(await page.locator('#spotNote patio').count(), 0)
  assert.ok(await page.isHidden('#spotActions'))
  await spot.selectOption('side')
  assert.ok(await page.isHidden('#spotContent'))
  assert.match(await page.textContent('#spotMessage'), /Aún no hay fotos/)
  await spot.selectOption('none')
  assert.ok(await page.isHidden('#photoPins'))
  assert.equal(await page.textContent('#spotPosition'), '2 de 2')
  await spot.selectOption('front')
  await page.click('#spotMap')
  assert.equal(await page.inputValue('#zoneSelect'), 'front')
  assert.equal(await mapped.count(), 3)
  assert.match(await mapped.first().textContent(), /12 de diciembre/)
  await shot('map-desktop')
  await studio.locator('#zoneCompare').click()
  await page.locator('#viewer[open][data-mode=pair]').waitFor()
  assert.equal(await page.locator('#beforePhoto option').count(), 3)
  await page.keyboard.press('Escape')
  await studio.locator('#zoneMovie').click()
  await page.locator('#viewer[open][data-mode=time]').waitFor()
  assert.equal(await page.locator('#filmstrip button').count(), 3)
  await page.keyboard.press('Escape')
  await mapped.first().locator('button').click()
  await page
    .locator('#viewer[open] #frameDate[datetime="2026-12-12"]')
    .waitFor()
  assert.ok(await page.locator('#zoneEdit').isHidden())
  await page.keyboard.press('Escape')
  assert.equal(await studio.locator('#zoneSelect').inputValue(), 'front')
  await studio.locator('#zoneSelect').selectOption('none')
  assert.equal(await mapped.count(), 2)
  await studio.locator('#zonePlans summary').click()
  assert.equal(await studio.locator('#zonePlans a').count(), 3)
  await pin('portal2').click()
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [740, 360],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height })
    await switchFloor('ground')
    await switchFloor('b1')
    await switchFloor('b2')
    await switchFloor('site')
    await pin('portal2').click()
    await shot('map-' + width)
    assert.ok(
      await studio.evaluate((el) => {
        const stage = el.querySelector('#explorerStage').getBoundingClientRect()
        const pins = Array.from(el.querySelectorAll('#zonePins button'), (b) =>
          b.getBoundingClientRect(),
        )
        return (
          el.scrollWidth <= el.clientWidth &&
          pins.every(
            (a, i) =>
              a.left >= stage.left - 1 &&
              a.right <= stage.right + 1 &&
              a.top >= stage.top - 1 &&
              a.bottom <= stage.bottom + 1 &&
              pins
                .slice(i + 1)
                .every(
                  (b) =>
                    a.right <= b.left ||
                    a.left >= b.right ||
                    a.bottom <= b.top ||
                    a.top >= b.bottom,
                ),
          )
        )
      }),
      'Marcadores del mapa a ' + width,
    )
  }
  await page.setViewportSize({ width: 1366, height: 850 })
  await studio.locator('[data-view=exterior]').click()
  await studio.locator('#studioTools').waitFor()
  const lite = studio.locator('#liteModel')
  if ((await lite.textContent()) === 'Activar 3D') await lite.click()
  const rendered = (n) =>
    studio.locator('#orbitModel[data-rendered="' + n + '"]').waitFor()
  await rendered(7)
  const orbitStep = studio.locator('#orbitStep')
  await orbitStep.press('Home')
  await page.click('#showSpots')
  await rendered(7)
  const frontSpot = studio.locator('#photoPins [data-spot=front]')
  await frontSpot.waitFor()
  assert.equal(
    await frontSpot.getAttribute('aria-label'),
    'Fachada principal · 3 fotos',
  )
  await page.click('#moreZoom')
  await frontSpot.click()
  assert.equal(await page.textContent('#cameraHome'), '100%')
  await shot('orbit-front')
  await spot.selectOption('portal2')
  await studio.locator('#orbitModel[data-yaw="69"]').waitFor()
  await studio.locator('[data-spot=portal2]').waitFor()
  await shot('orbit-portal')
  await studio.locator('#photoPins [data-spot=front]').click()
  assert.equal(await spot.inputValue(), 'front')
  await studio
    .locator('#spotLinks button')
    .filter({ hasText: 'Portal 2' })
    .click()
  assert.equal(await spot.inputValue(), 'portal2')
  await spot.selectOption('parking')
  await studio.locator('#cutLabels').waitFor()
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [740, 360],
  ]) {
    await page.setViewportSize({ width, height })
    await studio.locator('[data-spot=parking]').waitFor()
    assert.ok(
      await studio
        .locator('.explorerPanel')
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    )
    await shot('orbit-parking-' + width)
  }
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.click('#liteModel')
  assert.ok(await page.isHidden('#photoPins'))
  await spot.selectOption('front')
  await page.locator('#spotImage[src]').waitFor()
  await page.click('#liteModel')
  await frontSpot.waitFor()
  await page.click('#showModel')
  await rendered(0)
  await orbitStep.press('End')
  await rendered(7)
  await studio.locator('[data-shot=square]').click()
  assert.match(
    await studio.locator('#orbitHint').textContent(),
    /Plaza peatonal/,
  )
  await studio.locator('#orbitLight').press('End')
  assert.equal(await studio.locator('#sunLabel').textContent(), 'Tarde')
  for (const [shotName, yaw] of [
    ['rear', 178],
    ['side', -114],
    ['courtyard', -56],
    ['section', 5],
  ]) {
    const button = studio.locator('[data-shot=' + shotName + ']')
    await button.click()
    await studio.locator('#orbitModel[data-yaw="' + yaw + '"]').waitFor()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    if (shotName === 'section')
      assert.match(
        await studio.locator('#orbitHint').textContent(),
        /orientativa/,
      )
    else
      assert.match(await studio.locator('#orbitHint').textContent(), /terrazas/)
    await shot('studio-' + shotName)
  }
  await orbitStep.press('Home')
  await rendered(0)
  assert.ok(await studio.locator('#cutLabels').isHidden())
  await orbitStep.press('ArrowRight')
  await rendered(1)
  assert.deepEqual(
    await studio.locator('#cutLabels span:visible').allTextContents(),
    ['−2'],
  )
  await orbitStep.press('ArrowRight')
  await rendered(2)
  assert.deepEqual(
    await studio.locator('#cutLabels span:visible').allTextContents(),
    ['−1', '−2'],
  )
  await orbitStep.press('End')
  await rendered(7)
  await studio.locator('#cutInfo [data-depth="-2"]').click()
  assert.match(
    await studio.locator('#floorDescription').textContent(),
    /Z00PS2/,
  )
  await studio.locator('[data-view=exterior]').click()
  await rendered(7)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await studio.locator('#buildTour').click()
  await page.waitForFunction(
    () =>
      Math.abs(Number(document.querySelector('#orbitModel').dataset.boom)) >
      0.01,
  )
  await studio.locator('#buildTour').click()
  assert.equal(
    await studio.locator('#buildTour').getAttribute('aria-pressed'),
    'false',
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await orbitStep.press('End')
  await rendered(7)
  await lite.click()
  await studio.locator('#explorerModel.exterior[data-angle="32"]').waitFor()
  assert.equal(await model.locator('.frontStreet').count(), 1)
  await model.locator('.garageDoor').first().waitFor()
  await model.locator('.pedestrianSquare').waitFor()
  await lite.click()
  await rendered(7)
  assert.ok(await model.locator('.pool').isHidden())
  await shot('studio-exterior')
  await studio.locator('[data-view=aerial]').click()
  await studio.locator('#explorerModel.aerial[data-angle="45"]').waitFor()
  assert.deepEqual(await model.locator('.siteLabels text').allTextContents(), [
    'Portal 1',
    'Portal 2',
    'Portal 3',
    'Patio',
  ])
  assert.ok(await model.locator('.pool').isVisible())
  await shot('studio-aerial')
  await model.locator('.pool path').nth(1).click()
  assert.equal(
    await studio.locator('#explorerPhase').textContent(),
    'Acabados interiores',
  )
  assert.equal(await studio.getAttribute('data-view'), 'aerial')
  await studio.locator('[data-view=exterior]').click()
  await rendered(7)
  await page.locator('#theme').evaluate((el) => {
    el.value = 'light'
    el.dispatchEvent(new Event('change'))
  })
  await shot('studio-light')
  await page.locator('#theme').evaluate((el) => {
    el.value = 'dark'
    el.dispatchEvent(new Event('change'))
  })
  await chooseLayer.nth(2).click()
  assert.equal(await model.locator('[data-layer]:visible').count(), 3)
  assert.equal(await studio.locator('#explorerPhotos button').count(), 0)
  await studio.locator('#explorerToday').click()
  await studio.locator('#explorerPhotos img[src]').first().waitFor()
  await shot('studio-today')
  // La vista de plantas conserva la fecha de portada y usa el álbum publicado.
  const floorTab = studio.locator('[data-view=floors]')
  const stack = studio.locator('#storeyModel')
  const core = (n) => studio.locator('#portalChoices [data-core="' + n + '"]')
  const floorButton = (name) =>
    studio.locator('#storeyList').getByRole('button', { name, exact: true })
  assert.equal(await stack.locator('[data-storey]').count(), 0)
  await floorTab.click()
  assert.equal(await stack.locator('[data-storey]:visible').count(), 7)
  assert.equal(await stack.getAttribute('data-level'), 'separated')
  assert.ok(await model.isHidden())
  assert.equal(await stack.locator('.floorBadge:visible').count(), 7)
  await shot('plantas')
  await studio.locator('#stackFloors').click()
  assert.equal(await stack.getAttribute('data-level'), 'joined')
  await studio.locator('#stackFloors').click()
  await stack.locator('[data-storey="2"] .floorBadge').click()
  assert.equal(await stack.locator('[data-storey]:visible').count(), 3)
  assert.equal(await stack.locator('image:visible').count(), 2)
  await stack.locator('[data-core="2"]').click()
  assert.equal(await core(2).getAttribute('aria-pressed'), 'true')
  assert.equal(
    await page.evaluate(() => localStorage.getItem('adrio:portal')),
    '2',
  )
  await shot('portal-baja')
  await studio.locator('#portalPhotos').click()
  assert.equal(await studio.locator('#zoneSelect').inputValue(), 'portal2')
  assert.equal(await mapped.count(), 1)
  await floorTab.click()
  await studio.locator('#explorerStage').press('ArrowUp')
  assert.equal(await stack.getAttribute('data-level'), '3')
  await studio.locator('#explorerStage').press('ArrowRight')
  assert.equal(await stack.getAttribute('data-angle'), '46')
  await studio.locator('#moreZoom').click()
  assert.match(await stack.getAttribute('style'), /scale\(1.25\)/)
  await studio.locator('#cameraHome').click()
  for (const [name, plan] of [
    ['Sótano −1', 'b1'],
    ['Sótano −2', 'b2'],
    ['Planta baja', 'ground'],
    ['Cubierta', 'site'],
  ]) {
    await floorButton(name).click()
    await studio.locator('#storeyMap').click()
    assert.equal(
      await studio.locator('#explorerStage').getAttribute('data-floor'),
      plan,
    )
    if (plan === 'site')
      assert.equal(await studio.locator('#zoneSelect').inputValue(), 'roof')
    await floorTab.click()
  }
  await studio.locator('#stackFloors').click()
  assert.equal(await stack.locator('.coreTrace circle:visible').count(), 7)
  await studio.locator('.dismiss').click()
  await page.click('#openPhotoModel')
  assert.equal(await spot.inputValue(), 'rear')
  await page.locator('#spotImage[src]').waitFor()
  await studio.locator('.dismiss').click()
  await page.locator('#spotImage:not([src])').waitFor({ state: 'attached' })
  await launch.click()
  await floorTab.click()
  assert.equal(await core(2).getAttribute('aria-pressed'), 'true')
  await core(2).click()
  assert.equal(
    await page.evaluate(() => localStorage.getItem('adrio:portal')),
    null,
  )
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await floorButton('Ático').click()
  await floorButton('Sótano −2').click()
  await studio.locator('#storeyModel:not(.moving)[data-level="0"]').waitFor()
  assert.equal(await stack.locator('[data-storey]:visible').count(), 1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await studio.locator('#stackFloors').click()
  for (const [width, height] of [
    [320, 568],
    [740, 360],
    [768, 1024],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await floorTab.click()
    assert.ok(
      await studio.evaluate((el) => {
        const stage = el.querySelector('#explorerStage').getBoundingClientRect()
        const panel = el.querySelector('.explorerPanel')
        const canvas = el.querySelector('.explorerCanvas')
        return (
          canvas.scrollWidth <= canvas.clientWidth &&
          panel.scrollWidth <= panel.clientWidth &&
          Array.from(el.querySelectorAll('#storeyModel .floorBadge')).every(
            (b) => {
              const rect = b.getBoundingClientRect()
              return (
                rect.left >= stage.left &&
                rect.top >= stage.top &&
                rect.bottom <= stage.bottom
              )
            },
          )
        )
      }),
      'Vista de plantas a ' + width,
    )
    await shot('plantas-' + width)
    await studio.locator('[data-view=layers]').click()
    assert.ok(
      await studio.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.querySelector('.explorerPanel').scrollWidth <=
            el.querySelector('.explorerPanel').clientWidth,
      ),
      'Ancho del explorador ' + width,
    )
    await shot('studio-' + width)
  }
  await studio.locator('.dismiss').click()
  assert.equal(await slider.inputValue(), selectedTime)
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    'openExplorer',
  )
  await launch.click()
  await studio.locator('#explorerAlbum').click()
  assert.equal(await studio.isVisible(), false)
  assert.equal(
    await page.locator('#viewPhase').getAttribute('aria-pressed'),
    'true',
  )
  await page.evaluate(() => window.scrollTo(0, 0))

  // Las preferencias privadas nunca modifican la selección pública ni se exportan.
  const homeKey = 'adrio:home:v1:/'
  const savedHome = () => page.evaluate((k) => localStorage.getItem(k), homeKey)
  const homePhrase = 'BosqueAmplioNaranjaPrueba483'
  const homeTraffic = []
  let autoDownloads = 0
  const inspectHome = (req) =>
    homeTraffic.push(req.url() + ' ' + (req.postData() || ''))
  const watchDownload = () => autoDownloads++
  page.on('request', inspectHome)
  page.on('download', watchDownload)
  const homeUrl = page.url()
  await page.click('#homeEdit')
  await page.click('#homeApply')
  assert.match(await page.textContent('#homeError'), /portal y planta/)
  await page.selectOption('#homePortal', '2')
  await page.selectOption('#homeLevel', '2')
  await page.selectOption('#homeDoor', 'A')
  await page.fill('#homeArea', '92,71')
  assert.equal(await page.inputValue('#homeRooms'), '2')
  await page.click('#homeExtras summary')
  await page.selectOption('#homeParking', '2')
  await page.fill('#homeSpace', '817')
  await page.selectOption('#homeStorage', '1')
  await page.fill('#homeBox', '653')
  await page.click('#homeApply')
  assert.equal(await savedHome(), null)
  assert.equal(await page.textContent('#homeTitle'), 'Portal 2 · Bajo A')
  assert.equal(await page.textContent('#homeCount'), '1 foto')
  await page.click('#homeDetails summary')
  assert.match(await page.textContent('#homeFeed'), /Prueba <patio>/)
  assert.equal(await page.locator('#homeFeed patio').count(), 0)
  await page.click('#homeLocate')
  assert.equal(await stack.getAttribute('data-level'), '2')
  assert.equal(await stack.locator('.homeFootprint').count(), 1)
  await core(3).click()
  assert.equal(
    await page.evaluate(() => localStorage.getItem('adrio:portal')),
    null,
  )
  await studio.locator('.dismiss').click()
  await stack.locator('.homeFootprint').waitFor({ state: 'detached' })
  assert.equal(await stack.getAttribute('data-portal'), '0')
  await page.click('#homePhotos')
  assert.equal(await page.inputValue('#zoneSelect'), 'portal2')
  assert.equal(await mapped.count(), 1)
  await studio.locator('.dismiss').click()
  for (const [button, level] of [
    ['homeGarage', 'b2'],
    ['homeLocker', 'b1'],
  ]) {
    await page.click('#' + button)
    assert.equal(
      await studio.locator('#explorerStage').getAttribute('data-floor'),
      level,
    )
    await studio.locator('.dismiss').click()
  }
  await page.click('#homeEdit')
  await page.selectOption('#homeLevel', '3')
  assert.equal(await page.inputValue('#homeRooms'), '0')
  await page.click('#homeApply')
  await page.click('#homeLocate')
  assert.equal(await stack.locator('.homeFootprint').count(), 0)
  assert.equal(await stack.getAttribute('data-level'), '3')
  const hideHome = () =>
    page.evaluate(() => {
      Object.defineProperty(document, 'hidden', {
        value: true,
        configurable: true,
      })
      document.dispatchEvent(new Event('visibilitychange'))
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
  await hideHome()
  assert.equal(await studio.isVisible(), false)
  assert.equal(await page.textContent('#homeTitle'), 'Mi vivienda')
  assert.equal(await savedHome(), null)
  await page.click('#homeEdit')
  assert.equal(await page.inputValue('#homeDoor'), '')
  await page.selectOption('#homePortal', '1')
  await page.selectOption('#homeLevel', '4')
  await page.selectOption('#homeDoor', 'C')
  await page.fill('#homeArea', '92,71')
  await page.check('#homeSave')
  await page.fill('#homePassword', homePhrase)
  await page.click('#homeApply')
  assert.match(await page.textContent('#homeError'), /coincidir/)
  await page.fill('#homeConfirm', homePhrase)
  await page.click('#homeApply')
  await page.locator('#homeDialog').waitFor({ state: 'hidden' })
  const encrypted = await savedHome()
  assert.ok(encrypted && !encrypted.includes(homePhrase))
  assert.equal(await page.inputValue('#homePassword'), '')
  assert.match(await page.textContent('#homeHint'), /92,71/)
  await page.click('#homeLocate')
  await hideHome()
  await stack.locator('.homeFootprint').waitFor({ state: 'detached' })
  assert.equal(await page.textContent('#homeTitle'), 'Mi vivienda')
  assert.equal(await page.textContent('#homeInfo'), '')
  assert.equal(await savedHome(), encrypted)
  await page.click('#homeEdit')
  await page.fill('#homePassword', 'Frase de prueba incorrecta')
  await page.click('#homeApply')
  await page.locator('#homeError:not(:empty)').waitFor()
  assert.equal(await page.isVisible('#homeBody'), false)
  assert.equal(await page.inputValue('#homePassword'), '')
  await page.fill('#homePassword', homePhrase)
  await page.click('#homeApply')
  await page.locator('#homeBody').waitFor()
  assert.equal(await page.textContent('#homeTitle'), 'Portal 1 · 2.º C')
  await page.click('#homeLock')
  page.once('dialog', (d) => d.accept())
  await page.click('#homeForget')
  assert.equal(await savedHome(), null)
  assert.equal(page.url(), homeUrl)
  assert.equal(autoDownloads, 0)
  assert.ok(
    !homeTraffic.some(
      (t) =>
        t.includes(homePhrase) ||
        t.includes(encrypted) ||
        /92,71|92%2C71|homeSpace|homeBox|homeDoor|adrio:home/.test(t),
    ),
  )
  assert.ok(
    !(await page.evaluate(
      (phrase) =>
        [localStorage, sessionStorage].some((storage) =>
          JSON.stringify(storage).includes(phrase),
        ),
      homePhrase,
    )),
  )
  page.off('request', inspectHome)
  page.off('download', watchDownload)
  await page.evaluate(() => window.scrollTo(0, 0))
  // Los informes se generan bajo demanda en el dispositivo y solo con datos públicos.
  assert.equal(
    await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .some((r) => r.name.includes('pdf-lib')),
    ),
    false,
  )
  await page.locator('#openReport').click()
  assert.equal(await page.locator('#reportMonth').inputValue(), '2026-12')
  assert.equal(await page.locator('#photoChoices input:checked').count(), 4)
  assert.equal(await page.locator('#photoChoices input:disabled').count(), 3)
  await page.locator('#photoChoices input').first().uncheck()
  await page.locator('#photoChoices input').last().check()
  await page.locator('#photoChoices img[src]').first().waitFor()
  await shot('report-mobile')
  const pdfReady = page.waitForEvent('download', { timeout: 10000 })
  await page.locator('#makeReport').click()
  const filePDF = await pdfReady
  assert.equal(filePDF.suggestedFilename(), 'Adrio-III-2026-12.pdf')
  const pdfData = await readFile(await filePDF.path())
  assert.equal(pdfData.subarray(0, 5).toString(), '%PDF-')
  assert.ok(pdfData.toString('latin1').includes('/Image'))
  if (process.env.SHOTS)
    await writeFile(process.env.SHOTS + '/monthly.pdf', pdfData)
  await page.locator('#reportMonth').selectOption('2026-11')
  assert.equal(await page.locator('#photoChoices input').count(), 0)
  await page.locator('#reportDialog .dismiss').click()
  await page.keyboard.press('Control+k')
  await page.locator('#query').fill('fachada 19/12/2026')
  assert.equal(await page.locator('#findResults button').count(), 1)
  await page.locator('#query').press('Enter')
  assert.ok(
    await page.locator('#viewer').isVisible(),
    JSON.stringify({
      errors,
      active: await page.evaluate(() => document.activeElement.id),
    }),
  )
  await page
    .locator('#viewer[open] #frameDate[datetime="2026-12-19"]')
    .waitFor()
  await page.locator('#closeView').click()
  await page.locator('#findOpen').click()
  await page.locator('#query').fill('cimentacion')
  await shot('search-mobile')
  await page.locator('#findFilters button').filter({ hasText: 'Fases' }).click()
  await page.locator('#findResults button').first().click()
  await page.locator('#phaseDialog[open] .dismiss').click()
  await page.locator('#findOpen').click()
  await page.locator('#query').fill('planta baja')
  await page.locator('#findResults button').click()
  await page.locator('#comentario-story').waitFor()
  assert.ok(await page.locator('#bulletin').isHidden())
  await revealTools()
  await page.locator('#alertsOpen').click()
  assert.equal(await page.locator('#alertForm input:checked').count(), 0)
  await page.locator('#alertForm [value=comment]').check()
  // Nunca se solicita permiso ni se lanza una notificación en el sistema del equipo.
  await page.evaluate(() => {
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: { permission: 'denied', requestPermission: async () => 'denied' },
    })
  })
  await page.locator('#systemAlerts').check()
  await page.locator('#alertForm button[type=submit]').click()
  await page
    .locator('#alertStatus')
    .filter({ hasText: 'no ha concedido permiso' })
    .waitFor()
  await page.evaluate(() => {
    Notification.permission = 'granted'
    Notification.requestPermission = async () => 'granted'
  })
  await page.locator('#systemAlerts').check()
  await shot('alerts-mobile')
  await page.locator('#alertForm button[type=submit]').click()
  await page.locator('#preferences .dismiss').click()
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: {
        permission: 'granted',
        requestPermission: async () => 'granted',
      },
    })
    window.received = []
    navigator.serviceWorker.getRegistration = async () => ({
      getNotifications: async () => [],
      showNotification: async (title, opts) =>
        window.received.push({ title, body: opts.body }),
    })
  })
  comments.push({
    id: 'just-now',
    posted_on: '2026-12-20',
    created_at: '2026-12-20T12:01:00Z',
    body: 'Publicación reciente',
  })
  await page.reload()
  await page
    .locator('#readBulletin')
    .filter({ hasText: '1 comentario' })
    .waitFor()
  assert.deepEqual(await page.evaluate(() => window.received), [
    { title: 'Adrio III · Novedades', body: '1 comentario' },
  ])
  await page.locator('#readBulletin').click()
  await page.locator('#newsDialog[open] .dismiss').click()
  await page.reload()
  await page.locator('#comentario-just-now').waitFor()
  assert.equal(await page.evaluate(() => window.received.length), 0)
  assert.ok(await page.locator('#bulletin').isHidden())
  await revealTools()
  await page.locator('#alertsOpen').click()
  await page.locator('#stopAlerts').click()
  await page.locator('#preferences .dismiss').click()
  comments.pop()
  await page.reload()
  await december.locator('summary').waitFor()
  await page.locator('#viewGallery').click()
  assert.equal(await page.locator('#albumDate').inputValue(), '2026')
  assert.equal(await page.locator('#dailyImages .mosaic figure').count(), 7)
  const topOf = async (selector) =>
    page
      .locator(selector)
      .evaluate((el) =>
        el.scrollIntoView({ block: 'start', behavior: 'instant' }),
      )
  await topOf('#album')
  await page.locator('.mosaic .photoOpen img[src]').first().waitFor()
  await shot('gallery-mobile')
  await page.locator('.mosaic .photoOpen').nth(2).click()
  await page.locator('#filmstrip [aria-current] img[src]').waitFor()
  assert.equal(await page.locator('#filmstrip button').count(), 7)
  await page.locator('#planView').click()
  await page
    .locator('#plannedPhase')
    .filter({ hasText: 'Cimentación' })
    .waitFor()
  assert.equal(
    await page.locator('#plannedFrame [data-layer]:visible').count(),
    1,
  )
  await page.locator('#filmstrip button').first().click()
  await page.locator('#frameDate[datetime="2026-12-05"]').waitFor()
  assert.equal(
    await page
      .locator('#filmstrip button')
      .first()
      .getAttribute('aria-current'),
    'true',
  )
  await page.keyboard.press('ArrowRight')
  await page.locator('#frameDate[datetime="2026-12-08"]').waitFor()
  assert.equal(
    await page.locator('#filmstrip button').nth(1).getAttribute('aria-current'),
    'true',
  )
  assert.equal(await page.locator('#filmstrip button[tabindex="0"]').count(), 1)
  await shot('plan-mobile')
  await page.setViewportSize({ width: 320, height: 568 })
  assert.ok(
    await page
      .locator('.viewerShell')
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  await shot('plan-desktop')
  await page.locator('#dualView').click()
  assert.equal(await page.locator('#angle').inputValue(), 'front')
  assert.equal(await page.locator('#beforePhoto').inputValue(), '0')
  assert.equal(await page.locator('#afterPhoto').inputValue(), '2')
  await page.locator('#overlayPhoto[src]').waitFor()
  assert.match(await page.locator('#frameDate').textContent(), /12 dic/)
  assert.match(await page.locator('#otherDate').textContent(), /19 dic/)
  await page.locator('#angle').selectOption('')
  assert.equal(await page.locator('#afterPhoto').inputValue(), '6')
  await page.locator('#closeView').click()
  await topOf('#album')
  await shot('gallery-desktop')
  await topOf('#diario')
  await december.locator('.dayMosaic img[src]').first().waitFor()
  await shot('journal-desktop')
  await page.locator('#foldChapters').click()
  assert.equal(await page.locator('.chapter[open]').count(), 0)
  await page.locator('#chapterMonth').selectOption('2026-12')
  assert.equal(await page.locator('.chapter[open]').count(), 1)
  await page.setViewportSize({ width: 390, height: 844 })
  await topOf('#diario')
  await shot('journal-mobile')
  await december.locator('.dayMosaic button').first().click()
  await page
    .locator('#viewer[open] #frameDate[datetime="2026-12-20"]')
    .waitFor()
  await page.locator('#closeView').click()
  await page.locator('#filter').selectOption('delivery')
  assert.equal(await page.locator('#entries .chapter').count(), 0)
  await page.locator('#filter').selectOption('')
  await page.locator('#moreNews').click()
  await page
    .locator('#newsList button')
    .filter({ hasText: 'Trabajos en la fachada principal' })
    .click()
  await page
    .locator('.chapter[data-month="2026-11"][open] .siteComment')
    .waitFor()
  // V4.5. Ninguna prueba abre el dispositivo físico.
  dailyPhotos.push({
    ...snapshot,
    taken: '2026-12-11',
    photo_version: 'portal-prev',
    zone_id: 'portal2',
    perspective: 'front',
  })
  await page.goto(url)
  await page.locator('#seriesPanel').scrollIntoViewIfNeeded()
  await page.locator('#seriesStage.ready').waitFor()
  assert.equal(await page.inputValue('#seriesSelect'), 'front')
  assert.equal(await page.textContent('#seriesSpan'), '7 días entre fotos')
  await page.selectOption('#seriesSelect', 'portal2')
  await page.locator('#seriesStage.ready').waitFor()
  assert.equal(
    await page.getAttribute('#seriesStart', 'datetime'),
    '2026-12-11',
  )
  assert.equal(await page.getAttribute('#seriesEnd', 'datetime'), '2026-12-14')
  await page.locator('#seriesSplit').press('ArrowRight')
  await page.click('#seriesExpand')
  await page.locator('#overlayPhoto[src]').waitFor()
  assert.equal(await page.inputValue('#reveal'), '51')
  assert.equal(await page.locator('#afterPhoto option').count(), 2)
  assert.equal(await page.textContent('#seriesContext'), 'Portal 2 · 3 días')
  await page.click('#closeView')
  await page.click('#seriesPlay')
  await page.locator('#frameDate[datetime="2026-12-11"]').waitFor()
  assert.match(await page.textContent('#frameDate'), /Plan realista/)
  assert.equal(await page.locator('#timeTicks i').count(), 2)
  await page.selectOption('#speed', '250')
  await page.locator('#frameDate[datetime="2026-12-14"]').waitFor()
  await page.click('#closeView')
  await page.click('#homeEdit')
  await page.selectOption('#homePortal', '2')
  await page.selectOption('#homeLevel', '3')
  await page.click('#homeApply')
  await page.click('#homeCompare')
  assert.equal(await page.locator('#beforePhoto option').count(), 2)
  await page.click('#closeView')
  await page.click('#homeMovie')
  await page.locator('#framePhoto[src]').waitFor()
  assert.equal(await page.locator('#filmstrip button').count(), 2)
  await hideHome()
  assert.equal(await page.isVisible('#viewer'), false)
  assert.equal(await page.textContent('#seriesContext'), '')
  assert.equal(await page.locator('#filmstrip button').count(), 0)
  assert.equal(await page.textContent('#homeTitle'), 'Mi vivienda')
  const cameraPending = pendingPhotos.length
  await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 720
    canvas.height = 480
    const ctx = canvas.getContext('2d')
    window.cameraChecks = { requests: [], tracks: [], denied: false }
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: async (constraints) => {
          const check = window.cameraChecks
          check.requests.push(constraints)
          if (check.denied) throw new DOMException('Denied', 'NotAllowedError')
          const stream = canvas.captureStream(12)
          check.tracks.push(stream.getVideoTracks()[0])
          ctx.fillStyle = '#2066c8'
          ctx.fillRect(0, 0, 720, 480)
          if (check.delay)
            await new Promise((resolve) => {
              check.release = resolve
            })
          return stream
        },
      },
    })
  })
  await page.click('#seriesCamera')
  await page.locator('#startCamera:enabled').waitFor()
  assert.equal(
    await page.evaluate(() => window.cameraChecks.requests.length),
    0,
  )
  assert.match(
    await page.locator('#cameraRef option:checked').textContent(),
    /Portal 2 · 14/,
  )
  await page.evaluate(() => (window.cameraChecks.denied = true))
  await page.click('#startCamera')
  await page.locator('#cameraStatus').filter({ hasText: 'permiso' }).waitFor()
  await page.evaluate(() => (window.cameraChecks.denied = false))
  await page.click('#startCamera')
  await page.locator('#takePhoto:visible').waitFor()
  assert.ok(
    await page.evaluate(() =>
      window.cameraChecks.requests.every((c) => c.audio === false),
    ),
  )
  await page.locator('#cameraOpacity').press('ArrowRight')
  assert.equal(await page.textContent('#cameraPercent'), '41 %')
  await shot('camera-guide')
  await page.click('#takePhoto')
  await page.locator('#cameraShot[src]').waitFor()
  assert.equal(
    await page.evaluate(() => window.cameraChecks.tracks.at(-1).readyState),
    'ended',
  )
  // La fotografía contiene únicamente el fondo azul de la cámara simulada.
  assert.ok(
    await page.locator('#cameraShot').evaluate(async (image) => {
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 12
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image, 0, 0, 12, 12)
      return ctx
        .getImageData(0, 0, 12, 12)
        .data.every((v, i) => Math.abs(v - [32, 102, 200, 255][i % 4]) < 5)
    }),
  )
  await page.click('#retakePhoto')
  await page.click('#takePhoto')
  await page.click('#usePhoto')
  await page.locator('#dropChosen').waitFor()
  assert.equal(await page.textContent('#shareName'), 'obra.jpg')
  assert.equal(pendingPhotos.length, cameraPending)
  assert.equal(await page.getAttribute('#cameraShot', 'src'), null)
  await page.click('#discardPhoto')
  assert.ok(await page.isDisabled('#addDaily'))
  await page.click('#openCamera')
  await page.click('#startCamera')
  await page.locator('#takePhoto:visible').waitFor()
  await hideHome()
  assert.equal(await page.isVisible('#cameraDialog'), false)
  assert.ok(
    await page.evaluate(() =>
      window.cameraChecks.tracks.every((track) => track.readyState === 'ended'),
    ),
  )
  await page.evaluate(() => (window.cameraChecks.delay = true))
  await page.click('#openCamera')
  await page.click('#startCamera')
  await page.waitForFunction(() => !!window.cameraChecks.release)
  await page.keyboard.press('Escape')
  await page.locator('#cameraDialog').waitFor({ state: 'hidden' })
  await page.evaluate(() => window.cameraChecks.release())
  await page.waitForFunction(() =>
    window.cameraChecks.tracks.every((track) => track.readyState === 'ended'),
  )
  assert.equal(pendingPhotos.length, cameraPending)
  // Una imagen histórica retirada del álbum sigue en su observación.
  revisions = []
  dailyPhotos = []
  comments = []
  diaryRows = [
    {
      id: owner,
      observed: '2022-01-03',
      published_at: stamp,
      phase: 'foundation',
      title: 'Archivo',
      body: 'Prueba',
      photo: owner + '.webp',
      caption: 'Imagen antigua',
    },
  ]
  await page.goto(url)
  await page.locator('#entries .thumbnail').click()
  await page.locator('#photoDialog[open] img').waitFor()
  await page.locator('#photoDialog button').click()
  diaryRows = []
  await page.goto(url)
  async function shot(name) {
    if (process.env.SHOTS) {
      await mkdir(process.env.SHOTS, { recursive: true })
      await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
    }
  }
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
    [768, 1024],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height })
    await page.reload()
    await page
      .locator('#status')
      .filter({ hasText: 'Publicación sincronizada' })
      .waitFor()
    await phaseAtCover('Cimentación', 1)
    for (const theme of ['light', 'dark']) {
      await chooseTheme(theme)
      await page.evaluate(() => window.scrollTo(0, 0))
      await shot(width + '-' + theme)
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        'Overflow at ' + width,
      )
    }
    if (width > 720) {
      assert.ok(await page.locator('#navExplorer').isHidden())
    }
    if (width <= 390) {
      assert.equal(await page.locator('#scale').inputValue(), '3')
      assert.ok(await page.locator('.navlinks').isVisible())
      assert.ok(await page.locator('.brand span').isVisible())
      await page.locator('.navlinks [href="#portada"][aria-current]').waitFor()
      assert.equal(await page.locator('.navlinks svg:visible').count(), 5)
      assert.ok(
        await page.locator('.navlinks').evaluate((nav) => {
          const boxes = Array.from(nav.children, (el) =>
            el.getBoundingClientRect(),
          )
          return boxes.every(
            (box, i) =>
              box.width >= 44 &&
              box.height >= 44 &&
              (!i || boxes[i - 1].right <= box.left + 1) &&
              box.bottom <= innerHeight + 1,
          )
        }),
      )
      assert.ok(await page.locator('#portada .skyline').isVisible())
      assert.equal(
        await page
          .locator('.skyline')
          .evaluate((el) => el.getAnimations({ subtree: true }).length),
        0,
      )
      assert.ok(
        await page
          .locator('#simulation')
          .evaluate(
            (el) =>
              el.getBoundingClientRect().bottom <=
              document.querySelector('.navlinks').getBoundingClientRect().top,
          ),
      )
      assert.ok(
        await page
          .locator('.scroll')
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        'Trimestres en ' + width,
      )
    }
    if (width === 390) {
      await revealTools()
      await page.locator('#siteSheet [data-guide]').click()
      const guide = page.locator('#guideDialog')
      const closeHelp = guide.locator('.dismiss')
      const startY = (await closeHelp.boundingBox()).y
      await guide.evaluate((el) => (el.scrollTop = el.scrollHeight))
      assert.ok(Math.abs((await closeHelp.boundingBox()).y - startY) < 1)
      assert.ok(await page.locator('#siteSheet').isHidden())
      assert.equal(await page.locator('#guideSection').inputValue(), 'inicio')
      assert.equal(
        await page.locator('#guideSection option[value=admin]').count(),
        0,
      )
      await page.locator('#guideSection').selectOption('fotos')
      assert.match(
        await page.locator('#guideContent').innerText(),
        /tres pendientes en total/,
      )
      await page.keyboard.press('Escape')
      assert.ok(await page.locator('#siteMenu:focus').count())
      for (const key of [
        'inicio',
        'vivienda',
        'calendario',
        'fotos',
        'diario',
      ]) {
        await page.locator('main [data-guide="' + key + '"]').click()
        assert.equal(await page.locator('#guideSection').inputValue(), key)
        await page.locator('#guideDialog .dismiss').click()
      }
      assert.ok(await page.locator('#chart .bar').first().isVisible())
      await page.locator('#chart').scrollIntoViewIfNeeded()
      await shot('mobile-calendar')
      const zoom = await page.context().newCDPSession(page)
      await zoom.send('Emulation.setTouchEmulationEnabled', {
        enabled: true,
        maxTouchPoints: 2,
      })
      const grid = await page.locator('.scroll').boundingBox()
      const yZoom = grid.y + grid.height / 2
      for (const [type, span] of [
        ['touchStart', 25],
        ['touchMove', 65],
        ['touchEnd', 0],
      ]) {
        await zoom.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: span
            ? [
                { x: 236 - span, y: yZoom, id: 0 },
                { x: 236 + span, y: yZoom, id: 1 },
              ]
            : [],
        })
      }
      await zoom.detach()
      assert.equal(await page.locator('#scale').inputValue(), '1')
      await page.locator('#scale').selectOption('12')
      assert.equal(await page.locator('.months').isVisible(), false)
      await page.locator('#scale').selectOption('1')
      assert.ok(
        await page
          .locator('.scroll')
          .evaluate((el) => el.scrollWidth > el.clientWidth),
      )
      await page.locator('#scale').selectOption('list')
      assert.equal(await page.locator('#compactList button').count(), 7)
      await page.locator('#comparar').click()
      await shot('mobile-list')
      await page.locator('#compactList button').first().click()
      await page.locator('#phaseDialog[open] .phaseWhen strong').waitFor()
      const popup = page.locator('#phaseDialog')
      const closePhase = popup.getByRole('button', {
        name: 'Cerrar',
        exact: true,
      })
      const initialClose = await closePhase.boundingBox()
      await popup.evaluate((el) => (el.scrollTop = el.scrollHeight))
      assert.ok(await popup.evaluate((el) => el.scrollTop > 0))
      assert.ok(initialClose.width >= 44 && initialClose.height >= 44)
      assert.ok(
        Math.abs((await closePhase.boundingBox()).y - initialClose.y) < 1,
      )
      await shot('mobile-close')
      await closePhase.click()
      assert.ok(await popup.isHidden())
      await page.locator('.navlinks [href="#album"]').click()
      await page.locator('.navlinks [href="#album"][aria-current]').waitFor()
      const navStudio = page.locator('#navExplorer')
      for (const section of ['album', 'diario']) {
        await page.locator('.navlinks [href="#' + section + '"]').click()
        await page
          .locator('.navlinks [href="#' + section + '"][aria-current]')
          .waitFor()
        const before = await page.evaluate(() => window.scrollY)
        await navStudio.click()
        await studio
          .locator('#explorerModes [data-view="exterior"][aria-pressed=true]')
          .waitFor()
        await studio.locator('[data-guide="edificio"]').click()
        assert.equal(
          await page.locator('#guideSection').inputValue(),
          'edificio',
        )
        await page.keyboard.press('Escape')
        assert.ok(await studio.isVisible())
        await studio.locator('[data-view="aerial"]').click()
        await studio.locator('#explorerModel.aerial').waitFor()
        await page.keyboard.press('Escape')
        await studio.waitFor({ state: 'hidden' })
        assert.equal(
          await page.evaluate(() => document.activeElement.id),
          'navExplorer',
        )
        assert.ok(
          Math.abs((await page.evaluate(() => window.scrollY)) - before) < 2,
        )
        assert.equal(
          await page.locator('.navlinks [aria-current]').getAttribute('href'),
          '#' + section,
        )
      }
      await page.locator('.navlinks [href="#portada"]').click()
      await page.locator('.navlinks [href="#portada"][aria-current]').waitFor()
      assert.ok(
        await page
          .locator('#portada')
          .evaluate((el) => el.getBoundingClientRect().top >= 0),
      )
      await page.locator('.navlinks [href="#calendario"]').click()
      await page
        .locator('.navlinks [href="#calendario"][aria-current]')
        .waitFor()
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.reload()
  await chooseTheme('light')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page
    .locator('#status')
    .filter({ hasText: 'Publicación sincronizada' })
    .waitFor()
  assert.equal(await page.locator('#elapsedPercent').textContent(), '2%')
  assert.equal(
    await page.locator('#lateDelta').textContent(),
    'En 2 años y 4 meses',
  )
  assert.equal(await page.locator('#count').textContent(), '0 de 7')
  await page.locator('#comparar').click()
  assert.ok(Number(await page.locator('#planTime').inputValue()) > 1)
  await page.locator('#realista').click()
  assert.ok(await page.locator('#planCursor').isHidden())
  await seek(6)
  await page.locator('#comparar').click()
  await showCalendar()
  assert.equal(await page.locator('#planTime').inputValue(), '6')
  assert.match(await page.locator('#realModel b').textContent(), /Garajes/)
  assert.match(await page.locator('#optModel b').textContent(), /Estructura/)
  assert.ok(await page.locator('#planCursor').isVisible())
  await page.locator('#nextMonth').click()
  assert.equal(await slider.inputValue(), '7')
  await shot('comparison-desktop')
  await page.locator('#goToday').click()
  assert.ok(await page.locator('#planCursor').isHidden())
  assert.ok(await page.locator('#coverToday').isDisabled())
  await page.locator('#realista').click()
  await page.locator('#expandCalendar').click()
  await page.locator('#calendario.expanded').waitFor()
  assert.ok(
    await page
      .locator('header')
      .first()
      .evaluate((el) => el.inert),
  )
  await page.locator('#chart button.caption').nth(2).click()
  await page
    .locator('#phaseDialog[open] #detailModel [data-layer="2"].illuminated')
    .waitFor()
  await page.locator('#phaseDialog .dismiss').click()
  await page.locator('#expandCalendar').click()
  await page.waitForFunction(
    () =>
      !document.fullscreenElement &&
      !document.body.classList.contains('calendarOpen'),
  )
  await page.evaluate(() =>
    Object.defineProperty(document, 'fullscreenEnabled', {
      configurable: true,
      value: false,
    }),
  )
  await page.locator('#expandCalendar').click()
  await page.keyboard.press('Escape')
  await page.waitForFunction(
    () => !document.body.classList.contains('calendarOpen'),
  )
  await page.evaluate(() => delete document.fullscreenEnabled)
  await page.locator('#goToday').click()
  // Sin repeticiones: un enlace por sección y portada sin textos duplicados.
  assert.deepEqual(
    await page
      .locator('.navlinks a')
      .evaluateAll((links) => links.map((l) => l.getAttribute('href'))),
    ['#portada', '#calendario', '#album', '#diario'],
  )
  assert.equal(
    await page.locator('.cover p, .albumShortcut, #chartAlbum').count(),
    0,
  )
  assert.match(
    await page.locator('#stamp').textContent(),
    /^Última actualización: /,
  )
  assert.equal(
    await page.locator('#status').evaluate((e) => e.className),
    'srOnly',
  )
  await page.locator('#realista').click()
  await page.locator('#chart').scrollIntoViewIfNeeded()
  await shot('realista')
  assert.equal(
    await page
      .locator('#gantt,#vertical,#phaseList,#expected,details.method,#journey')
      .count(),
    0,
  )
  assert.equal(await page.locator('#countBar i').count(), 7)
  assert.equal(await page.locator('.readGuide li').count(), 8)
  assert.equal(await page.locator('.readGuide li').first().isVisible(), false)
  await page.locator('.readGuide summary').click()
  await page.locator('.readGuide li').first().waitFor()
  await page.locator('.readGuide').scrollIntoViewIfNeeded()
  await shot('read-guide')
  await page.locator('#comparar').click()
  assert.equal(await page.locator('.secondBar').count(), 7)
  await page.locator('.secondBar').first().click()
  assert.ok(Number(await page.locator('#planTime').inputValue()) < 3)
  assert.match(
    await page.locator('.phaseWhen').textContent(),
    /Realista.*Optimista.*1 mes antes/,
  )
  await page.locator('#phaseDialog form button').click()
  assert.equal(
    await page
      .locator('.baseBar,#baseline,.brief,#milestones,#obState')
      .count(),
    0,
  )
  assert.equal(writes, 0)
  await shot('compare')
  await page.locator('#optimista').click()
  await page.locator('#chart').scrollIntoViewIfNeeded()
  await shot('gantt')
  await page.locator('#chart button.caption').first().click()
  await page.locator('#phaseDialog[open]').waitFor()
  for (const title of [
    'Qué se suele hacer',
    'Qué puede acelerarla',
    'Qué puede retrasarla',
  ])
    await page.locator('#phaseBody h3', { hasText: title }).waitFor()
  await shot('phase-detail')
  await page.keyboard.press('Escape')
  await page.locator('#phaseDialog').waitFor({ state: 'hidden' })
  await page.locator('#chart button.caption').first().click()
  await page.locator('#phaseDialog[open]').waitFor()
  await page.mouse.click(5, 5)
  await page.locator('#phaseDialog').waitFor({ state: 'hidden' })
  await page.locator('#diario').scrollIntoViewIfNeeded()
  assert.equal(
    await page.locator('#addDaily').textContent(),
    'Enviar para revisión',
  )
  assert.equal(await page.locator('#addDaily').isDisabled(), true)
  assert.ok(await page.locator('#shareSteps').isVisible())
  for (let i = 0; i < 2; i++) {
    await page.locator('#sharePhoto').setInputFiles({
      name: 'obra.png',
      mimeType: 'image/png',
      buffer: await readFile(
        new URL('../assets/icon-192.png', import.meta.url),
      ),
    })
    await page.locator('#dropChosen').waitFor()
    assert.equal(await page.locator('#shareName').textContent(), 'obra.png')
    if (i === 0) {
      await page.locator('#photoUpload').scrollIntoViewIfNeeded()
      await shot('upload-preview')
    }
    await page.locator('#addDaily').click()
    await page
      .getByText(
        'Foto enviada. Se publicará cuando la revise el administrador.',
      )
      .waitFor()
    assert.ok(await page.locator('#dropEmpty').isVisible())
  }
  await shot('upload-sent')
  assert.equal(await page.locator('#dailyImages img').count(), 0)
  assert.match(await page.locator('#photoQuota').textContent(), /0 de 3/)
  assert.equal(await page.locator('#photoModeration').isVisible(), false)
  assert.ok(!(await page.locator('#commentForm').isVisible()))
  await shot('diary')
  offline = true
  await page.reload()
  await page
    .locator('#status')
    .filter({ hasText: 'Última publicación disponible' })
    .waitFor()
  await page.evaluate(() => window.scrollTo(0, 0))
  await shot('cached')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page
    .locator('#status')
    .filter({ hasText: 'Calendario orientativo inicial' })
    .waitFor()
  await page.evaluate(() => window.scrollTo(0, 0))
  await shot('fallback')
  offline = false
  await page.reload()
  async function login(password) {
    await page.locator('#email').fill('test@example.test')
    await page.locator('#password').fill(password)
    await page.locator('#enter').click()
  }
  // Enlace del aviso por correo: pide acceso y después señala la foto.
  hasManifest = true
  const reviewTarget = pendingPhotos[1].id
  await page.goto(url + '?revisar=' + reviewTarget)
  await page.locator('#auth[open]').waitFor()
  assert.match(
    await page.locator('#autherror').textContent(),
    /revisar la foto pendiente/,
  )
  await login('incorrecta')
  await page.getByText('Correo o contraseña incorrectos.').waitFor()
  uid = '00000000-0000-4000-a000-000000000001'
  await login('fixture')
  await page.getByText('Sesión con acceso de solo lectura.').waitFor()
  assert.equal(await page.locator('.handle').count(), 0)
  await revealTools()
  await page.locator('#logout').click()
  await revealTools()
  await page.locator('#login').click()
  uid = owner
  await login('fixture')
  await page.locator('.handle').first().waitFor()
  await page.locator('#pendingPhotos article.reviewFocus').waitFor()
  assert.equal(
    await page
      .locator('#pendingPhotos article.reviewFocus')
      .getAttribute('data-id'),
    reviewTarget,
  )
  assert.ok(!page.url().includes('revisar'))
  await page.reload()
  await page.locator('.handle').first().waitFor()
  const tab = async (id) =>
    page.locator('[data-panel="' + id + 'Panel"]').click()
  await revealTools()
  await page.locator('#manage').click()
  await tab('pictures')
  await page.locator('#pendingPhotos img[src^="data:"]').first().waitFor()
  assert.equal(await page.locator('#pendingPhotos article').count(), 2)
  await page.locator('.reviewPhoto').first().click()
  await page.locator('#pendingDialog[open] img[src]').waitFor()
  await page.locator('#pendingDialog button').click()
  await page.locator('#logDetails summary').click()
  await page.locator('#modLog p').first().waitFor()
  await page.locator('#generatePreviews').click()
  await page.locator('#previewStatus').filter({ hasText: 'al día' }).waitFor()
  await page.setViewportSize({ width: 320, height: 640 })
  await revealTools()
  await page.locator('#manage').click()
  await shot('mobile-admin')
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    'Ancho del panel',
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  await shot('admin-photos')
  await page
    .locator('#pendingPhotos')
    .getByRole('button', { name: 'Aprobar' })
    .first()
    .click()
  await page.locator('#dailyImages img[src^="data:"]').waitFor()
  await page
    .locator('#pendingPhotos')
    .getByRole('button', { name: 'Rechazar' })
    .click()
  await page.getByText('No hay fotos pendientes.').waitFor()
  // El índice de 005 permite consultar el álbum aunque aún no esté aplicada 006.
  const currentPhoto = dailyPhotos[0]
  dailyPhotos = [
    {
      taken: currentPhoto.taken,
      slot: currentPhoto.slot,
      legacy: null,
      photo_version: currentPhoto.photo_version,
    },
  ]
  await page.reload()
  await page.locator('.handle').first().waitFor()
  await page.locator('#dailyImages .removePhoto').waitFor()
  assert.equal(await page.locator('.photoPhase').count(), 0)
  dailyPhotos = [currentPhoto]
  await page.locator('.albumMark').first().click()
  await page.locator('#dailyImages figure button').first().click()
  await page.locator('#viewer[open] #framePhoto[src]').waitFor()
  assert.equal(await page.locator('#tagTools').isVisible(), false)
  await page.locator('#closeView').click()
  await shot('admin')
  await page.locator('#chart').scrollIntoViewIfNeeded()
  const handle = await page.locator('.bar .handle').nth(1).boundingBox()
  const monthWidth = await page
    .locator('#chart .months span')
    .first()
    .evaluate((el) => el.getBoundingClientRect().width)
  await page.mouse.move(handle.x + 6, handle.y + 9)
  await page.mouse.down()
  await page.mouse.move(handle.x + 6 + monthWidth, handle.y + 9, { steps: 5 })
  await page.mouse.up()
  async function publishDraft(count) {
    await page.locator('#draftBar').waitFor()
    assert.equal(writes, count)
    await page.locator('#quickReview').click()
    await page.locator('#reviewDialog[open] table').first().waitFor()
    assert.equal(await page.locator('#reviewImpact .impactTrack').count(), 4)
    if (!count) await shot('review-draft')
    assert.equal(writes, count)
    await page.locator('#publishPlan').click()
    await page.locator('#draftBar').waitFor({ state: 'hidden' })
  }
  await page.locator('#draftBar').waitFor()
  assert.equal(await page.locator('#draftImpact .impactTrack').count(), 4)
  await page.locator('#quickReview').click()
  await page.locator('#continueEditing').click()
  await page.locator('#viewAsVisitor').click()
  assert.equal(await page.locator('#draftBar').isVisible(), false)
  assert.equal(await page.locator('#draftImpact .impactTrack').count(), 0)
  assert.equal(await page.locator('.handle').count(), 0)
  assert.equal(writes, 0)
  await page.locator('#returnEdit').click()
  await page.reload()
  await page.locator('#draftBar').waitFor()
  await publishDraft(0)
  await page.locator('#chart').scrollIntoViewIfNeeded()
  await page.waitForFunction(
    () =>
      document.querySelector('#status').textContent ===
      'Publicación sincronizada',
  )
  assert.equal(writes, 1)
  assert.ok(published.plans.pesimista[0].d > 4)
  const touch = await page.context().newCDPSession(page)
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  const bounds = await page.locator('.bar').first().boundingBox()
  const x = bounds.x + bounds.width / 2,
    y = bounds.y + bounds.height / 2
  for (const [type, points] of [
    ['touchStart', [{ x, y }]],
    ['touchMove', [{ x: x + monthWidth, y }]],
    ['touchEnd', []],
  ]) {
    await touch.send('Input.dispatchTouchEvent', { type, touchPoints: points })
  }
  await publishDraft(1)
  await page.waitForFunction(
    () =>
      document.querySelector('#status').textContent ===
      'Publicación sincronizada',
  )
  assert.equal(writes, 2)
  assert.ok(published.plans.pesimista[0].s > 0)
  await page.locator('#editor summary').focus()
  await page.keyboard.press('Enter')
  const end = page.locator('#manual input').nth(1)
  await end.focus()
  await end.fill(monthISO(offsetOf(await end.inputValue()) + 1))
  await page.keyboard.press('Tab')
  await publishDraft(2)
  await page.waitForFunction(
    () =>
      document.querySelector('#status').textContent ===
      'Publicación sincronizada',
  )
  assert.equal(writes, 3)
  await page.locator('#commentText').fill('Comentario de prueba')
  await page.locator('#postComment').click()
  await page.locator('.siteComment').waitFor()
  page.once('dialog', (d) => d.accept())
  await page.locator('.siteComment button').click()
  await page.locator('.siteComment').waitFor({ state: 'detached' })
  await tab('diary')
  await page.locator('#newEntry').click()
  await page.locator('#observed').fill('2024-06-11')
  await page.locator('#entryTitle').fill('Observación de prueba')
  await page
    .locator('#entryText')
    .fill('Entrada de ensayo en un servicio simulado.')
  await page.locator('#photoFile').setInputFiles({
    name: 'wrong.png',
    mimeType: 'image/png',
    buffer: Buffer.from('invalid'),
  })
  await page.locator('#previewEntry').click()
  await page.locator('#entryError').filter({ hasText: 'formato' }).waitFor()
  await page.locator('#photoFile').setInputFiles({
    name: 'example.png',
    mimeType: 'image/png',
    buffer: await readFile(new URL('../assets/icon-192.png', import.meta.url)),
  })
  await page.locator('#previewEntry').click()
  await page.locator('#publishEntry').waitFor()
  assert.equal(diaryWrites, 0)
  await page.locator('#publishEntry').click()
  await page
    .locator('#entryError')
    .filter({ hasText: 'No se ha confirmado' })
    .waitFor()
  assert.equal(diaryWrites, 0)
  assert.ok(!dailyPhotos.some((p) => p.taken === '2024-06-11'))
  await page.locator('#publishEntry').click()
  await page
    .locator('.entry h3')
    .filter({ hasText: 'Observación de prueba' })
    .waitFor()
  assert.equal(diaryWrites, 1)
  assert.equal(photoPath, '2024-06-11/1.jpg')
  await page.reload()
  await page.locator('.entry h3').waitFor()
  await tab('diary')
  await page
    .locator('#manageEntries button')
    .filter({ hasText: 'Editar' })
    .click()
  await page.locator('#entryTitle').fill('Observación revisada')
  await page.locator('#previewEntry').click()
  await page.locator('#publishEntry').click()
  await page.locator('.entry h3').filter({ hasText: 'revisada' }).waitFor()
  await page.locator('#filter').selectOption('delivery')
  assert.equal(await page.locator('.entry').count(), 0)
  await page.locator('#filter').selectOption('')
  await page.locator('.thumbnail').first().click()
  await page
    .locator('#viewer[open] #frameDate[datetime="2024-06-11"]')
    .waitFor()
  await page.locator('#closeView').click()
  await page.locator('#diario').scrollIntoViewIfNeeded()
  await shot('diary-published-fixture')
  page.once('dialog', (dialog) => dialog.accept())
  await page
    .locator('#manageEntries button')
    .filter({ hasText: 'Retirar' })
    .click()
  await page.locator('.entry').waitFor({ state: 'detached' })
  assert.equal(diaryWrites, 3)
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Madrid',
  }).format(fixed)
  // Mantener dos fotos para hoy y aislar la prueba del cupo diario.
  const dated = dailyPhotos.find((row) => row.taken === '2024-06-11')
  assert.ok(dated)
  dailyPhotos.push({
    ...dated,
    taken: today,
    slot: 2,
    photo_version: crypto.randomUUID(),
  })
  const fixture = await readFile(new URL('fixtures/album.jpg', import.meta.url))
  await page.locator('#sharePhoto').setInputFiles({
    name: 'tercera.jpg',
    mimeType: 'image/jpeg',
    buffer: fixture,
  })
  await page.locator('#shareBatch li').waitFor()
  await page.locator('#shareBatch input[type=date]').fill(today)
  assert.equal(await page.locator('#addDaily').textContent(), 'Publicar foto')
  await page.locator('#addDaily').click()
  await page.getByText('Foto publicada en el álbum').waitFor()
  assert.equal(await page.locator('#dailyImages figure').count(), 3)
  assert.equal(await page.locator('#shareSteps').isVisible(), false)
  assert.equal(await page.locator('#shareBatch').isVisible(), false)
  assert.equal(await page.locator('#addDaily').isDisabled(), true)
  // Hoy está completo, pero el administrador puede publicar en otros días.
  assert.equal(await page.locator('#sharePhoto').isDisabled(), false)
  await page.locator('#sharePhoto').setInputFiles([
    { name: 'antigua.jpg', mimeType: 'image/jpeg', buffer: fixture },
    { name: 'otra.jpg', mimeType: 'image/jpeg', buffer: fixture },
  ])
  await page.waitForFunction(
    () => document.querySelectorAll('#shareBatch li').length === 2,
  )
  const dates = page.locator('#shareBatch input[type=date]')
  await dates.nth(0).fill(today)
  await page
    .locator('#shareBatch .batchHint')
    .first()
    .filter({ hasText: 'ya tiene 3 fotos' })
    .waitFor()
  await dates.nth(0).fill('2021-07-15')
  await dates.nth(1).fill('2025-03-04')
  assert.equal(
    await page.locator('#addDaily').textContent(),
    'Publicar 2 fotos',
  )
  await page.locator('#photoUpload').scrollIntoViewIfNeeded()
  await shot('admin-batch')
  await page.locator('#addDaily').click()
  await page.getByText('Publicadas 2 fotos.').waitFor()
  assert.ok(dailyPhotos.some((r) => r.taken === '2021-07-15'))
  assert.ok(dailyPhotos.some((r) => r.taken === '2025-03-04'))
  assert.equal(await page.locator('#albumDate').inputValue(), '2025-03-04')
  assert.equal(await page.locator('.years span[data-year="2021"]').count(), 0)
  await page.locator('#priorPhotos').click()
  await page.locator('#monthOptions button').filter({ hasText: '2025' }).click()
  assert.equal(await page.locator('#albumDate').inputValue(), '2025-03')
  await page.locator('#dailyImages .photoOpen').first().click()
  await page.locator('#zoneEdit summary').click()
  await page.locator('#zoneTag').selectOption('patio')
  await page.locator('#zoneNote').fill('Grúa en el centro')
  await shot('map-admin')
  await page.locator('#saveZone').click()
  await page
    .locator('#viewerStatus')
    .filter({ hasText: 'Mapa actualizado' })
    .waitFor()
  assert.equal(
    dailyPhotos.find((r) => r.taken === '2025-03-04').zone_id,
    'patio',
  )
  await page.locator('#tagPhoto').selectOption('front')
  await page
    .locator('#viewerStatus')
    .filter({ hasText: 'Perspectiva guardada' })
    .waitFor()
  assert.equal(
    dailyPhotos.find((row) => row.taken === '2025-03-04').perspective,
    'front',
  )
  await page.locator('#angle').selectOption('front')
  assert.equal(await page.locator('#position').textContent(), '1 / 1')
  await shot('tag-desktop')
  await page.locator('#closeView').click()
  await page.locator('#openMap').click()
  await pin('patio').click()
  await mapped
    .locator('.zoneComment')
    .filter({ hasText: 'Grúa en el centro' })
    .waitFor()
  await studio.locator('.dismiss').click()
  await page.locator('.photoPhase').first().selectOption('structure')
  await page.getByText('Fase de la foto guardada.').waitFor()
  await page.locator('#viewPhase').click()
  await page.locator('#albumDate').selectOption('2')
  await page.locator('.photoPhase').first().waitFor()
  assert.equal(
    await page.locator('.photoPhase').first().inputValue(),
    'structure',
  )
  await page.locator('.photoPhase').first().selectOption('')
  await page.getByText('Clasificación automática restaurada.').waitFor()
  await page.locator('#viewDay').click()
  await page.locator('#albumDate').selectOption('2025-03-04')
  await page.locator('#dailyImages .photoOpen').first().click()
  await page.locator('#moveDate').fill('2025-03-05')
  page.once('dialog', (d) => d.accept())
  await page.locator('#moveButton').click()
  await page.locator('#viewer').waitFor({ state: 'hidden' })
  assert.equal(await page.locator('#albumDate').inputValue(), '2025-03-05')
  dailyPhotos = dailyPhotos.filter(
    (r) =>
      r.taken !== '2024-06-11' &&
      r.taken !== '2021-07-15' &&
      r.taken !== '2025-03-05',
  )
  await page.reload()
  page.once('dialog', (dialog) => dialog.accept())
  await page.locator('#dailyImages .removePhoto').last().click()
  await page.getByText('Foto eliminada.').waitFor()
  await page.waitForFunction(
    () => document.querySelectorAll('#dailyImages figure').length === 2,
  )
  await page.locator('#sharePhoto').setInputFiles({
    name: 'reemplazo.jpg',
    mimeType: 'image/jpeg',
    buffer: fixture,
  })
  await page.locator('#shareBatch input[type=date]').fill(today)
  await page.locator('#addDaily').click()
  await page.getByText('Foto publicada en el álbum').waitFor()
  await page.waitForFunction(
    () => document.querySelectorAll('#dailyImages figure').length === 3,
  )
  const prior = new Date(fixed.getTime() - 86400000).toISOString().slice(0, 10)
  dailyPhotos.push({ taken: prior, slot: 1, legacy: null })
  await page.reload()
  await page.locator('#albumDate').selectOption(prior)
  assert.equal(await page.locator('#albumDate').inputValue(), prior)
  await page.locator('#newerDay').click()
  assert.equal(await page.locator('#dailyImages figure').count(), 3)
  await page.locator('#album').scrollIntoViewIfNeeded()
  await shot('album-days')
  // Vista por mes: agrupada por días, con carga diferida.
  await page.locator('#viewMonth').click()
  assert.equal(
    await page.locator('#viewMonth').getAttribute('aria-pressed'),
    'true',
  )
  assert.ok((await page.locator('#dailyImages .photoGroup').count()) >= 1)
  await page
    .locator('#dailyImages .photoGrid img[src^="data:"]')
    .first()
    .waitFor()
  await shot('album-month')
  // Vista por fase: fotos repartidas por varios meses del calendario.
  dailyPhotos.push(
    ...['2027-03-10', '2027-05-12', '2027-09-20', '2028-02-14'].map(
      (taken) => ({ taken, slot: 1, legacy: null }),
    ),
  )
  await page.reload()
  await page.locator('#viewPhase').click()
  assert.equal(await page.locator('#albumDate option').count(), 7)
  const labels = await page.locator('#albumDate option').allTextContents()
  const withPhotos = labels.findIndex((t) => !/\(0\)$/.test(t))
  assert.ok(withPhotos >= 0, 'Ninguna fase tiene fotos')
  await page.locator('#albumDate').selectOption(String(withPhotos))
  assert.ok((await page.locator('#dailyImages .photoGroup').count()) >= 1)
  assert.match(
    await page.locator('#albumNote').textContent(),
    /calendario realista/,
  )
  await page.locator('#album').scrollIntoViewIfNeeded()
  await shot('album-phase')
  await page.locator('#viewDay').click()
  assert.equal(await page.locator('#albumNote').textContent(), '')
  // La ficha de una fase con fotos enlaza con el álbum filtrado.
  await page.locator('#chart button.caption').nth(withPhotos).click()
  await page.locator('#phaseDialog .phasePhotos').click()
  assert.equal(
    await page.locator('#viewPhase').getAttribute('aria-pressed'),
    'true',
  )
  assert.equal(
    await page.locator('#albumDate').inputValue(),
    String(withPhotos),
  )
  await page.locator('#viewDay').click()
  await tab('history')
  const countBefore = indexReads
  page.once('dialog', (d) => d.accept())
  const download = page.waitForEvent('download')
  await page.locator('#backup').click()
  const file = await download
  assert.ok(file.suggestedFilename().endsWith('.tar'))
  assert.equal(
    (await readFile(await file.path())).subarray(0, 11).toString(),
    'portal.json',
  )
  assert.equal(indexReads, countBefore)
  await page.locator('#history').click()
  await page.locator('#list button').first().click()
  await page.locator('#apply').click()
  await publishDraft(3)
  await page.waitForFunction(
    () =>
      document.querySelector('#status').textContent ===
      'Publicación sincronizada',
  )
  assert.equal(writes, 4)
  await page
    .locator('#admin details')
    .filter({ hasText: 'Conexión y seguridad' })
    .locator('summary')
    .click()
  await page.locator('#enroll').click()
  await page.locator('#mfaQR').waitFor()
  await page.locator('#mfaCode').fill('123456')
  await page.locator('#verifyCode').click()
  await page
    .locator('#mfaError')
    .filter({ hasText: 'No se pudo verificar' })
    .waitFor()
  await page.locator('#mfaCode').fill('654321')
  await Promise.all([
    page.waitForEvent('load'),
    page.locator('#verifyCode').click(),
  ])
  await revealTools()
  await page.locator('#manage').waitFor()
  await revealTools()
  await page.locator('#logout').click()
  await revealTools()
  await page.locator('#login').click()
  await login('fixture')
  await page.locator('#mfaDialog[open]').waitFor()
  assert.equal(await page.locator('#manage').isVisible(), false)
  await page.locator('#mfaCode').fill('654321')
  await Promise.all([
    page.waitForEvent('load'),
    page.locator('#verifyCode').click(),
  ])
  await revealTools()
  await page.locator('#manage').waitFor()
  await revealTools()
  await page.locator('#logout').click()
  await revealTools()
  await page.locator('#login').waitFor()
  assert.equal(await page.locator('.handle').count(), 0)
  // Use a second isolated browser context and its own cache, as a new visitor.
  const publicContext = await browser.newContext({ serviceWorkers: 'allow' })
  await publicContext.route('https://*.supabase.co/**', (r) => {
    const path = new URL(r.request().url()).pathname
    return r.fulfill({
      json:
        path === '/rest/v1/schedule'
          ? { state: published, revision: rev, updated_at: stamp }
          : [],
    })
  })
  const other = await publicContext.newPage()
  await other.goto(url)
  await other
    .locator('#status')
    .filter({ hasText: 'Publicación sincronizada' })
    .waitFor()
  assert.equal(await other.locator('.handle').count(), 0)
  await other.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await other.reload()
  await other.waitForFunction(() => !!navigator.serviceWorker.controller)
  // Recarga sin conexión. El navegador solo mantiene la copia cifrada.
  await other.click('#homeEdit')
  await other.selectOption('#homePortal', '2')
  await other.selectOption('#homeLevel', '5')
  await other.selectOption('#homeDoor', 'B')
  await other.check('#homeSave')
  await other.fill('#homePassword', homePhrase)
  await other.fill('#homeConfirm', homePhrase)
  await other.click('#homeApply')
  await other.locator('#homeBody').waitFor()
  await publicContext.unrouteAll()
  await publicContext.setOffline(true)
  await other.reload()
  await other
    .locator('#status')
    .filter({ hasText: 'Última publicación disponible' })
    .waitFor()
  assert.equal(await other.textContent('#homeTitle'), 'Mi vivienda')
  assert.equal(await other.textContent('#homeEdit'), 'Desbloquear')
  assert.equal(await other.inputValue('#homePassword'), '')
  assert.equal(await other.inputValue('#homeDoor'), '')
  await other.click('#homeEdit')
  await other.fill('#homePassword', homePhrase)
  await other.click('#homeApply')
  await other.locator('#homeBody').waitFor()
  assert.equal(await other.textContent('#homeTitle'), 'Portal 2 · Ático B')
  await other.click('#homeLock')
  await other.locator('#comparar').click()
  assert.equal(await other.locator('.secondBar').count(), 7)
  const cached = await other.evaluate(async () => {
    const c = await caches.open(
      (await caches.keys()).find((k) => k.includes('adrio-shell')),
    )
    return (await c.keys()).map((r) => new URL(r.url).pathname)
  })
  assert.ok(
    cached.every(
      (path) =>
        !path.includes('config.js') &&
        !path.includes(homePhrase) &&
        !path.includes('adrio:home') &&
        !path.includes('/auth/') &&
        !path.includes('/rest/'),
    ),
  )
  // El modo ligero permanece disponible sin WebGL y sin red.
  await other.evaluate(() => {
    document.getElementById('orbitModel').getContext = () => null
  })
  await other.click('#openExplorer')
  await other.click('[data-view=exterior]')
  if (
    (await other.textContent('#liteModel')) === 'Activar 3D' &&
    !(await other.textContent('#orbitStatus'))
  )
    await other.click('#liteModel')
  await other.locator('#orbitStatus').filter({ hasText: 'WebGL 2' }).waitFor()
  await other.locator('#explorerModel .garageDoor').first().waitFor()
  assert.ok(await other.locator('#orbitModel').isHidden())
  await other.click('#showSpots')
  await other
    .locator('#spotMessage')
    .filter({ hasText: 'Álbum no disponible' })
    .waitFor()
  assert.ok(await other.isHidden('#photoPins'))
  assert.ok(cached.some((path) => path.endsWith('/src/orbit-photos.js')))
  const embed = await browser.newPage()
  await embed.route('https://*.supabase.co/**', (route) => route.abort())
  await embed.setContent('<iframe src="' + url + '"></iframe>')
  const framed = embed.frameLocator('iframe')
  await framed.locator('html[hidden]').waitFor({ state: 'attached' })
  assert.equal(await framed.locator('main').isVisible(), false)
  assert.equal(await framed.locator('#status').textContent(), '')
  await embed.close()
  await publicContext.close()
  assert.deepEqual(errors, [])
  console.log(
    'Public/offline, responsive layout, sharing, auth lifecycle, drag and history restore passed (mocked service).',
  )
} finally {
  await browser?.close()
  server.close()
}
