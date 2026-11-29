-- Aplicar con aviso (29 nov 2026).
-- 1) Correo opcional «para avisarte» cuando la persona deja solo su WhatsApp.
-- 2) Unir a la cuenta las aplicaciones hechas antes de entrar (por id: solo quien aplicó lo conoce).
-- 3) Seguridad: quien aplica no puede fijar campos internos (etapa, notas, puntaje, entrevista, candidato_id ajeno).

alter table public.aplicaciones add column if not exists correo_aviso text;
alter table public.aplicaciones drop constraint if exists aplicaciones_correo_aviso_ok;
alter table public.aplicaciones add constraint aplicaciones_correo_aviso_ok
  check (correo_aviso is null or (length(correo_aviso) <= 150 and correo_aviso ~* '^[^\s@]+@[^\s@]+\.[a-z]{2,}$'));
grant insert (correo_aviso) on public.aplicaciones to anon, authenticated;
grant select (correo_aviso) on public.aplicaciones to authenticated;

create or replace function public.frenar_aplicaciones() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
declare n int;
begin
  if auth.uid() is not null and public.has_role(auth.uid(), 'admin'::app_role) then return new; end if;
  -- Lo interno lo decide la empresa, nunca quien aplica.
  new.candidato_id := auth.uid();
  new.etapa := 'nuevo'; new.etapa_at := null; new.nota := null; new.puntaje := null;
  new.entrevista_at := null; new.entrevista_lugar := null; new.enviada_at := null;
  new.historial := '[]'::jsonb; new.created_at := now();
  new.correo_aviso := nullif(lower(trim(coalesce(new.correo_aviso, ''))), '');
  if length(coalesce(new.nombre,'')) > 150 or length(coalesce(new.contacto,'')) > 200 or length(coalesce(new.mensaje,'')) > 20000
     or length(coalesce(new.respuestas::text,'')) > 4000 then
    raise exception 'Aplicación demasiado larga' using errcode = '22001';
  end if;
  if not exists (select 1 from public.vacantes v where v.id = new.vacante_id and v.estado = 'publicada') then
    raise exception 'Esta vacante ya no recibe aplicaciones' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.aplicaciones a where a.vacante_id = new.vacante_id and lower(a.contacto) = lower(new.contacto) and a.created_at > now() - interval '1 day') then
    raise exception 'Ya aplicaste a esta vacante' using errcode = 'P0001';
  end if;
  select count(*) into n from public.aplicaciones a where lower(a.contacto) = lower(new.contacto) and a.created_at > now() - interval '1 hour';
  if n >= 25 then raise exception 'Demasiadas aplicaciones seguidas. Intenta en un rato.' using errcode = 'P0001'; end if;
  select count(*) into n from public.aplicaciones a where a.created_at > now() - interval '5 minutes';
  if n >= 300 then raise exception 'Mucho tráfico. Intenta en unos minutos.' using errcode = 'P0001'; end if;
  return new;
end $function$;

-- Une a mi cuenta las aplicaciones que hice en este teléfono antes de entrar.
create or replace function public.vincular_aplicaciones(p_ids uuid[])
returns integer language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  if auth.uid() is null then return 0; end if;
  update aplicaciones set candidato_id = auth.uid()
   where id = any(p_ids[1:50]) and candidato_id is null and created_at > now() - interval '90 days';
  get diagnostics n = row_count; return n;
end $f$;
revoke all on function public.vincular_aplicaciones(uuid[]) from public, anon;
grant execute on function public.vincular_aplicaciones(uuid[]) to authenticated;

-- mis_aplicaciones: también reconoce el correo de aviso.
create or replace function public.mis_aplicaciones()
returns table(vacante_id uuid, titulo text, empresa text, gestionada boolean, enviada_empresa boolean, creada timestamptz, etapa text, etapa_at timestamptz, entrevista_at timestamptz, entrevista_lugar text)
language sql stable security definer set search_path to 'public' as $f$
  select a.vacante_id, v.titulo,
    coalesce(e.nombre, public.vacante_empresa(v.etiquetas), 'Empresa'),
    v.empresa_id is not null and v.owner_id is not null and not public.has_role(v.owner_id, 'admin'::app_role),
    a.enviada_at is not null,
    a.created_at, coalesce(a.etapa, 'nuevo'), a.etapa_at,
    case when a.etapa = 'entrevista' then a.entrevista_at end,
    case when a.etapa = 'entrevista' then a.entrevista_lugar end
  from aplicaciones a
  join vacantes v on v.id = a.vacante_id
  left join empresas e on e.id = v.empresa_id
  where auth.uid() is not null
    and (a.candidato_id = auth.uid()
         or lower(a.contacto) = lower(coalesce(auth.jwt()->>'email', '-'))
         or a.correo_aviso = lower(coalesce(auth.jwt()->>'email', '-')))
  order by a.created_at desc
  limit 200
$f$;
