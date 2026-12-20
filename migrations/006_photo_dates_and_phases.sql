-- Adrio III 3.1. Ejecutar una vez después de 005.
begin;
set local lock_timeout = '5s';

-- El instante de publicación de las fotos antiguas es desconocido.
-- El valor por defecto se aplica solo a las nuevas, incluidas las aprobaciones.
alter table adrio_private.daily_photos
  add column published_at timestamptz,
  add column phase_id text check (phase_id in (
    'foundation','parking','structure','facade','services','finishes','delivery'
  ));
alter table adrio_private.daily_photos alter column published_at set default now();

-- Se reemplaza la función de lectura para ampliar las columnas devueltas.
-- El frontend anterior puede seguir solicitando los cuatro campos originales.
drop function public.adrio_photo_index();
create function public.adrio_photo_index()
returns table(taken date, slot smallint, legacy text, photo_version text,
              published_at timestamptz, phase_id text)
language sql stable security definer set search_path='' as $$
  select p.taken, p.slot, p.legacy, md5(p.request_id::text), p.published_at, p.phase_id
  from adrio_private.daily_photos p
  where p.legacy is null or exists(select 1 from public.adrio_diary d where d.photo=p.legacy)
  order by p.taken desc, p.slot
$$;
revoke all on function public.adrio_photo_index() from public, anon, authenticated;
grant execute on function public.adrio_photo_index() to anon, authenticated;

-- Si alguien reutiliza la plaza en otra sesión, no modificar la nueva foto.
create function public.adrio_set_photo_phase(taken_on date, position_in_day smallint,
                                            expected_version text, new_phase text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.adrio_is_admin() then raise insufficient_privilege; end if;
  update adrio_private.daily_photos p set phase_id=new_phase
    where p.taken=taken_on and p.slot=position_in_day
      and md5(p.request_id::text)=expected_version;
  if not found then raise exception 'La foto ha cambiado. Actualiza el álbum.'; end if;
end $$;
revoke all on function public.adrio_set_photo_phase(date,smallint,text,text) from public, anon, authenticated;
grant execute on function public.adrio_set_photo_phase(date,smallint,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
