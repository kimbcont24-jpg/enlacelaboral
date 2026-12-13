-- Vacantes confidenciales (13 dic 2026, pedido de Kim)
-- Regla: «confidencial no es anónima». El candidato no ve la empresa; Enlace sí sabe quién publica.
-- Decisiones de Kim: correo corporativo obligatorio, RNC opcional, consultoras sí pueden (pasan por revisión).
--
-- Etiquetas públicas de una vacante confidencial (nada que identifique):
--   m:confidencial:si · m:empresa:Empresa confidencial · m:conf_sector:<sector> · m:conf_tamano:<tamaño>
--   m:conf_verificada:si  → sello «Identidad verificada por Enlace» (solo lo pone Enlace o esta regla).
-- Los datos reales van en public.fichas_confidenciales (solo admin y la empresa dueña).

-- 1. Ficha privada
create table if not exists public.fichas_confidenciales (
  vacante_id uuid primary key references public.vacantes(id) on delete cascade,
  creada_por uuid,
  datos jsonb not null check (length(datos::text) < 8000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.fichas_confidenciales enable row level security;
revoke all on public.fichas_confidenciales from anon;
revoke all on public.fichas_confidenciales from authenticated;
grant select on public.fichas_confidenciales to authenticated;
drop policy if exists fichas_conf_ver on public.fichas_confidenciales;
create policy fichas_conf_ver on public.fichas_confidenciales for select to authenticated
  using (public.has_role(auth.uid(), 'admin'::app_role)
         or exists (select 1 from public.vacantes v where v.id = vacante_id and v.owner_id = (select public.mi_dueno())));

create or replace function privado.correo_gratis(p text) returns boolean language sql immutable as $$
  select lower(split_part(coalesce(p, ''), '@', 2)) ~ '^(gmail|googlemail|hotmail|outlook|live|yahoo|ymail|icloud|me|aol|protonmail|proton|msn|gmx|zoho|mail|yandex|claro)\.'
$$;

-- 2. Guardar la ficha (la empresa dueña o Enlace)
create or replace function public.ficha_confidencial_guardar(p_vacante uuid, p_datos jsonb)
returns text language plpgsql security definer set search_path to 'public' as $$
declare v record; correo text;
begin
  if auth.uid() is null then raise exception 'sesion'; end if;
  select x.id, x.owner_id, x.etiquetas into v from vacantes x where x.id = p_vacante;
  if v.id is null then raise exception 'vacante'; end if;
  if not (public.has_role(auth.uid(), 'admin'::app_role) or v.owner_id = public.mi_dueno()) then raise exception 'permiso'; end if;
  if not ('m:confidencial:si' = any(coalesce(v.etiquetas, '{}'::text[]))) then raise exception 'no_confidencial'; end if;
  if p_datos is null or jsonb_typeof(p_datos) <> 'object' or length(p_datos::text) > 7000 then raise exception 'datos'; end if;
  correo := lower(trim(coalesce(p_datos->>'correo_corporativo', '')));
  if correo !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' or privado.correo_gratis(correo) then raise exception 'correo_corporativo'; end if;
  if length(trim(coalesce(p_datos->>'empresa_real', ''))) < 2 then raise exception 'empresa_real'; end if;
  insert into fichas_confidenciales (vacante_id, creada_por, datos) values (p_vacante, auth.uid(), p_datos)
  on conflict (vacante_id) do update set datos = excluded.datos, updated_at = now();
  return 'ok';
end $$;
revoke all on function public.ficha_confidencial_guardar(uuid, jsonb) from public, anon;
grant execute on function public.ficha_confidencial_guardar(uuid, jsonb) to authenticated;

-- 3. Regla en la base: nombre público fijo, sin foto, sin el nombre real en el texto, y sello solo por Enlace
create or replace function privado.vacante_confidencial() returns trigger
language plpgsql security definer set search_path to '' as $$
declare es boolean; adm boolean; nom text; verif boolean; t text;
begin
  adm := auth.uid() is not null and public.has_role(auth.uid(), 'admin'::public.app_role);
  -- El sello nunca lo pone la empresa (se conserva si ya lo tenía).
  if not adm and 'm:conf_verificada:si' = any(coalesce(new.etiquetas, '{}'::text[]))
     and not (tg_op = 'UPDATE' and 'm:conf_verificada:si' = any(coalesce(old.etiquetas, '{}'::text[]))) then
    new.etiquetas := array_remove(new.etiquetas, 'm:conf_verificada:si');
  end if;
  es := 'm:confidencial:si' = any(coalesce(new.etiquetas, '{}'::text[]));
  if not es then return new; end if;
  new.etiquetas := array(select x from unnest(new.etiquetas) x where x !~ '^m:(empresa|imagen):') || array['m:empresa:Empresa confidencial'];
  select e.nombre, coalesce(e.verificada, false) into nom, verif from public.empresas e where e.id = new.empresa_id;
  if not adm and nom is not null and length(trim(nom)) >= 4 then
    t := lower(coalesce(new.titulo, '') || ' ' || coalesce(new.descripcion, '') || ' ' || coalesce(array_to_string(new.requisitos, ' '), '') || ' ' || coalesce(array_to_string(new.beneficios, ' '), ''));
    if position(lower(trim(nom)) in t) > 0 then
      raise exception 'Tu vacante es confidencial, pero el texto dice «%». Quítalo para no revelar la empresa.', trim(nom) using errcode = 'P0001';
    end if;
  end if;
  if new.estado = 'publicada' and not ('m:conf_verificada:si' = any(new.etiquetas)) and (
       (not adm and auth.uid() is not null and verif)
       or (adm and tg_op = 'UPDATE' and old.estado = 'revision' and exists (select 1 from public.fichas_confidenciales f where f.vacante_id = new.id))) then
    new.etiquetas := array_append(new.etiquetas, 'm:conf_verificada:si');
  end if;
  return new;
end $$;
drop trigger if exists tr_zzz_confidencial on public.vacantes;
create trigger tr_zzz_confidencial before insert or update on public.vacantes
  for each row execute function privado.vacante_confidencial();

-- 4. Consultoras: si la vacante es confidencial, va a revisión en vez de rechazarse
do $$ declare d text; n text;
begin
  select pg_get_functiondef(oid) into d from pg_proc where pronamespace = 'privado'::regnamespace and proname = 'bloquear_consultoras';
  if position('m:confidencial:si' in d) = 0 then
    n := replace(d, $q$    new.estado := 'rechazada';$q$,
      $q$    if 'm:confidencial:si' = any(coalesce(new.etiquetas,'{}'::text[])) then
      new.estado := 'revision';
      if not ('m:consultora:confidencial' = any(coalesce(new.etiquetas,'{}'::text[]))) then new.etiquetas := array_append(coalesce(new.etiquetas,'{}'::text[]), 'm:consultora:confidencial'::text); end if;
      return new;
    end if;
    new.estado := 'rechazada';$q$);
    if n = d then raise exception 'bloquear_consultoras: no cambió'; end if;
    execute n;
  end if;
end $$;

-- 5. La ficha pública de la empresa no se muestra en una vacante confidencial (ni la cuenta en sus activas)
do $$ declare d text; n text;
begin
  select pg_get_functiondef(oid) into d from pg_proc where pronamespace = 'public'::regnamespace and proname = 'empresa_publica';
  if position('m:confidencial:si' in d) = 0 then
    n := replace(d, $q$where v.id = p_vacante and v.estado = 'publicada')$q$,
                    $q$where v.id = p_vacante and v.estado = 'publicada' and not ('m:confidencial:si' = any(coalesce(v.etiquetas,'{}'::text[]))))$q$);
    n := replace(n, $q$v2.estado = 'publicada' and v2.created_at > now() - interval '30 days')$q$,
                    $q$v2.estado = 'publicada' and v2.created_at > now() - interval '30 days' and not ('m:confidencial:si' = any(coalesce(v2.etiquetas,'{}'::text[]))))$q$);
    if n = d then raise exception 'empresa_publica: no cambió'; end if;
    execute n;
  end if;
end $$;

-- 6. Avisos y listas del candidato: «La empresa» en vez del nombre real
do $$ declare d text; n text; f text;
begin
  foreach f in array array['avisos_pendientes', 'mis_aplicaciones'] loop
    select pg_get_functiondef(oid) into d from pg_proc where pronamespace = 'public'::regnamespace and proname = f;
    if position('m:confidencial:si' in d) = 0 then
      n := replace(d, 'coalesce(e.nombre,', $q$coalesce(case when 'm:confidencial:si' = any(coalesce(v.etiquetas,'{}'::text[])) then null else e.nombre end,$q$);
      if n = d then raise exception '%: no cambió', f; end if;
      execute n;
    end if;
  end loop;
  select pg_get_functiondef(oid) into d from pg_proc where pronamespace = 'public'::regnamespace and proname = 'mis_invitaciones';
  if position('m:confidencial:si' in d) = 0 then
    n := replace(d, 'i.mensaje, e.nombre,', $q$i.mensaje, case when 'm:confidencial:si' = any(coalesce(v.etiquetas,'{}'::text[])) then 'Empresa confidencial' else e.nombre end,$q$);
    if n = d then raise exception 'mis_invitaciones: no cambió'; end if;
    execute n;
  end if;
end $$;

-- 7. El formulario sin cuenta (/empresas) puede mandar la ficha en datos.confidencial (y nada más en datos)
drop policy if exists borradores_insert_publico on public.borradores;
create policy borradores_insert_publico on public.borradores for insert to anon, authenticated
  with check (estado = 'pendiente' and origen = 'empresa'
              and (datos is null
                   or (jsonb_typeof(datos) = 'object'
                       and (select array_agg(k) from jsonb_object_keys(datos) k) = array['confidencial']
                       and length(datos::text) < 7000)));
