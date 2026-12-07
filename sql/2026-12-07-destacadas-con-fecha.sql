-- Destacadas con fecha de fin (7 dic 2026)
-- Antes: «destacada» era un sí/no que se quedaba para siempre.
-- Ahora: cada destacada tiene «destacada_hasta». Si alguien la destaca sin fecha, dura 15 días.
-- Un robot cada hora quita el destacado a las que vencieron o ya no están publicadas.

alter table public.vacantes add column if not exists destacada_hasta timestamptz;

create or replace function public.destacada_con_fecha() returns trigger
language plpgsql as $$
begin
  if new.destacada is true and new.destacada_hasta is null then
    new.destacada_hasta := now() + interval '15 days';
  elsif new.destacada is not true then
    new.destacada_hasta := null;
  end if;
  return new;
end $$;

drop trigger if exists trg_destacada_con_fecha on public.vacantes;
create trigger trg_destacada_con_fecha before insert or update of destacada, destacada_hasta on public.vacantes
  for each row execute function public.destacada_con_fecha();

create or replace function public.vencer_destacadas() returns integer
language sql security definer set search_path = public as $$
  with x as (
    update public.vacantes set destacada = false, destacada_hasta = null
    where destacada and (destacada_hasta < now() or estado <> 'publicada')
    returning 1
  ) select count(*)::int from x;
$$;
revoke all on function public.vencer_destacadas() from public, anon, authenticated;

-- Las que ya estaban destacadas: 15 días desde hoy, para que nada cambie de golpe.
update public.vacantes set destacada_hasta = now() + interval '15 days' where destacada and destacada_hasta is null;

select cron.unschedule('vencer-destacadas') where exists (select 1 from cron.job where jobname = 'vencer-destacadas');
select cron.schedule('vencer-destacadas', '7 * * * *', $$select public.vencer_destacadas()$$);
