-- Adrio III 3.2. Ejecutar una vez después de 006.
begin;
set local lock_timeout = '5s';

alter table adrio_private.daily_photos
  add column perspective text check (perspective in (
    'front','rear','side','inside','general','parking'
  ));

-- Conservar las columnas y reglas de visibilidad de 006.
drop function public.adrio_photo_index();
create function public.adrio_photo_index()
returns table(taken date, slot smallint, legacy text, photo_version text,
              published_at timestamptz, phase_id text, perspective text)
language sql stable security definer set search_path='' as $$
  select p.taken, p.slot, p.legacy, md5(p.request_id::text), p.published_at, p.phase_id, p.perspective
  from adrio_private.daily_photos p
  where p.legacy is null or exists(select 1 from public.adrio_diary d where d.photo=p.legacy)
  order by p.taken desc, p.slot
$$;
revoke all on function public.adrio_photo_index() from public, anon, authenticated;
grant execute on function public.adrio_photo_index() to anon, authenticated;

-- Si alguien reutiliza la plaza en otra sesión, no modificar la nueva foto.
create function public.adrio_set_photo_perspective(taken_on date, position_in_day smallint,
                                            expected_version text, new_perspective text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.adrio_is_admin() then raise insufficient_privilege; end if;
  update adrio_private.daily_photos p set perspective=new_perspective
    where p.taken=taken_on and p.slot=position_in_day
      and md5(p.request_id::text)=expected_version;
  if not found then raise exception 'La foto ha cambiado. Actualiza el álbum.'; end if;
end $$;
revoke all on function public.adrio_set_photo_perspective(date,smallint,text,text) from public, anon, authenticated;
grant execute on function public.adrio_set_photo_perspective(date,smallint,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
