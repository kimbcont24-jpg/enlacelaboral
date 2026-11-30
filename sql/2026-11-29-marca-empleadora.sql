-- Rastreo de marca empleadora (29 nov 2026).
-- Registra solo cuándo cada empresa llena su marca empleadora (logo, fotos, beneficios, valores,
-- «Cómo es trabajar aquí», «Un día normal», descripción), cuánto completó y cuándo llegó a «marca completa».
-- La tabla vive en el esquema privado: las empresas no pueden ver ni falsear las fechas.
-- Meta de Kim: lanzar el programa de marca empleadora cuando haya 10 empresas con marca completa.

create table if not exists privado.marca_seguimiento (
  empresa_id uuid primary key references public.empresas(id) on delete cascade,
  primera_at timestamptz not null default now(),
  actualizada_at timestamptz not null default now(),
  cambios integer not null default 1,
  puntaje integer not null default 0,
  completa_at timestamptz,
  desde_antes boolean not null default false
);
revoke all on privado.marca_seguimiento from public, anon, authenticated;

-- Puntaje 0–100 (la misma regla está en src/lib/marca-empleadora.ts).
create or replace function privado.puntaje_marca(m jsonb, descripcion text) returns integer
language sql immutable set search_path to 'public' as $f$
  select
      (case when coalesce(m->>'logo','') <> '' then 15 else 0 end)
    + (case when jsonb_array_length(coalesce(m->'fotos','[]'::jsonb)) >= 2 then 20
            when jsonb_array_length(coalesce(m->'fotos','[]'::jsonb)) = 1 then 10 else 0 end)
    + (case when jsonb_array_length(coalesce(m->'beneficios','[]'::jsonb)) >= 3 then 20
            when jsonb_array_length(coalesce(m->'beneficios','[]'::jsonb)) >= 1 then 10 else 0 end)
    + (case when jsonb_array_length(coalesce(m->'valores','[]'::jsonb)) >= 2 then 10 else 0 end)
    + (case when length(coalesce(m->>'cultura','')) >= 60 then 15 else 0 end)
    + (case when length(coalesce(m->>'dia','')) >= 60 then 10 else 0 end)
    + (case when length(trim(coalesce(descripcion,''))) >= 80 then 10 else 0 end)
$f$;

create or replace function privado.rastrear_marca() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
declare p int;
begin
  if tg_op = 'UPDATE' and new.marca is not distinct from old.marca and new.descripcion is not distinct from old.descripcion then
    return new;
  end if;
  p := privado.puntaje_marca(new.marca, new.descripcion);
  -- Solo cuenta lo que la empresa cuenta de sí misma: si no hay nada de marca, no se registra.
  if new.marca is null or new.marca = '{}'::jsonb or p = 0 then
    update privado.marca_seguimiento set puntaje = p, actualizada_at = now() where empresa_id = new.id;
    return new;
  end if;
  insert into privado.marca_seguimiento as s (empresa_id, puntaje, completa_at)
  values (new.id, p, case when p >= 70 then now() end)
  on conflict (empresa_id) do update
     set actualizada_at = now(),
         cambios = s.cambios + 1,
         puntaje = excluded.puntaje,
         completa_at = coalesce(s.completa_at, case when excluded.puntaje >= 70 then now() end);
  return new;
end $f$;

drop trigger if exists rastrear_marca on public.empresas;
create trigger rastrear_marca after insert or update of marca, descripcion on public.empresas
  for each row execute function privado.rastrear_marca();

-- Las que ya tenían marca antes de hoy (CSP Chiller, Neuro STEM Talent…): fecha real desconocida.
insert into privado.marca_seguimiento (empresa_id, primera_at, actualizada_at, cambios, puntaje, completa_at, desde_antes)
select e.id, now(), now(), 1, privado.puntaje_marca(e.marca, e.descripcion),
       case when privado.puntaje_marca(e.marca, e.descripcion) >= 70 then now() end, true
  from public.empresas e
 where e.marca is not null and e.marca <> '{}'::jsonb
   and privado.puntaje_marca(e.marca, e.descripcion) > 0
on conflict (empresa_id) do nothing;

-- Lista para el panel (solo administradoras).
create or replace function public.marca_empleadora_admin()
returns table (empresa_id uuid, primera_at timestamptz, actualizada_at timestamptz, cambios integer, puntaje integer, completa_at timestamptz, desde_antes boolean, propia boolean)
language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  return query
    select s.empresa_id, s.primera_at, s.actualizada_at, s.cambios, s.puntaje, s.completa_at, s.desde_antes,
           has_role(e.owner_id, 'admin'::app_role) as propia
      from privado.marca_seguimiento s join empresas e on e.id = s.empresa_id
     order by s.puntaje desc, s.actualizada_at desc;
end $f$;
revoke all on function public.marca_empleadora_admin() from public, anon;
grant execute on function public.marca_empleadora_admin() to authenticated;
