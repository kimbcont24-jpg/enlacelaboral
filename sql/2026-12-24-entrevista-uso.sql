-- Conteo anónimo de /entrevista (24 dic 2026). Solo agrega cosas nuevas; no toca ninguna tabla que ya exista.
create table if not exists public.entrevista_uso (
  dia date not null default (now() at time zone 'America/Santo_Domingo')::date,
  paso text not null, rol text not null default '', movil boolean not null default false, n integer not null default 1,
  primary key (dia, paso, rol, movil)
);
alter table public.entrevista_uso enable row level security;
revoke all on public.entrevista_uso from anon, authenticated;

create or replace function public.entrevista_contar(p_paso text, p_rol text default '', p_movil boolean default false) returns void
language plpgsql security definer set search_path to '' as $f$
begin
  if p_paso is null or p_paso not in ('entro','puesto','practico','respondio','termino','copio','salario','respiro','ayuda') then return; end if;
  if coalesce(p_rol, '') not in ('','cliente','caja','ventas','almacen','admin','contabilidad','chofer','turismo','tecnologia','produccion','primer','rrhh','salud','educacion','marketing','mantenimiento','ingenieria','seguridad','limpieza') then return; end if;
  insert into public.entrevista_uso as u (paso, rol, movil) values (p_paso, coalesce(p_rol, ''), coalesce(p_movil, false))
  on conflict (dia, paso, rol, movil) do update set n = u.n + 1 where u.n < 20000;
end $f$;

create or replace function public.entrevista_numeros(p_dias integer default 30) returns jsonb
language plpgsql stable security definer set search_path to '' as $f$
declare hoy date := (now() at time zone 'America/Santo_Domingo')::date; d int := greatest(1, least(coalesce(p_dias, 30), 365));
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;
  return jsonb_build_object(
    'desde', (select min(dia) from public.entrevista_uso),
    'pasos', (select coalesce(jsonb_object_agg(paso, n), '{}'::jsonb) from (select paso, sum(n) n from public.entrevista_uso where dia > hoy - d group by paso) q),
    'roles', (select coalesce(jsonb_agg(jsonb_build_object('rol', rol, 'n', n) order by n desc, rol), '[]'::jsonb) from (select rol, sum(n) n from public.entrevista_uso where dia > hoy - d and rol <> '' and paso = 'puesto' group by rol) q)
  );
end $f$;

revoke all on function public.entrevista_contar(text, text, boolean) from public;
revoke all on function public.entrevista_numeros(integer) from public, anon;
grant execute on function public.entrevista_contar(text, text, boolean) to anon, authenticated;
grant execute on function public.entrevista_numeros(integer) to authenticated;
