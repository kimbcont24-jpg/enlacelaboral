-- Encuestas breves a candidatos · «Pregunta de la semana» (13 dic 2026).
-- Pedido de Kim: preguntas rápidas y fáciles (empresa soñada, mejor entrevista…) sin nombres confidenciales.
-- Reglas:
--  · Anónimas: solo un id al azar del navegador (anon). Un voto por persona y pregunta (puede cambiarlo).
--  · Se ven los resultados al votar, nunca antes.
--  · En preguntas de empresa: si el nombre coincide con una empresa conocida cuenta al instante;
--    si no, queda «pendiente» hasta que Kim lo apruebe en /admin → Encuestas. Nunca nombres de personas.
--  · Se rechaza texto con correos, teléfonos o enlaces. No envía correos.

-- Normaliza nombres para comparar («Banco Popular, S.A.» = «banco popular»).
create or replace function public.enc_norm(t text)
returns text language sql immutable set search_path to 'public' as $f$
  select trim(regexp_replace(regexp_replace(regexp_replace(
    translate(lower(coalesce(t, '')), 'áéíóúüñàèìòùâêîôûäëïöç', 'aeiouunaeiouaeiouaeioc'),
    '[^a-z0-9 ]', ' ', 'g'),
    '\m(s ?r ?l|s ?a ?s|s ?a|inc|ltd|llc|corp|eirl)\M', ' ', 'g'), '\s+', ' ', 'g'))
$f$;

create table if not exists public.encuestas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  pregunta text not null check (length(pregunta) between 5 and 160),
  ayuda text,
  tipo text not null default 'opciones' check (tipo in ('opciones', 'empresa')),
  opciones jsonb not null default '[]'::jsonb,
  activa boolean not null default false,
  orden integer not null default 100,
  minimo integer not null default 20
);

create table if not exists public.encuesta_respuestas (
  encuesta_id uuid not null references public.encuestas(id) on delete cascade,
  anon text not null,
  respuesta text not null,
  clave text not null,
  estado text not null default 'ok' check (estado in ('ok', 'pendiente', 'rechazada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (encuesta_id, anon)
);
create index if not exists encuesta_respuestas_clave on public.encuesta_respuestas (encuesta_id, estado, clave);
create index if not exists encuesta_respuestas_fecha on public.encuesta_respuestas (created_at desc);

-- Empresas que Kim aprobó a mano (además de las que salen de las vacantes y las cuentas).
create table if not exists public.encuesta_empresas_base (
  clave text primary key,
  nombre text not null
);

alter table public.encuestas enable row level security;
alter table public.encuesta_respuestas enable row level security;
alter table public.encuesta_empresas_base enable row level security;
revoke all on public.encuestas, public.encuesta_respuestas, public.encuesta_empresas_base from anon;
grant select, insert, update, delete on public.encuestas, public.encuesta_respuestas, public.encuesta_empresas_base to authenticated;
drop policy if exists encuestas_admin on public.encuestas;
create policy encuestas_admin on public.encuestas for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
drop policy if exists encuesta_respuestas_admin on public.encuesta_respuestas;
create policy encuesta_respuestas_admin on public.encuesta_respuestas for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
drop policy if exists encuesta_empresas_base_admin on public.encuesta_empresas_base;
create policy encuesta_empresas_base_admin on public.encuesta_empresas_base for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));

-- Empresas conocidas: aprobadas a mano + cuentas de empresa + empresas de vacantes publicadas (sin «confidencial»).
create or replace function public.enc_empresas_conocidas()
returns table (clave text, nombre text) language sql stable security definer set search_path to 'public' as $f$
  with todas as (
    select b.nombre, 1 as prioridad, 0::bigint as n from encuesta_empresas_base b
    union all
    select e.nombre, 2, 0 from empresas e where coalesce(e.nombre, '') <> ''
    union all
    select coalesce(nullif(vacante_empresa(v.etiquetas), ''), v.empresa), 3, count(*) from vacantes v
      where v.estado = 'publicada' group by 1
  )
  select distinct on (enc_norm(nombre)) enc_norm(nombre), nombre
  from todas
  where nombre is not null and length(enc_norm(nombre)) >= 2
    and nombre !~* '(confidencial|^empresa$|^\W*$|^…)'
  order by enc_norm(nombre), prioridad, n desc
$f$;
revoke all on function public.enc_empresas_conocidas() from public, anon, authenticated;

-- Resultado de una encuesta (solo respuestas aprobadas).
create or replace function public.enc_resultado(p_id uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  with r as (
    select (array_agg(respuesta order by created_at))[1] as t, count(*) as n
    from encuesta_respuestas where encuesta_id = p_id and estado = 'ok' group by clave
  ), e as (select tipo, opciones from encuestas where id = p_id)
  select jsonb_build_object(
    'total', coalesce((select sum(n) from r), 0),
    'items', coalesce((
      case when (select tipo from e) = 'opciones' then
        (select jsonb_agg(jsonb_build_object('t', o.t, 'n', coalesce(r.n, 0)) order by o.i)
           from jsonb_array_elements_text((select opciones from e)) with ordinality o(t, i)
           left join r on enc_norm(r.t) = enc_norm(o.t))
      else
        (select jsonb_agg(jsonb_build_object('t', t, 'n', n) order by n desc, t)
           from (select t, n from r order by n desc, t limit 8) x)
      end), '[]'::jsonb))
$f$;
revoke all on function public.enc_resultado(uuid) from public, anon, authenticated;

-- Preguntas activas para este navegador. Los resultados solo llegan si ya respondió.
create or replace function public.encuestas_publicas(p_anon text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_ok boolean := p_anon ~ '^[a-z0-9]{16,40}$';
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', e.id, 'pregunta', e.pregunta, 'ayuda', e.ayuda, 'tipo', e.tipo, 'opciones', e.opciones,
      'mia', r.respuesta, 'mia_estado', r.estado,
      'resultado', case when r.respuesta is not null then enc_resultado(e.id) end
    ) order by e.orden, e.created_at)
    from encuestas e
    left join encuesta_respuestas r on r.encuesta_id = e.id and v_ok and r.anon = p_anon
    where e.activa), '[]'::jsonb);
end $f$;
revoke all on function public.encuestas_publicas(text) from public;
grant execute on function public.encuestas_publicas(text) to anon, authenticated;

-- Sugerencias mientras escribe el nombre de la empresa.
create or replace function public.encuesta_empresas(p_q text)
returns setof text language sql stable security definer set search_path to 'public' as $f$
  select nombre from enc_empresas_conocidas()
  where length(enc_norm(p_q)) >= 2 and clave like '%' || enc_norm(p_q) || '%'
  order by (clave like enc_norm(p_q) || '%') desc, length(nombre)
  limit 8
$f$;
revoke all on function public.encuesta_empresas(text) from public;
grant execute on function public.encuesta_empresas(text) to anon, authenticated;

-- Guardar (o cambiar) la respuesta. Devuelve {ok, estado, resultado} o {ok:false, motivo}.
create or replace function public.encuesta_responder(p_anon text, p_id uuid, p_respuesta text)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare
  e encuestas%rowtype;
  v_txt text := left(trim(regexp_replace(coalesce(p_respuesta, ''), '\s+', ' ', 'g')), 80);
  v_clave text := enc_norm(v_txt);
  v_nombre text;
  v_estado text := 'ok';
begin
  if p_anon is null or p_anon !~ '^[a-z0-9]{16,40}$' then return jsonb_build_object('ok', false, 'motivo', 'navegador'); end if;
  select * into e from encuestas where id = p_id and activa;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'cerrada'); end if;
  if length(v_clave) < 2 then return jsonb_build_object('ok', false, 'motivo', 'vacia'); end if;

  if e.tipo = 'opciones' then
    select o into v_nombre from jsonb_array_elements_text(e.opciones) o where enc_norm(o) = v_clave limit 1;
    if v_nombre is null then return jsonb_build_object('ok', false, 'motivo', 'opcion'); end if;
  else
    -- Nada de correos, teléfonos ni enlaces.
    if v_txt ~ '@' or v_txt ~* '(https?:|www\.|\.com\M)' or v_txt ~ '\d{6,}' or v_txt ~ '\d{3}[- .]\d{3}[- .]\d{4}' then
      return jsonb_build_object('ok', false, 'motivo', 'datos');
    end if;
    select nombre into v_nombre from enc_empresas_conocidas() k where k.clave = v_clave limit 1;
    if v_nombre is null then
      v_nombre := v_txt;
      v_estado := 'pendiente';
      -- Freno: 400 nombres nuevos al día en total (y 30 respuestas al día por navegador, abajo).
      if (select count(*) from encuesta_respuestas where estado = 'pendiente' and created_at > now() - interval '1 day') >= 400 then
        return jsonb_build_object('ok', false, 'motivo', 'limite');
      end if;
    end if;
  end if;
  if (select count(*) from encuesta_respuestas where anon = p_anon and updated_at > now() - interval '1 day') >= 30 then
    return jsonb_build_object('ok', false, 'motivo', 'limite');
  end if;

  insert into encuesta_respuestas as r (encuesta_id, anon, respuesta, clave, estado)
  values (p_id, p_anon, v_nombre, v_clave, v_estado)
  on conflict (encuesta_id, anon) do update
    set respuesta = excluded.respuesta, clave = excluded.clave, estado = excluded.estado, updated_at = now();

  return jsonb_build_object('ok', true, 'estado', v_estado, 'mia', v_nombre, 'resultado', enc_resultado(p_id));
end $f$;
revoke all on function public.encuesta_responder(text, uuid, text) from public;
grant execute on function public.encuesta_responder(text, uuid, text) to anon, authenticated;

-- Panel: resumen de todas las encuestas con sus resultados y los nombres por revisar.
create or replace function public.encuestas_admin()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', e.id, 'pregunta', e.pregunta, 'ayuda', e.ayuda, 'tipo', e.tipo, 'opciones', e.opciones,
      'activa', e.activa, 'orden', e.orden, 'minimo', e.minimo, 'created_at', e.created_at,
      'resultado', enc_resultado(e.id),
      'semana', (select count(*) from encuesta_respuestas r where r.encuesta_id = e.id and r.created_at > now() - interval '7 days'),
      'pendientes', coalesce((
        select jsonb_agg(jsonb_build_object('clave', clave, 't', t, 'n', n) order by n desc)
        from (select clave, (array_agg(respuesta order by created_at))[1] t, count(*) n
              from encuesta_respuestas r where r.encuesta_id = e.id and r.estado = 'pendiente' group by clave) p), '[]'::jsonb)
    ) order by e.activa desc, e.orden, e.created_at)
    from encuestas e), '[]'::jsonb);
end $f$;
revoke all on function public.encuestas_admin() from public, anon;
grant execute on function public.encuestas_admin() to authenticated;

-- Panel: aprobar (con el nombre bien escrito) o rechazar un nombre nuevo. Aprobar lo agrega a la lista conocida.
create or replace function public.encuesta_moderar(p_encuesta uuid, p_clave text, p_aprobar boolean, p_nombre text)
returns integer language plpgsql security definer set search_path to 'public' as $f$
declare v_nombre text := nullif(left(trim(coalesce(p_nombre, '')), 80), ''); v_clave text; v_n integer;
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  if p_aprobar then
    v_nombre := coalesce(v_nombre, (select respuesta from encuesta_respuestas where encuesta_id = p_encuesta and clave = p_clave limit 1));
    v_clave := enc_norm(v_nombre);
    -- Si el nombre corregido ya existe como empresa conocida, se usa ese.
    v_nombre := coalesce((select k.nombre from enc_empresas_conocidas() k where k.clave = v_clave limit 1), v_nombre);
    insert into encuesta_empresas_base (clave, nombre) values (v_clave, v_nombre) on conflict (clave) do nothing;
    update encuesta_respuestas set estado = 'ok', respuesta = v_nombre, clave = v_clave, updated_at = now()
      where clave = p_clave and estado = 'pendiente';
  else
    update encuesta_respuestas set estado = 'rechazada', updated_at = now()
      where encuesta_id = p_encuesta and clave = p_clave and estado = 'pendiente';
  end if;
  get diagnostics v_n = row_count;
  return v_n;
end $f$;
revoke all on function public.encuesta_moderar(uuid, text, boolean, text) from public, anon;
grant execute on function public.encuesta_moderar(uuid, text, boolean, text) to authenticated;

-- Empresas muy conocidas de RD para que cuenten al instante aunque no tengan vacantes publicadas.
insert into public.encuesta_empresas_base (clave, nombre)
select enc_norm(n), n from unnest(array[
  'Banco Popular Dominicano', 'Banreservas', 'Banco BHD', 'Scotiabank', 'Banco Santa Cruz', 'Banco Promerica', 'Banco Caribe', 'Banesco',
  'Asociación Popular de Ahorros y Préstamos', 'Asociación Cibao', 'AFP Popular', 'AFP Siembra', 'Seguros Universal', 'Humano Seguros', 'Mapfre Salud ARS', 'ARS Palic',
  'Claro', 'Altice', 'Viva', 'Cervecería Nacional Dominicana', 'Brugal', 'Barceló Bávaro', 'Grupo Rica', 'Induveca', 'Mercasid', 'Grupo SID', 'Grupo Ramos', 'La Sirena',
  'Supermercados Nacional', 'Jumbo', 'Supermercados Bravo', 'PriceSmart', 'Plaza Lama', 'CCN (Centro Cuesta Nacional)', 'Grupo Puntacana', 'Iberostar', 'Barceló Hotels', 'Hard Rock Hotel Punta Cana',
  'Grupo Universal', 'Coca-Cola', 'Nestlé', 'Unilever', 'Procter & Gamble', 'Grupo Vicini', 'Cementos Cibao', 'Cemex', 'Barrick Pueblo Viejo', 'Edesur', 'Edenorte', 'Edeeste',
  'AES Dominicana', 'EGE Haina', 'Grupo Viamar', 'Mercedes-Benz (Autozama)', 'Banco Central de la República Dominicana', 'Google', 'Microsoft', 'Amazon', 'Apple', 'Meta',
  'Teleperformance', 'Konecta', 'Sitel (Foundever)', 'Hospital General Plaza de la Salud', 'CEDIMAT', 'Centro Médico Real', 'Hospiten', 'Pontificia Universidad Católica Madre y Maestra (PUCMM)', 'INTEC', 'UNPHU',
  'Ministerio de Educación (MINERD)', 'Aeropuertos Dominicanos Siglo XXI (Aerodom)', 'DHL', 'FedEx', 'Delta Comercial', 'Grupo Bonanza', 'Farmacia Carol', 'Farmacias Los Hidalgos', 'Pollo Rey', 'Helados Bon',
  'Burger King', 'McDonald''s', 'KFC', 'Starbucks', 'Pizza Hut', 'Ferretería Americana', 'Ochoa', 'Grupo Corripio', 'Listín Diario', 'Medtronic', 'Baxter', 'Eaton', 'Hanes Brands', 'Fersan'
]) n
on conflict (clave) do nothing;

-- Preguntas iniciales: 4 activas y el resto guardadas para ir rotando desde el panel.
insert into public.encuestas (pregunta, ayuda, tipo, opciones, activa, orden)
select * from (values
  ('¿En qué empresa de RD sueñas trabajar?', 'Escribe solo el nombre de la empresa.', 'empresa', '[]'::jsonb, true, 1),
  ('¿Dónde te hicieron la mejor entrevista de tu vida?', 'Solo el nombre de la empresa. No pongas nombres de personas.', 'empresa', '[]'::jsonb, true, 2),
  ('¿Qué es lo que más te hace aplicar a una vacante?', null, 'opciones', '["Que diga el salario","El horario","Que quede cerca","Los beneficios","Poder crecer ahí"]'::jsonb, true, 3),
  ('¿Aplicarías a una vacante que no dice el salario?', null, 'opciones', '["Sí, igual aplico","Depende del puesto","No, la paso de largo"]'::jsonb, true, 4),
  ('¿Cuánto tiempo llevas buscando empleo?', null, 'opciones', '["Menos de 1 mes","De 1 a 3 meses","De 3 a 6 meses","Más de 6 meses","Tengo empleo, busco algo mejor"]'::jsonb, false, 5),
  ('¿Cómo has conseguido tus empleos?', null, 'opciones', '["Por un referido o conocido","Por redes sociales","Por portales de empleo","En ferias de empleo","Llevando el CV en persona"]'::jsonb, false, 6),
  ('¿Cómo prefieres trabajar?', null, 'opciones', '["Presencial","Híbrido","Remoto","Me da igual"]'::jsonb, false, 7),
  ('¿Qué te haría rechazar una oferta?', null, 'opciones', '["Salario bajo","Horario muy largo","Queda lejos de casa","Mal trato en la entrevista","Malas referencias de la empresa"]'::jsonb, false, 8),
  ('¿Qué quieres aprender en 2027?', null, 'opciones', '["Inteligencia artificial","Inglés","Excel y datos","Ventas","Liderazgo"]'::jsonb, false, 9),
  ('¿Cuántas veces has aplicado sin recibir respuesta?', null, 'opciones', '["Nunca","De 1 a 5","De 6 a 20","Más de 20","Ya perdí la cuenta"]'::jsonb, false, 10),
  ('¿Qué empresa te respondió más rápido después de aplicar?', 'Solo el nombre de la empresa.', 'empresa', '[]'::jsonb, false, 11)
) v(pregunta, ayuda, tipo, opciones, activa, orden)
where not exists (select 1 from public.encuestas);
