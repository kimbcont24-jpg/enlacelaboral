-- Conteo anónimo de Nexa (22 dic 2026). PENDIENTE de aplicar: va junto con la publicación de la rama nexa-guia.
-- Solo agrega cosas nuevas; no toca ninguna tabla que ya exista.
create table if not exists public.nexa_uso (
  dia date not null default (now() at time zone 'America/Santo_Domingo')::date,
  que text not null, movil boolean not null default false, n integer not null default 1,
  primary key (dia, que, movil)
);
create table if not exists public.nexa_preguntas (
  dia date not null default (now() at time zone 'America/Santo_Domingo')::date,
  frase text not null, n integer not null default 1,
  primary key (dia, frase)
);
alter table public.nexa_uso enable row level security;
alter table public.nexa_preguntas enable row level security;
revoke all on public.nexa_uso, public.nexa_preguntas from anon, authenticated;

create or replace function public.nexa_contar(p_que text, p_frase text default '', p_movil boolean default false) returns void
language plpgsql security definer set search_path to '' as $f$
declare hoy date := (now() at time zone 'America/Santo_Domingo')::date; f text := lower(left(regexp_replace(trim(coalesce(p_frase, '')), '\s+', ' ', 'g'), 80));
begin
  if p_que is null or p_que not in ('abrio','busco','encontro','sin_vacantes','neto','oferta','derechos','practica','practica_fin','vacante','cv','voz','guia','aplicar','ver_todas','no_supo') then return; end if;
  insert into public.nexa_uso as u (que, movil) values (p_que, coalesce(p_movil, false))
  on conflict (dia, que, movil) do update set n = u.n + 1 where u.n < 50000;
  if p_que = 'no_supo' and length(f) >= 4 and f !~ '[0-9]{4,}|@|https?:|www\.' and (select count(*) from public.nexa_preguntas where dia = hoy) < 500 then
    insert into public.nexa_preguntas as q (frase) values (f) on conflict (dia, frase) do update set n = least(q.n + 1, 10000);
  end if;
end $f$;

create or replace function public.nexa_numeros(p_dias integer default 30) returns jsonb
language plpgsql stable security definer set search_path to '' as $f$
declare hoy date := (now() at time zone 'America/Santo_Domingo')::date; d int := greatest(1, least(coalesce(p_dias, 30), 365));
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;
  return jsonb_build_object(
    'desde', (select min(dia) from public.nexa_uso),
    'usos', (select coalesce(jsonb_object_agg(que, n), '{}'::jsonb) from (select que, sum(n) n from public.nexa_uso where dia > hoy - d group by que) x),
    'antes', (select coalesce(jsonb_object_agg(que, n), '{}'::jsonb) from (select que, sum(n) n from public.nexa_uso where dia > hoy - d * 2 and dia <= hoy - d group by que) x),
    'movil', (select coalesce(sum(n), 0) from public.nexa_uso where dia > hoy - d and movil and que = 'abrio'),
    'preguntas', (select coalesce(jsonb_agg(jsonb_build_object('frase', frase, 'n', n) order by n desc, frase), '[]'::jsonb) from (select frase, sum(n) n from public.nexa_preguntas where dia > hoy - d group by frase order by 2 desc, 1 limit 40) x),
    'serie', (select coalesce(jsonb_agg(jsonb_build_object('dia', g.x::date, 'abrio', coalesce((select sum(n) from public.nexa_uso where dia = g.x::date and que = 'abrio'), 0), 'busco', coalesce((select sum(n) from public.nexa_uso where dia = g.x::date and que = 'busco'), 0)) order by g.x), '[]'::jsonb) from generate_series(hoy - 13, hoy, interval '1 day') g(x))
  );
end $f$;

revoke all on function public.nexa_contar(text, text, boolean) from public;
revoke all on function public.nexa_numeros(integer) from public, anon;
grant execute on function public.nexa_contar(text, text, boolean) to anon, authenticated;
grant execute on function public.nexa_numeros(integer) to authenticated;

-- Las frases se borran a los 60 días.
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'limpiar-nexa';
    perform cron.schedule('limpiar-nexa', '23 9 * * 0', $c$ delete from public.nexa_preguntas where dia < (now() at time zone 'America/Santo_Domingo')::date - 60 $c$);
  end if;
end $$;
