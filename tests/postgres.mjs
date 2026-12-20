// Optional local integration suite. Set PGLITE_MODULE to an installed module URL.
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { defaults, decode } from '../src/schedule.js'
const { PGlite } = await import(
  process.env.PGLITE_MODULE || '@electric-sql/pglite'
)
const db = new PGlite()
await db.exec(`create role anon;create role authenticated;create schema auth;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to authenticated;`)
const owner = 'c7bad662-fa5d-445d-a219-ed1976c58e84'
const setup = await readFile(
  new URL('./fixtures/original-setup.sql', import.meta.url),
  'utf8',
)
await db.exec(setup.replaceAll('OWNER_UUID', owner))
const state = defaults()
const current = async () =>
  (await db.query('select * from public.schedule')).rows[0]
const history = async () =>
  (await db.query('select * from public.schedule_history order by revision'))
    .rows
const seed = await current()
assert.deepEqual(decode(seed.state), state)
const legacySave = (revision, value) =>
  db.query('select public.save_schedule($1,$2)', [
    revision,
    JSON.stringify(value),
  ])
await db.exec(
  "set role authenticated; set request.jwt.claim.sub='00000000-0000-4000-a000-000000000001'",
)
await assert.rejects(legacySave(0, seed.state), /No autorizado/)
await db.exec(`set request.jwt.claim.sub='${owner}'`)
const legacy = structuredClone(seed.state)
legacy.data[0].done = true
await legacySave(0, legacy)
await db.exec('reset role; reset request.jwt.claim.sub')
const before = await current()
const archive = await history()
assert.equal(archive.length, 1)
assert.deepEqual(archive[0].state, seed.state)
await db.exec(
  await readFile(
    new URL('../migrations/001_production.sql', import.meta.url),
    'utf8',
  ),
)
assert.deepEqual(await current(), before)
assert.deepEqual(await history(), archive)
const save = (n, s, restore = false) =>
  db.query('select public.adrio_publish($1,$2,$3)', [
    n,
    JSON.stringify(s),
    restore,
  ])
for (const role of ['anon', 'authenticated']) {
  await db.exec('set role ' + role)
  if (role === 'authenticated')
    await db.exec(
      "set request.jwt.claim.sub='00000000-0000-4000-a000-000000000001'",
    )
  assert.equal(
    (await db.query('select revision from public.schedule')).rows.length,
    1,
  )
  await assert.rejects(save(1, state), { code: '42501' })
  await assert.rejects(db.exec('select * from public.adrio_history()'))
  await assert.rejects(db.exec('select * from public.schedule_history'))
  await assert.rejects(db.exec('update public.schedule set revision=15'))
  await assert.rejects(db.exec("select public.save_schedule(1,'{}')"), {
    code: '42501',
  })
  await db.exec('reset role')
}
await db.exec(
  "set role authenticated;set request.jwt.claim.sub='c7bad662-fa5d-445d-a219-ed1976c58e84'",
)
await assert.rejects(save(1, { ...state, version: 0 }), { code: '22023' })
await assert.rejects(save(1, { ...state, completed: [true] }), {
  code: '22023',
})
await assert.rejects(save(1, state), /Hito completado bloqueado/)
const locked = decode(legacy)
await save(1, locked)
await assert.rejects(save(1, locked), { code: '40001' })
await assert.rejects(save(2, state), /Hito completado bloqueado/)
const existing = (await db.query('select * from public.adrio_history()')).rows
assert.deepEqual(
  existing.map((r) => Number(r.revision)),
  [1, 0],
)
assert.deepEqual(existing[0], {
  revision: before.revision,
  state: before.state,
  updated_at: before.updated_at,
})
assert.deepEqual(existing[1], archive[0])
await save(2, decode(existing[1].state), true)
assert.deepEqual(
  (await db.query('select revision from public.adrio_history()')).rows.map(
    (r) => Number(r.revision),
  ),
  [2, 1, 0],
)
assert.deepEqual(
  decode((await db.query('select state from public.schedule')).rows[0].state),
  state,
)
// The storage service manages these tables on Supabase. This fixture tests the
// PostgreSQL policies; the hosted upload gateway is outside this local suite.
await db.exec(`reset role; create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text references storage.buckets(id),name text,primary key(bucket_id,name));
alter table storage.objects enable row level security;
create policy preexisting_storage_grant on storage.objects for all to public using(true) with check(true);
grant usage on schema storage to anon,authenticated;
grant select,insert,update,delete on storage.objects to anon,authenticated;`)
await db.exec(
  await readFile(
    new URL('../migrations/002_resident_portal.sql', import.meta.url),
    'utf8',
  ),
)
const photo = '12345678-1234-4123-8123-123456789abc.webp'
const object = () =>
  db.query("insert into storage.objects values('adrio-diary',$1)", [photo])
const entry = () =>
  db.query(
    "insert into public.adrio_diary(observed,phase,title,body,photo) values(current_date,'foundation','Prueba','Contenido de prueba',$1)",
    [photo],
  )
for (const role of ['anon', 'authenticated']) {
  await db.exec(
    'set role ' +
      role +
      ";set request.jwt.claim.sub='00000000-0000-4000-a000-000000000001'",
  )
  await assert.rejects(object(), { code: '42501' })
  await assert.rejects(entry(), { code: '42501' })
  const rows = (await db.query('select * from public.adrio_forecasts()')).rows
  assert.deepEqual(Object.keys(rows[0]).sort(), [
    'optimista',
    'pesimista',
    'published_at',
    'reason',
    'revision',
  ])
  assert.deepEqual([rows[0].optimista, rows[0].pesimista], [21, 28])
  await db.exec('reset role')
}
await db.exec(`set role authenticated;set request.jwt.claim.sub='${owner}'`)
await object()
await assert.rejects(
  db.exec("insert into storage.objects values('adrio-diary','image.svg')"),
  { code: '42501' },
)
await db.exec('reset role; set role anon')
assert.equal((await db.query('select * from storage.objects')).rows.length, 0)
await db.exec('reset role;set role authenticated')
await entry()
await db.exec('reset role;set role anon')
assert.equal((await db.query('select * from storage.objects')).rows.length, 1)
assert.equal(
  (await db.query('select * from public.adrio_diary')).rows.length,
  1,
)
await db.exec('reset role;set role authenticated')
await db.exec('delete from public.adrio_diary')
await db.exec('reset role;set role anon')
assert.equal((await db.query('select * from storage.objects')).rows.length, 0)
await db.exec('reset role')
await db.exec(
  await readFile(
    new URL('../migrations/003_daily_photos.sql', import.meta.url),
    'utf8',
  ),
)
assert.equal(
  (
    await db.query(
      "select relrowsecurity from pg_class where oid='adrio_private.daily_photos'::regclass",
    )
  ).rows[0].relrowsecurity,
  true,
)
const jpeg = await readFile(new URL('fixtures/album.jpg', import.meta.url))
const add = (id, bytes = jpeg) =>
  db.query('select public.adrio_add_photo($1,$2) as path', [
    id,
    bytes.toString('base64'),
  ])
await db.exec('set role anon')
await assert.rejects(add(crypto.randomUUID(), Buffer.from('invalid')), /válida/)
const id = crypto.randomUUID()
const path = (await add(id)).rows[0].path
assert.equal((await add(id)).rows[0].path, path)
await add(crypto.randomUUID())
await db.exec('reset role;set role authenticated')
await add(crypto.randomUUID())
await assert.rejects(add(crypto.randomUUID()), /tres fotos/)
assert.equal(
  (await db.query('select * from public.adrio_photo_index()')).rows.length,
  3,
)
assert.deepEqual(
  Buffer.from(
    (
      await db.query('select public.adrio_photo($1,1::smallint) as b', [
        path.slice(0, 10),
      ])
    ).rows[0].b,
    'base64',
  ),
  jpeg,
)
await assert.rejects(object(), { code: '42501' })
const comment = () =>
  db.exec("insert into public.adrio_comments(body) values ('Avance')")
await db.exec(
  "set request.jwt.claim.sub='00000000-0000-4000-a000-000000000001'",
)
await assert.rejects(comment(), { code: '42501' })
await db.exec(`set request.jwt.claim.sub='${owner}'`)
await comment()
await db.exec(
  "set request.jwt.claim.sub='00000000-0000-4000-a000-000000000001';delete from public.adrio_comments",
)
assert.equal(
  (await db.query('select * from public.adrio_comments')).rows.length,
  1,
)
await db.exec(
  `set request.jwt.claim.sub='${owner}';delete from public.adrio_comments`,
)
assert.equal(
  (await db.query('select * from public.adrio_comments')).rows.length,
  0,
)
await db.exec('reset role')
await db.exec(
  await readFile(
    new URL('../migrations/004_photo_moderation.sql', import.meta.url),
    'utf8',
  ),
)
assert.equal(
  (await db.query('select * from public.adrio_photo_index()')).rows.length,
  3,
)
await db.exec('truncate adrio_private.daily_photos')
const rpc = (name, id) => db.query('select public.adrio_' + name + '($1)', [id])
const date = path.slice(0, 10)
const pending = async () =>
  (await db.query('select * from public.adrio_pending_photos()')).rows
const index = async () =>
  (await db.query('select * from public.adrio_photo_index()')).rows
const remove = (slot) =>
  db.query('select public.adrio_remove_photo($1,$2::smallint)', [date, slot])
const anon = () =>
  db.exec('reset role; set role anon; reset request.jwt.claim.sub')
const admin = () =>
  db.exec(
    `reset role; set role authenticated; set request.jwt.claim.sub='${owner}'`,
  )
const newUpload = () => add(crypto.randomUUID())
const visitorId = crypto.randomUUID()
await anon()
assert.equal((await add(visitorId)).rows[0].path, 'pendiente')
assert.equal((await add(visitorId)).rows[0].path, 'pendiente')
assert.equal((await index()).length, 0)
assert.equal(
  (await db.query('select public.adrio_photo($1,1::smallint) as b', [date]))
    .rows[0].b,
  null,
)
for (const role of ['anon', 'authenticated']) {
  await db.exec('reset role; set role ' + role)
  await assert.rejects(db.query('select * from adrio_private.photo_queue'), {
    code: '42501',
  })
  await assert.rejects(pending(), { code: '42501' })
  for (const name of ['pending_photo', 'approve_photo', 'reject_photo'])
    await assert.rejects(rpc(name, visitorId), { code: '42501' })
  await assert.rejects(remove(1), { code: '42501' })
}
await admin()
const queue = await pending()
assert.equal(queue.length, 1)
const first = queue[0].id
assert.deepEqual(
  Buffer.from(
    (await rpc('pending_photo', first)).rows[0].adrio_pending_photo,
    'base64',
  ),
  jpeg,
)
await rpc('approve_photo', first)
assert.equal((await index())[0].slot, 1)
await anon()
assert.equal((await add(visitorId)).rows[0].path, date + '/1.jpg')
await newUpload()
await newUpload()
await admin()
const [second, third] = await pending()
assert.equal((await newUpload()).rows[0].path, date + '/2.jpg')
assert.equal((await newUpload()).rows[0].path, date + '/3.jpg')
await assert.rejects(rpc('approve_photo', second.id), /tres fotos/)
await anon()
await assert.rejects(newUpload(), /tres fotos/)
await admin()
await remove(2)
await rpc('approve_photo', second.id)
assert.deepEqual(
  (await index()).map((r) => r.slot),
  [1, 2, 3],
)
await rpc('reject_photo', third.id)
assert.equal((await pending()).length, 0)
await remove(1)
await assert.rejects(remove(1), /no existe/)
await db.exec('reset role')
await entry()
await db.query(
  'insert into adrio_private.daily_photos(taken,slot,request_id,legacy) values($1,1,gen_random_uuid(),$2)',
  [date, photo],
)
await admin()
await remove(1)
assert.equal(
  (await db.query('select photo from public.adrio_diary')).rows[0].photo,
  photo,
)
assert.equal((await db.query('select * from storage.objects')).rows.length, 1)
assert.equal((await newUpload()).rows[0].path, date + '/1.jpg')
await db.query(
  "insert into public.adrio_diary(observed,phase,title,body,photo) values($1,'foundation','Foto','Detalle',$2)",
  [date, date + '/1.jpg'],
)
await remove(1)
assert.equal(
  (await db.query("select photo from public.adrio_diary where title='Foto'"))
    .rows[0].photo,
  null,
)
await anon()
for (let i = 0; i < 3; i++)
  assert.equal((await newUpload()).rows[0].path, 'pendiente')
await assert.rejects(newUpload(), /pendientes está llena/)
await db.exec('reset role')
await db.query('update adrio_private.photo_queue set submitted_on=$1::date-1', [
  date,
])
await anon()
await assert.rejects(newUpload(), /pendientes está llena/)
await admin()
assert.equal((await pending()).length, 3)
assert.equal((await newUpload()).rows[0].path, date + '/1.jpg')
const olderDay = (await pending()).find(
  (row) => String(row.submitted_on) !== date,
)
await rpc('approve_photo', olderDay.id)
assert.equal(
  (await index()).find(
    (row) => String(row.taken) === String(olderDay.submitted_on),
  ).slot,
  1,
)
// 005: pg_net y Vault no existen en pglite; se sustituyen por tablas que
// registran lo que se habría enviado.
await db.exec(`reset role;
create schema net;
create table net.sent(url text, headers jsonb, body jsonb);
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}',
  headers jsonb default '{}', timeout_milliseconds int default 1000) returns bigint
language sql as $$ insert into net.sent values (url, headers, body); select 1::bigint $$;
create schema vault;
create table vault.decrypted_secrets(name text, decrypted_secret text);`)
await db.exec(
  await readFile(
    new URL('../migrations/005_notify_and_dated_photos.sql', import.meta.url),
    'utf8',
  ),
)
const sent = async () => (await db.query('select * from net.sent')).rows
// Sin secretos no se envía nada, pero la foto entra en la cola.
await admin()
await remove(2)
await remove(3)
await rpc('reject_photo', (await pending())[0].id)
await anon()
assert.equal((await newUpload()).rows[0].path, 'pendiente')
await db.exec('reset role')
assert.equal((await sent()).length, 0)
await db.exec(`insert into vault.decrypted_secrets values
  ('adrio_resend_key','re_test'),('adrio_notify_to','admin@example.com')`)
await admin()
await rpc('reject_photo', (await pending())[0].id)
await anon()
assert.equal((await newUpload()).rows[0].path, 'pendiente')
await db.exec('reset role')
const [mail] = await sent()
const newest = (
  await db.query(
    'select id from adrio_private.photo_queue order by created_at desc, id limit 1',
  )
).rows[0].id
assert.equal(mail.url, 'https://api.resend.com/emails')
assert.equal(mail.headers.Authorization, 'Bearer re_test')
assert.deepEqual(mail.body.to, ['admin@example.com'])
assert.equal(mail.body.from, 'Adrio III <onboarding@resend.dev>')
assert.ok(
  mail.body.html.includes(
    'https://jlrvidal.github.io/adrioiii/?revisar=' + newest,
  ),
)
assert.equal(mail.body.attachments[0].content, jpeg.toString('base64'))
// Si el envío falla, la foto sigue entrando en la cola.
await db.exec(`create or replace function net.http_post(url text, body jsonb default '{}',
  params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 1000)
returns bigint language plpgsql as $$ begin raise exception 'sin red'; end $$`)
await admin()
await rpc('reject_photo', (await pending())[0].id)
await anon()
assert.equal((await newUpload()).rows[0].path, 'pendiente')
// Fotos del administrador con fecha.
const addOn = (id, day, bytes = jpeg) =>
  db.query('select public.adrio_add_photo_on($1,$2,$3::date) as path', [
    id,
    bytes.toString('base64'),
    day,
  ])
for (const role of ['anon', 'authenticated']) {
  await db.exec('reset role; set role ' + role)
  if (role === 'authenticated')
    await db.exec(
      "set request.jwt.claim.sub='00000000-0000-4000-a000-000000000001'",
    )
  await assert.rejects(addOn(crypto.randomUUID(), '2025-03-04'), {
    code: '42501',
  })
}
await admin()
await assert.rejects(addOn(crypto.randomUUID(), '2019-12-31'), /entre/)
await assert.rejects(addOn(crypto.randomUUID(), '2999-01-01'), /entre/)
await assert.rejects(
  addOn(crypto.randomUUID(), '2025-03-04', Buffer.from('invalid')),
  /válida/,
)
const dated = crypto.randomUUID()
assert.equal(
  (await addOn(dated, '2025-03-04')).rows[0].path,
  '2025-03-04/1.jpg',
)
assert.equal(
  (await addOn(dated, '2025-03-04')).rows[0].path,
  '2025-03-04/1.jpg',
)
assert.equal(
  (await addOn(crypto.randomUUID(), '2025-03-04')).rows[0].path,
  '2025-03-04/2.jpg',
)
assert.equal(
  (await addOn(crypto.randomUUID(), '2025-03-04')).rows[0].path,
  '2025-03-04/3.jpg',
)
await assert.rejects(addOn(crypto.randomUUID(), '2025-03-04'), /tres fotos/)
assert.equal(
  (await addOn(crypto.randomUUID(), '2021-07-15')).rows[0].path,
  '2021-07-15/1.jpg',
)
assert.equal(
  (
    await db.query(
      "select count(*)::int as n from public.adrio_photo_index() where taken='2025-03-04'",
    )
  ).rows[0].n,
  3,
)
await db.exec('reset role')
const priorCount = (await index()).length
await db.exec(
  await readFile(
    new URL('../migrations/006_photo_dates_and_phases.sql', import.meta.url),
    'utf8',
  ),
)
const oldPhotos = await index()
assert.equal(oldPhotos.length, priorCount)
assert.ok(oldPhotos.every((row) => row.published_at === null))
const setPhase = (version, phase) =>
  db.query(
    "select public.adrio_set_photo_phase('2021-07-15',1::smallint,$1,$2)",
    [version, phase],
  )
const originalVersion = (
  await db.query(
    "select photo_version from public.adrio_photo_index() where taken='2021-07-15'",
  )
).rows[0].photo_version
await anon()
await assert.rejects(setPhase(originalVersion, 'foundation'), { code: '42501' })
await db.exec(
  "reset role; set role authenticated; set request.jwt.claim.sub='00000000-0000-4000-a000-000000000001'",
)
await assert.rejects(setPhase(originalVersion, 'foundation'), { code: '42501' })
await admin()
await assert.rejects(setPhase('stale', 'parking'), /ha cambiado/)
await assert.rejects(setPhase(originalVersion, 'invalid'), { code: '23514' })
await setPhase(originalVersion, 'parking')
await addOn(crypto.randomUUID(), '2021-07-15')
await anon()
const publishedPhotos = (
  await db.query(
    "select * from public.adrio_photo_index() where taken='2021-07-15' order by slot",
  )
).rows
assert.equal(publishedPhotos[0].phase_id, 'parking')
assert.ok(publishedPhotos[1].published_at)
await admin()
await setPhase(originalVersion, null)
assert.ok((await index()).every((row) => row.phase_id === null))
await setPhase(originalVersion, 'foundation')
await db.exec('reset role')
await db.exec(
  await readFile(
    new URL('../migrations/007_photo_perspectives.sql', import.meta.url),
    'utf8',
  ),
)
const perspective = (version, value) =>
  db.query(
    "select public.adrio_set_photo_perspective('2021-07-15',1::smallint,$1,$2)",
    [version, value],
  )
const tagged = async () =>
  (
    await db.query(
      "select * from public.adrio_photo_index() where taken='2021-07-15' and slot=1",
    )
  ).rows[0]
await anon()
assert.equal((await tagged()).perspective, null)
await assert.rejects(perspective(originalVersion, 'front'), { code: '42501' })
await db.exec(
  "reset role; set role authenticated; set request.jwt.claim.sub='00000000-0000-4000-a000-000000000001'",
)
await assert.rejects(perspective(originalVersion, 'front'), { code: '42501' })
await admin()
await assert.rejects(perspective('stale', 'side'), /ha cambiado/)
await assert.rejects(perspective(originalVersion, 'invalid'), { code: '23514' })
await perspective(originalVersion, 'front')
await anon()
assert.equal((await tagged()).phase_id, 'foundation')
assert.equal((await tagged()).perspective, 'front')
assert.equal((await index()).length, priorCount + 1)
await admin()
await perspective(originalVersion, null)
assert.equal((await tagged()).perspective, null)
{
  // Supabase Auth y Resend simulados, sin servicios externos.
  await db.exec(`reset role;
insert into adrio_private.daily_photos(taken,slot,request_id,legacy)
values ('2021-01-05',1,gen_random_uuid(),'12345678-1234-4123-8123-123456789abc.webp');
create table auth.mfa_factors(user_id uuid,status text);
create function auth.jwt() returns jsonb language sql stable as $$
 select jsonb_build_object('aal',current_setting('request.jwt.claim.aal',true)) $$;
create or replace function net.http_post(url text,body jsonb default '{}',params jsonb default '{}',
 headers jsonb default '{}', timeout_milliseconds int default 1000) returns bigint language sql
 as $$insert into net.sent values (url,headers,body);select 1::bigint$$;`)
  await db.exec(
    await readFile(
      new URL('../migrations/008_admin_and_reliability.sql', import.meta.url),
      'utf8',
    ),
  )
  const manifest = async () =>
    (await db.query('select public.adrio_album_manifest() as data')).rows[0]
      .data
  const entry = crypto.randomUUID(),
    upload = crypto.randomUUID()
  const record = {
    title: 'Prueba',
    body: 'Una prueba de publicación.',
    phase: 'parking',
    observed: '2022-05-04',
  }
  const post = (fields, version = null, id = upload) =>
    db.query('select public.adrio_save_entry($1,$2,$3,$4,$5)', [
      entry,
      version,
      JSON.stringify(fields),
      id,
      id ? jpeg.toString('base64') : null,
    ])
  const movePhoto = (version, day) =>
    db.query("select public.adrio_move_photo('2022-05-04',1::smallint,$1,$2)", [
      version,
      day,
    ])
  await anon()
  assert.equal((await manifest()).version, 8)
  for (const fn of [
    () => post(record),
    () => movePhoto('x', '2022-05-06'),
    () => db.exec('select * from public.adrio_moderation_log()'),
    () => db.exec('select * from adrio_private.recent_submissions'),
  ])
    await assert.rejects(fn(), { code: '42501' })
  await db.exec(
    "reset role;set role authenticated;set request.jwt.claim.sub='00000000-0000-4000-a000-000000000001'",
  )
  await assert.rejects(post(record), { code: '42501' })
  await admin()
  assert.ok((await index()).some((r) => r.legacy === photo))
  await addOn(crypto.randomUUID(), '2020-03-09')
  await addOn(crypto.randomUUID(), '2020-03-09')
  const attempts = await Promise.allSettled([
    addOn(crypto.randomUUID(), '2020-03-09'),
    addOn(crypto.randomUUID(), '2020-03-09'),
  ])
  assert.equal(attempts.filter((r) => r.status === 'fulfilled').length, 1)
  assert.match(
    attempts.find((r) => r.status === 'rejected').reason.message,
    /tres fotos/,
  )
  const initial = await manifest()
  await assert.rejects(post({ ...record, title: '' }), { code: '23514' })
  assert.deepEqual(await manifest(), initial)
  await post(record)
  await post(record)
  assert.equal((await manifest()).count, initial.count + 1)
  await assert.rejects(
    post({ ...record, title: 'Otro' }, 42, crypto.randomUUID()),
    { code: '40001' },
  )
  assert.equal((await manifest()).count, initial.count + 1)
  const version = (
    await db.query(
      "select photo_version from public.adrio_photo_index() where taken='2022-05-04'",
    )
  ).rows[0].photo_version
  await assert.rejects(movePhoto('vieja', '2022-05-06'), /ha cambiado/)
  await assert.rejects(movePhoto(version, '2025-03-04'), /tres fotos/)
  await db.exec('reset role')
  await db.exec(
    await readFile(
      new URL('../migrations/009_photo_zones.sql', import.meta.url),
      'utf8',
    ),
  )
  const setZone = (zone, note, token = version) =>
    db.query(
      "select public.adrio_set_photo_zone('2022-05-04',1::smallint,$1,$2,$3)",
      [token, zone, note],
    )
  const zonePhoto = async () =>
    (
      await db.query(
        'select * from public.adrio_photo_index() where photo_version=$1',
        [version],
      )
    ).rows[0]
  await anon()
  assert.equal((await zonePhoto()).zone_id, null)
  await assert.rejects(setZone('patio', 'No'), { code: '42501' })
  await db.exec(
    "reset role;set role authenticated;set request.jwt.claim.sub='00000000-0000-4000-a000-000000000001'",
  )
  await assert.rejects(setZone('patio', 'No'), { code: '42501' })
  await admin()
  const beforeZone = await manifest()
  assert.ok(beforeZone.zones)
  await assert.rejects(setZone('otro', null), { code: '23514' })
  await assert.rejects(setZone('patio', 'x'.repeat(281)), { code: '23514' })
  await assert.rejects(setZone('patio', 'No', 'vieja'), /ha cambiado/)
  await setZone('portal1', '  Primera planta  ')
  await anon()
  assert.equal((await zonePhoto()).zone_note, 'Primera planta')
  assert.notEqual(
    (await manifest()).months['2022-05'],
    beforeZone.months['2022-05'],
  )
  assert.equal((await manifest()).count, beforeZone.count)
  await admin()
  await setZone(null, ' ')
  assert.equal((await zonePhoto()).zone_id, null)
  assert.equal((await zonePhoto()).zone_note, null)
  await setZone('patio', 'Grúa azul')
  await movePhoto(version, '2022-05-06')
  assert.equal((await zonePhoto()).zone_id, 'patio')
  assert.equal((await zonePhoto()).zone_note, 'Grúa azul')
  assert.equal(
    (
      await db.query('select photo from public.adrio_diary where id=$1', [
        entry,
      ])
    ).rows[0].photo,
    '2022-05-06/1.jpg',
  )
  await db.exec(
    `reset role;insert into auth.mfa_factors values ('${owner}','verified');`,
  )
  await admin()
  await assert.rejects(post(record), { code: '42501' })
  await db.exec("set request.jwt.claim.aal='aal2'")
  await post({ ...record, title: 'Editada' }, 2, null)
  for (const row of await pending()) await rpc('reject_photo', row.id)
  await db.exec(
    `reset role;truncate net.sent;set request.headers='{"x-real-ip":"192.0.2.1"}'`,
  )
  await anon()
  const variant = (n) => {
    const bytes = Buffer.from(jpeg)
    bytes[bytes.length - 4] = n
    return bytes
  }
  await assert.rejects(newUpload(), /ya se ha enviado/)
  const rid = crypto.randomUUID()
  await add(rid, variant(12))
  await add(rid, variant(12))
  await assert.rejects(
    add(crypto.randomUUID(), variant(12)),
    /ya se ha enviado/,
  )
  await assert.rejects(add(crypto.randomUUID(), variant(13)), /Demasiados/)
  await db.exec('reset role')
  assert.equal((await sent()).length, 1)
  assert.ok(!(await sent())[0].body.attachments)
  assert.match((await sent())[0].body.text, /revisar=/)
  await admin()
  await rpc('approve_photo', (await pending())[0].id)
  const previewSql = "('2022-05-06',1::smallint,$1"
  const previewWrite = (v) =>
    db.query('select public.adrio_save_preview' + previewSql + ',$2)', [
      v,
      jpeg.toString('base64'),
    ])
  const previewRead = async (v) =>
    (
      await db.query(
        'select public.adrio_photo_preview' + previewSql + ') as b',
        [v],
      )
    ).rows[0].b
  await anon()
  await assert.rejects(previewWrite(version), { code: '42501' })
  await assert.rejects(
    db.exec('select * from public.adrio_missing_previews()'),
    { code: '42501' },
  )
  await admin()
  await assert.rejects(previewWrite('stale'), /ha cambiado/)
  await previewWrite(version)
  await anon()
  assert.equal(await previewRead('stale'), null)
  assert.ok(await previewRead(version))
  await admin()
  const checked = (v) =>
    db.query(
      "select public.adrio_remove_photo_checked('2022-05-06',1::smallint,$1)",
      [v],
    )
  await assert.rejects(checked('stale'), /ha cambiado/)
  await checked(version)
  assert.equal(await zonePhoto(), undefined)
  assert.equal(await previewRead(version), null)
  const log = (await db.query('select * from public.adrio_moderation_log()'))
    .rows
  assert.ok(log.some((r) => r.decision === 'Eliminada'))
  assert.ok(log.some((r) => r.decision === 'Aprobada'))
  assert.ok(log.some((r) => r.decision === 'Rechazada'))
}
await db.close()
console.log(
  'Nine migrations passed, including photo moderation, email notices, dated admin photos, permissions and queue limits.',
)
