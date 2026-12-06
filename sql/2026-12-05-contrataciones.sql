-- Contrataciones (5 dic 2026).
-- Pedido de Kim: un apartado donde enterarnos si alguien consiguió trabajo por Enlace Laboral.
-- Tres fuentes: el candidato lo cuenta, la empresa lo confirma (etapa «contratado» o al cerrar la vacante)
-- y la administradora lo registra a mano. No envía correos.
-- En las vacantes cargadas por Enlace, la empresa es la del anuncio (no «Enlace RD») y no se liga a ninguna cuenta.

-- 1) Registro de contrataciones ---------------------------------------------------------------
create table if not exists public.contrataciones (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  fuente text not null check (fuente in ('candidato', 'empresa', 'admin')),
  -- seguimiento: respondió «¿cómo te fue?» · boton: «¿Conseguiste empleo?» · baja_alerta: al dejar las alertas
  -- etapa: la empresa lo pasó a «contratado» · cierre: al cerrar la vacante · manual: la registró la administradora
  momento text not null default 'manual' check (momento in ('seguimiento', 'boton', 'baja_alerta', 'etapa', 'cierre', 'manual')),
  por_enlace text not null default 'si' check (por_enlace in ('si', 'no', 'nose')),
  vacante_id uuid references public.vacantes(id) on delete set null,
  aplicacion_id uuid unique references public.aplicaciones(id) on delete set null,
  empresa_id uuid references public.empresas(id) on delete set null,
  puesto text,
  empresa text,
  area text,
  provincia text,
  aplico_at timestamptz,
  cuantos smallint not null default 1 check (cuantos between 1 and 50),
  nombre text,
  contacto text,
  permiso_historia boolean not null default false,
  comentario text,
  candidato_id uuid,
  anon text,
  vista boolean not null default false
);
create unique index if not exists contrataciones_candidato_vacante on public.contrataciones (vacante_id, anon) where fuente = 'candidato' and vacante_id is not null;
create unique index if not exists contrataciones_cierre_vacante on public.contrataciones (vacante_id) where momento = 'cierre';
create index if not exists contrataciones_fecha on public.contrataciones (created_at desc);

alter table public.contrataciones enable row level security;
revoke all on public.contrataciones from anon;
grant select, insert, update, delete on public.contrataciones to authenticated;
drop policy if exists contrataciones_admin on public.contrataciones;
create policy contrataciones_admin on public.contrataciones for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));

-- 2) Respuestas anónimas a «¿Cómo te fue?» (sin nombre ni contacto) -----------------------------
create table if not exists public.resultados_aplicacion (
  vacante_id uuid not null references public.vacantes(id) on delete cascade,
  anon text not null,
  resultado text not null check (resultado in ('sin_respuesta', 'entrevista', 'contratado', 'no_avanzo')),
  dias smallint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (vacante_id, anon)
);
alter table public.resultados_aplicacion enable row level security;
revoke all on public.resultados_aplicacion from anon, authenticated;

create or replace function public.resultado_aplicacion(p_vacante uuid, p_anon text, p_resultado text, p_dias integer)
returns boolean language plpgsql security definer set search_path to 'public' as $f$
begin
  if p_anon is null or p_anon !~ '^[a-z0-9]{16,40}$' then return false; end if;
  if p_resultado not in ('sin_respuesta', 'entrevista', 'contratado', 'no_avanzo') then return false; end if;
  if not exists (select 1 from vacantes where id = p_vacante) then return false; end if;
  if (select count(*) from resultados_aplicacion where anon = p_anon) >= 300 then return false; end if;
  insert into resultados_aplicacion as r (vacante_id, anon, resultado, dias)
  values (p_vacante, p_anon, p_resultado, least(greatest(coalesce(p_dias, 0), 0), 3650))
  on conflict (vacante_id, anon) do update set resultado = excluded.resultado, dias = excluded.dias, updated_at = now();
  return true;
end $f$;
revoke all on function public.resultado_aplicacion(uuid, text, text, integer) from public;
grant execute on function public.resultado_aplicacion(uuid, text, text, integer) to anon, authenticated;

-- 3) El candidato cuenta que consiguió empleo -------------------------------------------------
create or replace function public.reportar_contratacion(p jsonb)
returns boolean language plpgsql security definer set search_path to 'public' as $f$
declare
  v_anon text := p->>'anon';
  v_vac uuid;
  v_momento text := coalesce(p->>'momento', 'boton');
  v_por text := coalesce(p->>'por_enlace', 'si');
  v_permiso boolean := coalesce(p->>'permiso', '') = 'true';
  v_puesto text := p->>'puesto';
  v_empresa text := p->>'empresa';
  v_area text;
  v_prov text;
  v_emp_id uuid;
  v_apl timestamptz;
begin
  if v_anon is null or v_anon !~ '^[a-z0-9]{16,40}$' then return false; end if;
  if v_momento not in ('seguimiento', 'boton', 'baja_alerta') then v_momento := 'boton'; end if;
  if v_por not in ('si', 'no', 'nose') then v_por := 'nose'; end if;
  -- Frenos: 5 por navegador al mes y 150 al día en total.
  if (select count(*) from contrataciones where anon = v_anon and created_at > now() - interval '30 days') >= 5 then return false; end if;
  if (select count(*) from contrataciones where fuente = 'candidato' and created_at > now() - interval '1 day') >= 150 then return false; end if;
  begin v_vac := nullif(p->>'vacante_id', '')::uuid; exception when others then v_vac := null; end;
  begin v_apl := nullif(p->>'aplico_at', '')::timestamptz; exception when others then v_apl := null; end;
  if v_apl is not null and (v_apl > now() or v_apl < now() - interval '2 years') then v_apl := null; end if;
  if v_vac is not null then
    select x.titulo, coalesce(nullif(vacante_empresa(x.etiquetas), ''), nullif(x.empresa, ''), e.nombre), x.area, x.provincia, case when has_role(x.owner_id, 'admin'::app_role) then null else x.empresa_id end as empresa_id
      into v_puesto, v_empresa, v_area, v_prov, v_emp_id
      from vacantes x left join empresas e on e.id = x.empresa_id where x.id = v_vac;
    if not found then
      v_vac := null; v_puesto := p->>'puesto'; v_empresa := p->>'empresa';
    else
      v_por := 'si';
    end if;
  end if;
  if v_vac is null and length(trim(coalesce(v_puesto, '') || coalesce(v_empresa, ''))) < 2 then return false; end if;

  insert into contrataciones as c (fuente, momento, por_enlace, vacante_id, empresa_id, puesto, empresa, area, provincia, aplico_at,
                                   nombre, contacto, permiso_historia, comentario, candidato_id, anon)
  values ('candidato', v_momento, v_por, v_vac, v_emp_id,
          nullif(left(trim(coalesce(v_puesto, '')), 160), ''),
          nullif(left(trim(coalesce(v_empresa, '')), 160), ''),
          v_area, v_prov, v_apl,
          nullif(left(trim(coalesce(p->>'nombre', '')), 80), ''),
          nullif(left(trim(coalesce(p->>'contacto', '')), 120), ''),
          v_permiso,
          nullif(left(trim(coalesce(p->>'comentario', '')), 600), ''),
          auth.uid(), v_anon)
  on conflict (vacante_id, anon) where fuente = 'candidato' and vacante_id is not null
  do update set nombre = coalesce(excluded.nombre, c.nombre), contacto = coalesce(excluded.contacto, c.contacto),
                permiso_historia = excluded.permiso_historia, comentario = coalesce(excluded.comentario, c.comentario);

  if v_vac is not null then
    insert into resultados_aplicacion as r (vacante_id, anon, resultado, dias)
    values (v_vac, v_anon, 'contratado', case when v_apl is not null then extract(day from now() - v_apl)::int end)
    on conflict (vacante_id, anon) do update set resultado = 'contratado', updated_at = now();
  end if;
  return true;
end $f$;
revoke all on function public.reportar_contratacion(jsonb) from public;
grant execute on function public.reportar_contratacion(jsonb) to anon, authenticated;

-- 4) Por qué se dan de baja de las alertas -----------------------------------------------------
alter table public.alertas add column if not exists baja_motivo text;
alter table public.alertas add column if not exists baja_at timestamptz;

create or replace function public.baja_motivo(p_token text, p_motivo text)
returns boolean language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  if p_motivo not in ('empleo', 'muchos_correos', 'no_me_sirven', 'otro') then return false; end if;
  update alertas set baja_motivo = p_motivo, baja_at = now()
   where token = p_token and not activa and baja_motivo is null;
  get diagnostics n = row_count;
  return n > 0;
end $f$;
revoke all on function public.baja_motivo(text, text) from public;
grant execute on function public.baja_motivo(text, text) to anon, authenticated;

-- 5) La empresa pasa a alguien a «contratado» en su panel --------------------------------------
create or replace function privado.contratacion_por_etapa() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
declare v record;
begin
  if new.etapa = 'contratado' and old.etapa is distinct from 'contratado' then
    select x.titulo, coalesce(nullif(vacante_empresa(x.etiquetas), ''), nullif(x.empresa, ''), e.nombre) as empresa, x.area, x.provincia, case when has_role(x.owner_id, 'admin'::app_role) then null else x.empresa_id end as empresa_id
      into v from vacantes x left join empresas e on e.id = x.empresa_id where x.id = new.vacante_id;
    insert into contrataciones (fuente, momento, por_enlace, vacante_id, aplicacion_id, empresa_id, puesto, empresa, area, provincia,
                                aplico_at, nombre, contacto, candidato_id)
    values ('empresa', 'etapa', 'si', new.vacante_id, new.id, v.empresa_id, v.titulo, v.empresa, v.area, v.provincia,
            new.created_at, new.nombre, new.contacto, new.candidato_id)
    on conflict (aplicacion_id) do nothing;
  elsif old.etapa = 'contratado' and new.etapa is distinct from 'contratado' then
    -- La empresa se devolvió: ya no cuenta.
    delete from contrataciones where aplicacion_id = new.id and momento = 'etapa';
  end if;
  return new;
end $f$;
drop trigger if exists contratacion_por_etapa on public.aplicaciones;
create trigger contratacion_por_etapa after update of etapa on public.aplicaciones
  for each row execute function privado.contratacion_por_etapa();

-- 6) La empresa cierra una vacante: ¿cubrió el puesto? -----------------------------------------
create table if not exists public.cierres_vacante (
  vacante_id uuid primary key references public.vacantes(id) on delete cascade,
  resultado text not null check (resultado in ('enlace', 'otra_via', 'no_cubierta')),
  cuantos smallint not null default 1,
  por uuid,
  created_at timestamptz not null default now()
);
alter table public.cierres_vacante enable row level security;
revoke all on public.cierres_vacante from anon, authenticated;

create or replace function public.cierre_vacante(p_vacante uuid, p_resultado text, p_cuantos integer)
returns boolean language plpgsql security definer set search_path to 'public' as $f$
declare
  v record;
  n int := least(greatest(coalesce(p_cuantos, 1), 1), 50);
  ya int;
begin
  if auth.uid() is null or p_resultado not in ('enlace', 'otra_via', 'no_cubierta') then return false; end if;
  select x.id, x.titulo, coalesce(nullif(vacante_empresa(x.etiquetas), ''), nullif(x.empresa, ''), e.nombre) as empresa, x.area, x.provincia, case when has_role(x.owner_id, 'admin'::app_role) then null else x.empresa_id end as empresa_id, x.owner_id
    into v from vacantes x left join empresas e on e.id = x.empresa_id where x.id = p_vacante;
  if not found then return false; end if;
  -- «is not true»: si la persona no tiene empresa, mi_dueno() es nulo y la comparación también.
  if (v.owner_id = mi_dueno() or has_role(auth.uid(), 'admin'::app_role)) is not true then return false; end if;

  insert into cierres_vacante as c (vacante_id, resultado, cuantos, por) values (p_vacante, p_resultado, n, auth.uid())
  on conflict (vacante_id) do update set resultado = excluded.resultado, cuantos = excluded.cuantos, por = excluded.por, created_at = now();

  -- Las que ya marcó una por una en «contratado» no se cuentan dos veces.
  select count(*) into ya from contrataciones where vacante_id = p_vacante and momento = 'etapa';
  if p_resultado = 'enlace' and n > ya then
    insert into contrataciones as k (fuente, momento, por_enlace, vacante_id, empresa_id, puesto, empresa, area, provincia, cuantos)
    values ('empresa', 'cierre', 'si', p_vacante, v.empresa_id, v.titulo, v.empresa, v.area, v.provincia, n - ya)
    on conflict (vacante_id) where momento = 'cierre' do update set cuantos = excluded.cuantos, created_at = now();
  else
    delete from contrataciones where vacante_id = p_vacante and momento = 'cierre';
  end if;
  return true;
end $f$;
revoke all on function public.cierre_vacante(uuid, text, integer) from public, anon;
grant execute on function public.cierre_vacante(uuid, text, integer) to authenticated;

-- 7) Resumen para el panel (solo administradoras) ----------------------------------------------
create or replace function public.contrataciones_resumen_admin()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  return jsonb_build_object(
    'resultados', coalesce((select jsonb_object_agg(resultado, n) from (select resultado, count(*) n from resultados_aplicacion group by 1) t), '{}'::jsonb),
    'cierres', coalesce((select jsonb_object_agg(resultado, n) from (select resultado, count(*) n from cierres_vacante group by 1) t), '{}'::jsonb),
    'bajas', coalesce((select jsonb_object_agg(baja_motivo, n) from (select baja_motivo, count(*) n from alertas where baja_motivo is not null group by 1) t), '{}'::jsonb),
    'aplicaciones', (select count(*) from aplicaciones),
    'sin_ver', (select count(*) from contrataciones where not vista)
  );
end $f$;
revoke all on function public.contrataciones_resumen_admin() from public, anon;
grant execute on function public.contrataciones_resumen_admin() to authenticated;
