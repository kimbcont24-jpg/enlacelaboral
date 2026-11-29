-- Lo más buscado esta semana (29 nov 2026).
-- Cuenta las búsquedas por palabra y por día, sin guardar quién buscó (ni IP, ni sesión, ni hora exacta).
-- La portada muestra solo términos que buscaron al menos 3 veces en 7 días: lo raro o personal nunca sale.

create table if not exists privado.busquedas_dia (
  termino text not null,
  dia date not null default (now() at time zone 'America/Santo_Domingo')::date,
  veces integer not null default 1,
  primary key (termino, dia)
);
alter table privado.busquedas_dia enable row level security;

-- Normaliza: minúsculas, sin espacios dobles, 2–40 letras. Descarta lo que parece dato personal (números largos, correos, enlaces).
create or replace function public.registrar_busqueda(p_termino text) returns void
language plpgsql security definer set search_path to 'public' as $f$
declare t text := lower(regexp_replace(trim(coalesce(p_termino, '')), '\s+', ' ', 'g'));
begin
  if length(t) < 2 or length(t) > 40 then return; end if;
  if t ~ '[0-9]{4,}' or t ~ '@' or t ~ '(https?:|www\.|\.com)' then return; end if;
  insert into privado.busquedas_dia (termino) values (t)
  on conflict (termino, dia) do update set veces = least(privado.busquedas_dia.veces + 1, 1000000);
end $f$;

create or replace function public.mas_buscado_semana(p_max int default 6) returns table (termino text, veces bigint)
language sql stable security definer set search_path to 'public' as $f$
  select b.termino, sum(b.veces)::bigint as veces
    from privado.busquedas_dia b
   where b.dia >= (now() at time zone 'America/Santo_Domingo')::date - 6
   group by b.termino
  having sum(b.veces) >= 3
   order by 2 desc, 1
   limit least(greatest(coalesce(p_max, 6), 1), 10)
$f$;

-- Limpieza: más de 60 días no sirve para nada.
create or replace function privado.limpiar_busquedas() returns void language sql security definer as $f$
  delete from privado.busquedas_dia where dia < (now() at time zone 'America/Santo_Domingo')::date - 60
$f$;

revoke all on function public.registrar_busqueda(text) from public;
revoke all on function public.mas_buscado_semana(int) from public;
grant execute on function public.registrar_busqueda(text) to anon, authenticated;
grant execute on function public.mas_buscado_semana(int) to anon, authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'limpiar-busquedas';
    perform cron.schedule('limpiar-busquedas', '17 9 * * 0', 'select privado.limpiar_busquedas()');
  end if;
end $$;
