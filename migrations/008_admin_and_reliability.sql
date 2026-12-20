-- Adrio III 3.3. Ejecutar una vez después de 007 como postgres.
begin;
set local lock_timeout='5s';

-- Conservar la condición de propietario instalada en 001, incluido su UID.
-- Reemplazar la función sin cambiar su OID para proteger también las políticas RLS.
do $$
declare original text;
begin
  select p.prosrc into strict original from pg_proc p
    where p.oid='public.adrio_is_admin()'::regprocedure and p.prolang=(select oid from pg_language where lanname='sql');
  execute format('create function adrio_private.is_owner() returns boolean language sql stable set search_path='''' as %L',original);
end $$;
revoke all on function adrio_private.is_owner() from public,anon,authenticated;

create or replace function public.adrio_is_admin() returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(adrio_private.is_owner(),false) and
    (coalesce(auth.jwt()->>'aal','')='aal2' or not exists (
      select 1 from auth.mfa_factors where user_id=auth.uid() and status='verified'
    ))
$$;
revoke all on function public.adrio_is_admin() from public,anon,authenticated;
grant execute on function public.adrio_is_admin() to authenticated;

-- Una huella de imagen pública, sin volver a leer cada JPEG en cada envío.
create index daily_photo_content on adrio_private.daily_photos (sha256(jpeg)) where jpeg is not null;
create table adrio_private.recent_submissions(
  at_time timestamptz not null default now(), sender bytea, content_hash bytea not null
);
create table adrio_private.moderation_log(
  decided_at timestamptz not null default now(), decision text not null,
  photo_day date not null, reference uuid not null
);
alter table adrio_private.recent_submissions enable row level security;
alter table adrio_private.moderation_log enable row level security;
revoke all on adrio_private.recent_submissions,adrio_private.moderation_log from public,anon,authenticated;

-- El RPC 004 ya serializa los envíos y comprueba la idempotencia antes del INSERT.
-- La cabecera de red es solo una señal complementaria al límite global.
create function adrio_private.check_submission() returns trigger
language plpgsql set search_path='' as $$
declare
  headers jsonb := nullif(current_setting('request.headers',true),'')::jsonb;
  addr text := coalesce(headers->>'cf-connecting-ip',headers->>'x-real-ip',split_part(headers->>'x-forwarded-for',',',1));
  source_id bytea := sha256(convert_to(trim(addr)||current_date::text,'UTF8'));
  fingerprint bytea := sha256(new.jpeg);
begin
  delete from adrio_private.recent_submissions where at_time < now()-interval '1 hour';
  if exists(select from adrio_private.photo_queue where jpeg=new.jpeg)
    or exists(select from adrio_private.daily_photos where jpeg is not null and sha256(jpeg)=fingerprint)
    or exists(select from adrio_private.recent_submissions where content_hash=fingerprint) then
    raise exception 'Esta foto ya se ha enviado';
  end if;
  if (select count(*) from adrio_private.recent_submissions)>=12 or
    exists(select from adrio_private.recent_submissions where sender is not distinct from source_id and at_time>now()-case when source_id is null then interval '15 seconds' else interval '5 minutes' end) then
    raise exception 'Demasiados envíos. Inténtalo más tarde';
  end if;
  insert into adrio_private.recent_submissions(sender,content_hash) values(source_id,fingerprint);
  return new;
end $$;
create trigger adrio_check_submission before insert on adrio_private.photo_queue
  for each row execute function adrio_private.check_submission();

create function adrio_private.record_decision() returns trigger
language plpgsql set search_path='' as $$
begin
  insert into adrio_private.moderation_log(decision,photo_day,reference)
    values(case when exists(select from adrio_private.daily_photos where request_id=old.request_id)
      then 'Aprobada' else 'Rechazada' end,old.submitted_on,old.id);
  return old;
end $$;
create trigger adrio_moderated after delete on adrio_private.photo_queue
  for each row execute function adrio_private.record_decision();
revoke all on function adrio_private.check_submission(),adrio_private.record_decision() from public,anon,authenticated;

create function public.adrio_moderation_log() returns table(decided_at timestamptz,decision text,photo_day date)
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.adrio_is_admin() then raise insufficient_privilege; end if;
  return query select l.decided_at,l.decision,l.photo_day from adrio_private.moderation_log l
    order by l.decided_at desc,l.reference limit 100;
end $$;

-- Enviar solo el enlace al panel de moderación.
create or replace function adrio_private.notify_pending_photo() returns trigger
language plpgsql security definer set search_path='' as $$
declare api_key text; recipient text; sender text;
begin
  select decrypted_secret into api_key from vault.decrypted_secrets where name='adrio_resend_key';
  select decrypted_secret into recipient from vault.decrypted_secrets where name='adrio_notify_to';
  select decrypted_secret into sender from vault.decrypted_secrets where name='adrio_notify_from';
  if api_key is null or recipient is null then return new; end if;
  perform net.http_post(url:='https://api.resend.com/emails',
    headers:=jsonb_build_object('Authorization','Bearer '||api_key,'Content-Type','application/json'),
    body:=jsonb_build_object('from',coalesce(sender,'Adrio III <onboarding@resend.dev>'),
      'to',jsonb_build_array(recipient),'subject','Foto pendiente de revisión en Adrio III',
      'text','Accede con tu cuenta de administración para revisar la foto pendiente: https://jlrvidal.github.io/adrioiii/?revisar='||new.id),
    timeout_milliseconds:=10000);
  return new;
exception when others then
  raise warning 'No se pudo enviar el aviso de moderación';
  return new;
end $$;
revoke all on function adrio_private.notify_pending_photo() from public,anon,authenticated;

-- Miniaturas opcionales. Se generan desde la imagen ya publicada, por un administrador.
alter table adrio_private.daily_photos add column thumbnail bytea
  check(thumbnail is null or (octet_length(thumbnail) between 1 and 12288 and jpeg is not null));
create function public.adrio_photo_preview(taken_on date,position_in_day smallint,expected_version text)
returns text language sql stable security definer set search_path='' as $$
  select encode(coalesce(p.thumbnail,p.jpeg),'base64') from adrio_private.daily_photos p
    where p.taken=taken_on and p.slot=position_in_day and md5(p.request_id::text)=expected_version and p.jpeg is not null
$$;
revoke all on function public.adrio_photo_preview(date,smallint,text) from public,anon,authenticated;
grant execute on function public.adrio_photo_preview(date,smallint,text) to anon,authenticated;

create function public.adrio_missing_previews() returns table(taken date,slot smallint,photo_version text)
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.adrio_is_admin() then raise insufficient_privilege; end if;
  return query select p.taken,p.slot,md5(p.request_id::text) from adrio_private.daily_photos p
    where p.thumbnail is null and octet_length(p.jpeg)>12288 order by p.taken desc,p.slot limit 50;
end $$;
create function public.adrio_save_preview(taken_on date,position_in_day smallint,expected_version text,image_base64 text)
returns void language plpgsql security definer set search_path='' as $$
declare image_bytes bytea;
begin
  if not public.adrio_is_admin() then raise insufficient_privilege; end if;
  if image_base64 is null or length(image_base64)>16384 then raise exception 'Miniatura no válida'; end if;
  image_bytes:=decode(image_base64,'base64');
  if not adrio_private.valid_photo(image_bytes) then raise exception 'Miniatura no válida'; end if;
  update adrio_private.daily_photos p set thumbnail=image_bytes
    where p.taken=taken_on and p.slot=position_in_day and md5(p.request_id::text)=expected_version
      and p.jpeg is not null and p.thumbnail is null;
  if not found then raise exception 'La foto ha cambiado'; end if;
end $$;
revoke all on function public.adrio_missing_previews(),public.adrio_save_preview(date,smallint,text,text) from public,anon,authenticated;
grant execute on function public.adrio_missing_previews(),public.adrio_save_preview(date,smallint,text,text) to authenticated;

-- Índice de cambios por mes. Las lecturas normales no transfieren imágenes.
create function public.adrio_album_manifest() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('version',8,'months',coalesce(jsonb_object_agg(m,signature),'{}'::jsonb),
    'bytes',coalesce(sum(bytes),0),'count',coalesce(sum(total),0)) from (
    select to_char(p.taken,'YYYY-MM') m, count(*) total, sum(octet_length(p.jpeg)+coalesce(octet_length(p.thumbnail),0)) bytes,
      md5(string_agg(jsonb_build_array(p.taken,p.slot,p.request_id,p.phase_id,p.perspective,p.published_at)::text,
        ',' order by p.taken,p.slot)) signature
    from adrio_private.daily_photos p where p.legacy is null or exists(select from public.adrio_diary d where d.photo=p.legacy)
    group by 1
  ) t
$$;
revoke all on function public.adrio_album_manifest() from public,anon,authenticated;
grant execute on function public.adrio_album_manifest() to anon,authenticated;

-- Mover una toma mantiene su versión, fase, perspectiva, fecha de alta y enlace interno.
create function public.adrio_move_photo(taken_on date,position_in_day smallint,expected_version text,new_date date)
returns text language plpgsql security definer set search_path='' as $$
declare photo adrio_private.daily_photos%rowtype; new_slot smallint; path text;
begin
  if not public.adrio_is_admin() then raise insufficient_privilege; end if;
  if new_date is null or new_date<date '2020-01-01' or new_date>(now() at time zone 'Europe/Madrid')::date then
    raise exception 'Fecha de foto no válida';
  end if;
  perform pg_advisory_xact_lock(314160,0);
  perform pg_advisory_xact_lock(314159,least(taken_on,new_date)-date '2020-01-01');
  perform pg_advisory_xact_lock(314159,greatest(taken_on,new_date)-date '2020-01-01');
  select * into photo from adrio_private.daily_photos p where p.taken=taken_on and p.slot=position_in_day
    and md5(p.request_id::text)=expected_version for update;
  if not found then raise exception 'La foto ha cambiado. Actualiza el álbum.'; end if;
  if new_date=taken_on then return taken_on::text||'/'||position_in_day||'.jpg'; end if;
  new_slot:=adrio_private.free_photo_slot(new_date);
  if new_slot is null then raise exception 'Ya hay tres fotos para este día'; end if;
  update adrio_private.daily_photos set taken=new_date,slot=new_slot where request_id=photo.request_id;
  path:=new_date::text||'/'||new_slot||'.jpg';
  if photo.legacy is null then
    update public.adrio_diary d set photo=path where d.photo=taken_on::text||'/'||position_in_day||'.jpg';
  end if;
  insert into adrio_private.moderation_log(decision,photo_day,reference)
    values('Trasladada al '||new_date::text,taken_on,photo.request_id);
  return path;
end $$;

create function public.adrio_remove_photo_checked(taken_on date,position_in_day smallint,expected_version text)
returns void language plpgsql security definer set search_path='' as $$
declare ref uuid;
begin
  if not public.adrio_is_admin() then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(314159,taken_on-date '2020-01-01');
  select request_id into ref from adrio_private.daily_photos p where p.taken=taken_on and p.slot=position_in_day
    and md5(p.request_id::text)=expected_version for update;
  if not found then raise exception 'La foto ha cambiado. Actualiza el álbum.'; end if;
  perform public.adrio_remove_photo(taken_on,position_in_day);
  insert into adrio_private.moderation_log(decision,photo_day,reference) values('Eliminada',taken_on,ref);
end $$;
revoke all on function public.adrio_remove_photo_checked(date,smallint,text) from public,anon,authenticated;
grant execute on function public.adrio_remove_photo_checked(date,smallint,text) to authenticated;

-- Publicar la observación y su imagen en una sola transacción.
create function public.adrio_save_entry(entry_id uuid,expected_version integer,fields jsonb,
    upload_id uuid,image_base64 text) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  entry public.adrio_diary%rowtype;
  path text;
  observed_on date;
begin
  if not public.adrio_is_admin() then raise insufficient_privilege; end if;
  observed_on:=(fields->>'observed')::date;
  if entry_id is null or (image_base64 is null)<>(upload_id is null) then raise exception 'Datos incompletos'; end if;
  perform pg_advisory_xact_lock(314160,0);
  if image_base64 is not null then
    path:=public.adrio_add_photo_on(upload_id,image_base64,observed_on);
    if not exists(select from adrio_private.daily_photos p where p.request_id=upload_id
      and p.taken=observed_on and p.jpeg=decode(image_base64,'base64')) then raise exception 'Envío no válido'; end if;
  end if;
  select * into entry from public.adrio_diary where id=entry_id for update;
  if found and entry.version=coalesce(expected_version,0)+1 and entry.observed=observed_on
    and entry.phase=fields->>'phase' and entry.title=fields->>'title' and entry.body=fields->>'body'
    and entry.caption=coalesce(fields->>'caption','') and (path is null or entry.photo=path) then
    return entry_id;
  end if;
  if expected_version is null then
    insert into public.adrio_diary(id,observed,phase,title,body,caption,photo)
      values(entry_id,observed_on,fields->>'phase',fields->>'title',fields->>'body',coalesce(fields->>'caption',''),path);
  else
    update public.adrio_diary set observed=observed_on,phase=fields->>'phase',title=fields->>'title',
      body=fields->>'body',caption=coalesce(fields->>'caption',''),photo=coalesce(path,photo)
      where id=entry_id and version=expected_version;
    if not found then raise exception 'Conflicto de versiones' using errcode='40001'; end if;
  end if;
  return entry_id;
end $$;
revoke all on function public.adrio_save_entry(uuid,integer,jsonb,uuid,text),
  public.adrio_move_photo(date,smallint,text,date),public.adrio_moderation_log() from public,anon,authenticated;
grant execute on function public.adrio_save_entry(uuid,integer,jsonb,uuid,text),
  public.adrio_move_photo(date,smallint,text,date),public.adrio_moderation_log() to authenticated;
notify pgrst,'reload schema';
commit;
