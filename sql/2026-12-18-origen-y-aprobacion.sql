-- 18 dic 2026 · Pedido de Kim: saber, vacante por vacante, por dónde llegó y quién la aprobó.
-- Aplicado en Supabase (enlace-laboral) como migraciones origen_y_aprobacion_vacantes,
-- origen_via_por_quien_sube y origen_aprobacion_blindado. Este archivo es la versión final.
--   via:          'cuenta'     → la subió la propia empresa desde su panel (tiene cuenta)
--                 'formulario' → la empresa la envió sin cuenta (formulario o flyer en /empresas)
--                 'envio'      → la empresa nos la mandó por correo, WhatsApp o mensaje
--                 'enlace'     → la tomó Enlace de redes, portales o flyers públicos
--   aprobada_por: 'Claude'     → la publicó Claude (tareas programadas, revisor de borradores, robot): auth.uid() vacío
--                 'Kim'        → la publicó Kim desde el admin (rol admin)
--                 'Automática' → salió sola por ser empresa verificada o confiable (con cuenta)
--                 'Sin registro' → vacantes viejas sin constancia (relleno del 18 dic)
-- El relleno de las vacantes viejas usó registro_actividad y las notas de revisión de borradores.

alter table public.vacantes
  add column if not exists via text,
  add column if not exists aprobada_por text,
  add column if not exists aprobada_at timestamptz,
  add column if not exists aprobacion_nota text;
create index if not exists vacantes_via_idx on public.vacantes (via, aprobada_por);

create or replace function privado.via_de_vacante(_empresa_id uuid, _etiquetas text[])
returns text language sql stable security definer set search_path to 'public' as $$
  select case
    when 'm:fuente:Publicada por la empresa' = any(coalesce(_etiquetas, '{}')) then 'formulario'
    when coalesce(_etiquetas, '{}') && array[
      'm:fuente:Texto de la empresa','m:fuente:Mensaje de WhatsApp de la empresa','m:fuente:Mensaje de reclutador',
      'm:fuente:Correo de la empresa a Enlace Laboral','m:fuente:Correo recibido','m:fuente:Mensaje de la empresa'] then 'envio'
    else 'enlace' end
$$;

create or replace function privado.origen_aprobacion()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare uid uuid := auth.uid(); adm boolean := uid is not null and public.has_role(uid, 'admin'::app_role); empresa_user boolean := uid is not null and not adm;
begin
  if tg_op = 'INSERT' then
    if empresa_user then
      new.via := 'cuenta'; new.aprobada_por := null; new.aprobada_at := null; new.aprobacion_nota := null;
    elsif new.via is null then
      new.via := privado.via_de_vacante(new.empresa_id, new.etiquetas);
    end if;
  elsif empresa_user then
    new.via := old.via; new.aprobada_por := old.aprobada_por; new.aprobada_at := old.aprobada_at; new.aprobacion_nota := old.aprobacion_nota;
  elsif new.via is null then
    new.via := privado.via_de_vacante(new.empresa_id, new.etiquetas);
  end if;
  if new.estado = 'publicada' and (tg_op = 'INSERT' or old.estado is distinct from 'publicada') then
    if tg_op = 'UPDATE' or new.aprobada_por is null then
      new.aprobada_por := case when uid is null then 'Claude' when adm then 'Kim' else 'Automática' end;
      if new.aprobada_por = 'Automática' then
        new.aprobacion_nota := 'Salió sola: empresa verificada o con correo de dominio propio y persona de contacto.';
      end if;
    end if;
    new.aprobada_at := now();
  end if;
  return new;
end $$;

drop trigger if exists zzz_origen_aprobacion on public.vacantes;
create trigger zzz_origen_aprobacion before insert or update on public.vacantes
  for each row execute function privado.origen_aprobacion();

grant select (via, aprobada_por, aprobada_at, aprobacion_nota) on public.vacantes to authenticated;
