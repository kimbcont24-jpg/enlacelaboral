-- 28 nov 2026 · Espacios de marcas (Admin → Espacios de marcas).
-- La configuración (marcas, enlaces, interruptores) vive en contenido_sitio, clave `espacios_marcas`.
-- Aquí solo se cuentan vistas y clics por día, marca y espacio. Solo números: ningún dato personal.

create table if not exists public.anuncios_metricas (
  dia date not null default (now() at time zone 'America/Santo_Domingo')::date,
  marca text not null,
  espacio text not null,
  vistas integer not null default 0,
  clics integer not null default 0,
  primary key (dia, marca, espacio)
);
alter table public.anuncios_metricas enable row level security;
revoke all on public.anuncios_metricas from anon, authenticated;

-- Cualquiera (visitante) suma una vista o un clic. No puede leer nada.
create or replace function public.registrar_anuncio(p_marca text, p_espacio text, p_tipo text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_marca is null or p_espacio is null or length(p_marca) > 40 or length(p_espacio) > 40
     or p_marca !~ '^[a-z0-9_-]+$' or p_espacio !~ '^[a-z0-9_-]+$' or p_tipo not in ('vista', 'clic') then
    return;
  end if;
  insert into public.anuncios_metricas as m (marca, espacio, vistas, clics)
  values (p_marca, p_espacio, case when p_tipo = 'vista' then 1 else 0 end, case when p_tipo = 'clic' then 1 else 0 end)
  on conflict (dia, marca, espacio) do update
    set vistas = m.vistas + excluded.vistas, clics = m.clics + excluded.clics;
end $$;
grant execute on function public.registrar_anuncio(text, text, text) to anon, authenticated;

-- Solo la administradora lee el resumen.
create or replace function public.anuncios_resumen(p_dias integer default 30)
returns table (dia date, marca text, espacio text, vistas integer, clics integer)
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  return query select m.dia, m.marca, m.espacio, m.vistas, m.clics from public.anuncios_metricas m
    where m.dia >= (now() at time zone 'America/Santo_Domingo')::date - greatest(1, least(coalesce(p_dias, 30), 365))
    order by m.dia desc;
end $$;
revoke execute on function public.anuncios_resumen(integer) from anon;
grant execute on function public.anuncios_resumen(integer) to authenticated;

notify pgrst, 'reload schema';
