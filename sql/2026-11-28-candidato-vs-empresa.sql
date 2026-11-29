-- 28 nov 2026 · Revisión de la lógica candidato ↔ empresa.
-- 1) Banco de talento solo para empresas VERIFICADAS. Antes bastaba con crear una cuenta de empresa (sin verificar)
--    para ver nombres, experiencia y estudios de las personas visibles e invitarlas (riesgo de falsos reclutadores).
-- 2) El candidato ve en qué va su aplicación en las vacantes que maneja la empresa en su panel
--    (revisando, entrevista con fecha y lugar, seleccionado, siguió con otros perfiles). Nunca ve notas ni puntajes.
--    Las aplicaciones de quien tiene cuenta quedan unidas a su cuenta (candidato_id = auth.uid() por defecto).
-- 3) «Borrar mi cuenta» también borra las aplicaciones unidas a la cuenta y las hechas con el teléfono de su CV.

create or replace function public.empresa_verificada_mia()
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select e.verificada from empresas e where e.owner_id = public.mi_dueno() limit 1), false)
$f$;

create or replace function public.talento_buscar(p_q text default null, p_provincia text default null)
returns table(id uuid, nombre text, puesto text, ciudad text, resumen text, habilidades text, idiomas text, disponibilidad text, licencia text, experiencia jsonb, educacion jsonb, actualizado timestamptz, invitado boolean)
language plpgsql stable security definer set search_path to 'public' as $function$
declare q text := lower(coalesce(trim(p_q), '')); d uuid := public.mi_dueno();
begin
  if d is null then raise exception 'solo_empresas'; end if;
  if not public.empresa_verificada_mia() then raise exception 'sin_verificar'; end if;
  return query
  select c.user_id,
    split_part(trim(c.cv->>'nombre'), ' ', 1) || coalesce(' ' || left(nullif(split_part(trim(c.cv->>'nombre'), ' ', 2), ''), 1) || '.', ''),
    c.cv->>'puesto', c.cv->>'ciudad', left(c.cv->>'resumen', 400), left(c.cv->>'habilidades', 300), c.cv->>'idiomas', c.cv->>'disponibilidad', c.cv->>'licencia',
    coalesce((select jsonb_agg(jsonb_build_object('puesto', x->>'puesto', 'empresa', x->>'empresa', 'desde', x->>'desde', 'hasta', x->>'hasta')) from jsonb_array_elements(case when jsonb_typeof(c.cv->'experiencia') = 'array' then c.cv->'experiencia' else '[]'::jsonb end) x where coalesce(x->>'puesto','') <> ''), '[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('titulo', x->>'titulo', 'centro', x->>'centro')) from jsonb_array_elements(case when jsonb_typeof(c.cv->'educacion') = 'array' then c.cv->'educacion' else '[]'::jsonb end) x where coalesce(x->>'titulo','') <> ''), '[]'::jsonb),
    c.updated_at,
    exists (select 1 from invitaciones i where i.candidato_id = c.user_id and i.owner_id = d)
  from candidatos c
  where c.visible and c.user_id <> auth.uid()
    and length(coalesce(c.cv->>'nombre','')) > 1
    and (p_provincia is null or p_provincia = '' or c.cv->>'ciudad' ilike '%' || p_provincia || '%')
    and (q = '' or lower(coalesce(c.cv->>'puesto','') || ' ' || coalesce(c.cv->>'resumen','') || ' ' || coalesce(c.cv->>'habilidades','') || ' ' || coalesce(c.cv->'experiencia','[]')::text || ' ' || coalesce(c.cv->'educacion','[]')::text) like '%' || q || '%')
  order by c.updated_at desc
  limit 60;
end $function$;

create or replace function public.invitar_candidato(p_candidato uuid, p_vacante uuid, p_mensaje text default null)
returns integer language plpgsql security definer set search_path to 'public' as $function$
declare e record; usadas int; pro boolean; d uuid := public.mi_dueno();
begin
  select * into e from empresas where owner_id = d limit 1;
  if e.id is null then raise exception 'solo_empresas'; end if;
  if not e.verificada then raise exception 'sin_verificar'; end if;
  if not exists (select 1 from candidatos where user_id = p_candidato and visible) then raise exception 'no_visible'; end if;
  if not exists (select 1 from vacantes where id = p_vacante and owner_id = d and estado = 'publicada') then raise exception 'vacante_no_valida'; end if;
  pro := e.plan = 'empresa' and (e.plan_hasta is null or e.plan_hasta >= current_date);
  select count(*) into usadas from invitaciones where owner_id = d and created_at >= date_trunc('month', now());
  if not pro and usadas >= 5 then raise exception 'limite'; end if;
  insert into invitaciones (empresa_id, owner_id, candidato_id, vacante_id, mensaje) values (e.id, d, p_candidato, p_vacante, nullif(left(trim(p_mensaje), 600), ''));
  return usadas + 1;
end $function$;

alter table public.aplicaciones add column if not exists candidato_id uuid default auth.uid();
create index if not exists aplicaciones_candidato_idx on public.aplicaciones (candidato_id) where candidato_id is not null;

-- Estado de mis aplicaciones (solo lo que le toca saber al candidato).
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
    and (a.candidato_id = auth.uid() or lower(a.contacto) = lower(coalesce(auth.jwt()->>'email', '-')))
  order by a.created_at desc
  limit 200
$f$;
revoke all on function public.mis_aplicaciones() from public, anon;
grant execute on function public.mis_aplicaciones() to authenticated;

create or replace function public.borrar_mi_cuenta()
returns text language plpgsql security definer set search_path to 'public', 'auth' as $function$
declare u uuid := auth.uid(); correo text; tel text;
begin
  if u is null then return 'sin_sesion'; end if;
  if exists (select 1 from public.empresas where owner_id = u) or exists (select 1 from public.empresa_miembros where user_id = u) or public.has_role(u, 'admin'::app_role) then
    return 'es_empresa';
  end if;
  select email into correo from auth.users where id = u;
  select right(regexp_replace(coalesce(cv->>'telefono', ''), '\D', '', 'g'), 10) into tel from public.candidatos where user_id = u;
  delete from public.invitaciones where candidato_id = u;
  delete from public.aplicaciones where candidato_id = u;
  if correo is not null then delete from public.aplicaciones where lower(contacto) = lower(correo); end if;
  if length(coalesce(tel, '')) = 10 then delete from public.aplicaciones where right(regexp_replace(contacto, '\D', '', 'g'), 10) = tel; end if;
  delete from public.candidatos where user_id = u;
  delete from auth.users where id = u;
  return 'ok';
end $function$;
