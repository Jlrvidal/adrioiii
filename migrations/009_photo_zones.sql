-- Adrio Sevilla III · V4.2. Ejecutar una vez como postgres después de 008.
begin;
set local lock_timeout = '5s';

-- La zona describe la parte fotografiada. No sustituye a la perspectiva.
alter table adrio_private.daily_photos
  add column zone_id text check (zone_id in (
    'portal1','portal2','portal3','patio','roof','front','side','rear','parking'
  )),
  add column zone_note text check (char_length(zone_note) between 1 and 280);

-- Conservar los filtros del álbum publicado. La cola de moderación sigue aislada.
drop function public.adrio_photo_index();
create function public.adrio_photo_index()
returns table(taken date, slot smallint, legacy text, photo_version text,
              published_at timestamptz, phase_id text, perspective text, zone_id text, zone_note text)
language sql stable security definer set search_path='' as $$
  select p.taken, p.slot, p.legacy, md5(p.request_id::text), p.published_at, p.phase_id, p.perspective, p.zone_id, p.zone_note
  from adrio_private.daily_photos p
  where p.legacy is null or exists(select 1 from public.adrio_diary d where d.photo=p.legacy)
  order by p.taken desc, p.slot
$$;
revoke all on function public.adrio_photo_index() from public, anon, authenticated;
grant execute on function public.adrio_photo_index() to anon, authenticated;

-- El contrato de 008 sigue siendo compatible. Invalidar solo los meses modificados.
create or replace function public.adrio_album_manifest() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('version',8,'zones',true,'months',coalesce(jsonb_object_agg(m,signature),'{}'::jsonb),
    'bytes',coalesce(sum(bytes),0),'count',coalesce(sum(total),0)) from (
    select to_char(p.taken,'YYYY-MM') m, count(*) total, sum(octet_length(p.jpeg)+coalesce(octet_length(p.thumbnail),0)) bytes,
      md5(string_agg(jsonb_build_array(p.taken,p.slot,p.request_id,p.phase_id,p.perspective,p.published_at,p.zone_id,p.zone_note)::text,
        ',' order by p.taken,p.slot)) signature
    from adrio_private.daily_photos p where p.legacy is null or exists(select from public.adrio_diary d where d.photo=p.legacy)
    group by 1
  ) t
$$;
revoke all on function public.adrio_album_manifest() from public,anon,authenticated;
grant execute on function public.adrio_album_manifest() to anon,authenticated;

create function public.adrio_set_photo_zone(taken_on date, position_in_day smallint,
  expected_version text, new_zone text, new_note text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.adrio_is_admin() then raise insufficient_privilege; end if;
  update adrio_private.daily_photos p
    set zone_id=new_zone, zone_note=nullif(btrim(new_note),'')
    where p.taken=taken_on and p.slot=position_in_day
      and md5(p.request_id::text)=expected_version
      and (p.legacy is null or exists(select from public.adrio_diary d where d.photo=p.legacy));
  if not found then raise exception 'La foto ha cambiado. Actualiza el álbum.'; end if;
end $$;
revoke all on function public.adrio_set_photo_zone(date,smallint,text,text,text) from public,anon,authenticated;
grant execute on function public.adrio_set_photo_zone(date,smallint,text,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
