-- Duelo de empresas (16 dic 2026, Kim: «algo IMPACTANTE»).
-- Dos empresas en pantalla: el candidato toca en la que prefiere trabajar. Cada voto mueve una puntuación
-- tipo ajedrez (Elo, K=24) y así se arma el ranking del país. Anónimo (id del navegador), sin nombres de personas.
-- Al votar, la persona ve al momento qué % eligió lo mismo en ese mismo duelo.

create table if not exists public.duelo_empresas (
  id serial primary key,
  nombre text not null unique,
  sector text not null,
  activa boolean not null default true,
  elo double precision not null default 1500,
  duelos integer not null default 0,
  victorias integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.duelo_votos (
  id bigserial primary key,
  anon text not null,
  ganador integer not null references public.duelo_empresas(id) on delete cascade,
  perdedor integer not null references public.duelo_empresas(id) on delete cascade,
  cuenta boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists duelo_votos_par on public.duelo_votos (least(ganador, perdedor), greatest(ganador, perdedor));
create index if not exists duelo_votos_anon on public.duelo_votos (anon, created_at desc);

alter table public.duelo_empresas enable row level security;
alter table public.duelo_votos enable row level security;
revoke all on public.duelo_empresas, public.duelo_votos from anon;
grant select, insert, update, delete on public.duelo_empresas, public.duelo_votos to authenticated;
drop policy if exists duelo_empresas_admin on public.duelo_empresas;
create policy duelo_empresas_admin on public.duelo_empresas for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
drop policy if exists duelo_votos_admin on public.duelo_votos;
create policy duelo_votos_admin on public.duelo_votos for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));

-- Las empresas que juegan.
create or replace function public.duelo_pool()
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'sector', sector, 'duelos', duelos) order by id), '[]'::jsonb)
  from duelo_empresas where activa
$f$;
revoke all on function public.duelo_pool() from public;
grant execute on function public.duelo_pool() to anon, authenticated;

-- Votar. Devuelve qué % eligió lo mismo en ese duelo y la posición de la ganadora en el ranking.
create or replace function public.duelo_votar(p_anon text, p_ganador integer, p_perdedor integer)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare
  g duelo_empresas%rowtype; p duelo_empresas%rowtype;
  v_cuenta boolean := true; v_esp double precision; v_k double precision := 24;
  v_igual bigint; v_par bigint; v_pos bigint;
begin
  if p_anon is null or p_anon !~ '^[a-z0-9]{16,40}$' then return jsonb_build_object('ok', false, 'motivo', 'navegador'); end if;
  if p_ganador = p_perdedor then return jsonb_build_object('ok', false, 'motivo', 'par'); end if;
  if (select count(*) from duelo_votos where anon = p_anon and created_at > now() - interval '1 day') >= 300 then
    return jsonb_build_object('ok', false, 'motivo', 'limite');
  end if;
  select * into g from duelo_empresas where id = p_ganador and activa for update;
  select * into p from duelo_empresas where id = p_perdedor and activa for update;
  if g.id is null or p.id is null then return jsonb_build_object('ok', false, 'motivo', 'par'); end if;

  -- El mismo duelo, votado otra vez por la misma persona en 24 horas, se guarda pero no mueve la puntuación.
  if exists (select 1 from duelo_votos where anon = p_anon and created_at > now() - interval '1 day'
             and least(ganador, perdedor) = least(p_ganador, p_perdedor) and greatest(ganador, perdedor) = greatest(p_ganador, p_perdedor)) then
    v_cuenta := false;
  end if;

  insert into duelo_votos (anon, ganador, perdedor, cuenta) values (p_anon, p_ganador, p_perdedor, v_cuenta);
  if v_cuenta then
    v_esp := 1 / (1 + power(10, (p.elo - g.elo) / 400));
    update duelo_empresas set elo = elo + v_k * (1 - v_esp), duelos = duelos + 1, victorias = victorias + 1 where id = g.id;
    update duelo_empresas set elo = elo - v_k * (1 - v_esp), duelos = duelos + 1 where id = p.id;
  end if;

  select count(*) filter (where ganador = p_ganador), count(*) into v_igual, v_par
  from duelo_votos where cuenta and least(ganador, perdedor) = least(p_ganador, p_perdedor) and greatest(ganador, perdedor) = greatest(p_ganador, p_perdedor);
  select count(*) + 1 into v_pos from duelo_empresas where activa and elo > (select elo from duelo_empresas where id = p_ganador);

  return jsonb_build_object('ok', true, 'igual', v_igual, 'par', v_par, 'posicion', v_pos,
    'pct_victorias', (select round(100.0 * victorias / nullif(duelos, 0)) from duelo_empresas where id = p_ganador));
end $f$;
revoke all on function public.duelo_votar(text, integer, integer) from public;
grant execute on function public.duelo_votar(text, integer, integer) to anon, authenticated;

-- Ranking del país. Se publica cuando hay al menos 100 votos de 8 personas; solo empresas con 8 duelos o más.
create or replace function public.duelo_ranking()
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  with t as (select count(*) filter (where cuenta) as votos, count(distinct anon) as personas from duelo_votos)
  select jsonb_build_object(
    'votos', (select votos from t), 'personas', (select personas from t), 'minimo', 100,
    'listo', (select votos from t) >= 100 and (select personas from t) >= 8,
    'items', case when (select votos from t) >= 100 and (select personas from t) >= 8 then
      (select coalesce(jsonb_agg(jsonb_build_object('nombre', nombre, 'sector', sector, 'puntos', round(elo), 'pct', round(100.0 * victorias / duelos), 'duelos', duelos) order by elo desc), '[]'::jsonb)
       from (select * from duelo_empresas where activa and duelos >= 8 order by elo desc limit 20) x)
      else '[]'::jsonb end)
$f$;
revoke all on function public.duelo_ranking() from public;
grant execute on function public.duelo_ranking() to anon, authenticated;

-- Panel: todas con sus números.
create or replace function public.duelo_admin()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  return jsonb_build_object(
    'votos', (select count(*) filter (where cuenta) from duelo_votos),
    'personas', (select count(distinct anon) from duelo_votos),
    'semana', (select count(*) from duelo_votos where created_at > now() - interval '7 days'),
    'empresas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'sector', sector, 'activa', activa, 'puntos', round(elo), 'duelos', duelos, 'victorias', victorias) order by elo desc), '[]'::jsonb) from duelo_empresas));
end $f$;
revoke all on function public.duelo_admin() from public, anon;
grant execute on function public.duelo_admin() to authenticated;

-- Empresas conocidas de RD, por sector.
insert into public.duelo_empresas (nombre, sector)
select n, s from (values
  ('Banco Popular Dominicano', 'Banca'), ('Banreservas', 'Banca'), ('Banco BHD', 'Banca'), ('Scotiabank', 'Banca'), ('Banco Santa Cruz', 'Banca'),
  ('APAP', 'Banca'), ('Banco Promerica', 'Banca'), ('Banco Caribe', 'Banca'), ('Asociación Cibao', 'Banca'), ('Banco Central', 'Estado'),
  ('Seguros Universal', 'Seguros'), ('Humano Seguros', 'Seguros'), ('AFP Popular', 'Seguros'), ('AFP Siembra', 'Seguros'), ('Mapfre Salud ARS', 'Seguros'),
  ('Claro', 'Telecom'), ('Altice', 'Telecom'), ('Viva', 'Telecom'),
  ('Cervecería Nacional Dominicana', 'Consumo'), ('Brugal', 'Consumo'), ('Grupo Rica', 'Consumo'), ('Induveca', 'Consumo'), ('Mercasid', 'Consumo'),
  ('Grupo SID', 'Consumo'), ('Coca-Cola', 'Consumo'), ('Nestlé', 'Consumo'), ('Unilever', 'Consumo'), ('Helados Bon', 'Consumo'), ('Pollo Rey', 'Consumo'), ('Fersan', 'Consumo'),
  ('Grupo Ramos', 'Comercio'), ('Supermercados Nacional', 'Comercio'), ('Jumbo', 'Comercio'), ('Supermercados Bravo', 'Comercio'), ('PriceSmart', 'Comercio'),
  ('Plaza Lama', 'Comercio'), ('Ferretería Americana', 'Comercio'), ('Ochoa', 'Comercio'), ('Farmacia Carol', 'Comercio'), ('Farmacias Los Hidalgos', 'Comercio'),
  ('Grupo Puntacana', 'Turismo'), ('Barceló Hotels', 'Turismo'), ('Iberostar', 'Turismo'), ('Meliá Hotels International', 'Turismo'),
  ('Hard Rock Hotel Punta Cana', 'Turismo'), ('Impressive Resorts & Spas', 'Turismo'), ('Hyatt', 'Turismo'),
  ('Barrick Pueblo Viejo', 'Energía y minería'), ('AES Dominicana', 'Energía y minería'), ('EGE Haina', 'Energía y minería'), ('Edesur', 'Energía y minería'),
  ('Cemex', 'Industria'), ('Cementos Cibao', 'Industria'), ('Eaton', 'Industria'), ('Medtronic', 'Industria'), ('Baxter', 'Industria'), ('Hanes Brands', 'Industria'),
  ('Teleperformance', 'Servicios'), ('Konecta', 'Servicios'), ('Foundever', 'Servicios'),
  ('Hospital General Plaza de la Salud', 'Salud'), ('CEDIMAT', 'Salud'), ('Centro Médico Real', 'Salud'), ('Hospiten', 'Salud'),
  ('MINERD', 'Estado'), ('Google', 'Tecnología'), ('Microsoft', 'Tecnología'), ('Amazon', 'Tecnología'),
  ('DHL', 'Logística'), ('FedEx', 'Logística'), ('Aerodom', 'Logística'),
  ('Burger King', 'Restaurantes'), ('McDonald''s', 'Restaurantes'), ('KFC', 'Restaurantes'), ('Starbucks', 'Restaurantes'), ('Grupo Corripio', 'Comercio')
) v(n, s)
on conflict (nombre) do nothing;
