-- Avisos a reclutadores (9 dic 2026).
-- Cada vacante cargada desde una publicación de LinkedIn crea sola un «aviso» para quien la publicó
-- (agrupado por persona y día). Kim lo envía con un toque desde Admin → Crecer → Avisos a reclutadores:
-- comentario (como la página), mensaje privado o nota de conexión. LinkedIn no permite que un robot
-- comente o escriba, así que el último clic es de Kim; todo lo demás es automático.
-- El reclutador llega a /tu-vacante/<codigo>: ve su vacante, sigue la página, publica gratis o reclama su empresa.
-- Se mide: vio la página, tocó seguir/publicar/reclamar, se registró, publicó directo, reclamó el perfil.

create table if not exists public.avisos_reclutadores (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default substr(md5(random()::text || clock_timestamp()::text), 1, 7),
  autor text not null,
  autor_key text not null,
  autor_url text,
  empresa text,
  vacantes uuid[] not null default '{}',
  dia date not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','comentado','mensaje','descartado')),
  canales text[] not null default '{}',
  avisado_at timestamptz,
  seguimiento_at timestamptz,
  siguio boolean not null default false,
  post_url text,
  notas text,
  created_at timestamptz not null default now(),
  unique (autor_key, dia)
);
alter table public.avisos_reclutadores enable row level security;
revoke all on public.avisos_reclutadores from anon, authenticated;

create table if not exists public.avisos_eventos (
  id bigint generated always as identity primary key,
  aviso_id uuid not null references public.avisos_reclutadores(id) on delete cascade,
  tipo text not null check (tipo in ('vista','vacante','seguir','publicar','reclamar','retirar')),
  at timestamptz not null default now()
);
create index if not exists avisos_eventos_aviso on public.avisos_eventos(aviso_id, tipo);
alter table public.avisos_eventos enable row level security;
revoke all on public.avisos_eventos from anon, authenticated;

-- Normaliza un nombre: minúsculas, sin acentos ni signos.
create or replace function privado.aviso_clave(t text) returns text
language sql immutable set search_path to '' as $f$
  select trim(regexp_replace(lower(translate(coalesce(t,''), 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun')), '[^a-z0-9]+', ' ', 'g'))
$f$;

-- Genera/actualiza los avisos con las vacantes de LinkedIn publicadas en los últimos 3 días.
create or replace function privado.avisos_generar() returns integer
language plpgsql security definer set search_path to '' as $f$
declare n int;
begin
  with base as (
    select v.id, v.created_at,
           (select substr(t, length('m:fuente:Publicación de LinkedIn de ') + 1) from unnest(v.etiquetas) t where t like 'm:fuente:Publicación de LinkedIn de %' limit 1) as autor,
           (select substr(t, length('m:fuente_url:') + 1) from unnest(v.etiquetas) t where t like 'm:fuente_url:%linkedin.com%' limit 1) as url,
           coalesce(nullif(v.empresa, ''), (select substr(t, length('m:empresa:') + 1) from unnest(v.etiquetas) t where t like 'm:empresa:%' limit 1)) as empresa
      from public.vacantes v
     where v.estado = 'publicada' and v.created_at > now() - interval '3 days'
  ), g as (
    select privado.aviso_clave(autor) as k, min(autor) as autor, (created_at at time zone 'America/Santo_Domingo')::date as dia,
           array_agg(id order by created_at) as ids, max(url) as url,
           (array_agg(empresa order by created_at desc))[1] as empresa
      from base where autor is not null and privado.aviso_clave(autor) <> ''
     group by 1, 3
  )
  insert into public.avisos_reclutadores (autor, autor_key, autor_url, empresa, vacantes, dia)
  select autor, k, regexp_replace(url, '#.*$', ''), empresa, ids, dia from g
  on conflict (autor_key, dia) do update
     set vacantes = (select array_agg(distinct x) from unnest(public.avisos_reclutadores.vacantes || excluded.vacantes) x),
         autor_url = coalesce(public.avisos_reclutadores.autor_url, excluded.autor_url),
         empresa = coalesce(excluded.empresa, public.avisos_reclutadores.empresa)
   where not (public.avisos_reclutadores.vacantes @> excluded.vacantes);
  get diagnostics n = row_count;
  return n;
end $f$;

-- Lista para el panel (solo admin): avisos con sus vacantes, lo que hizo el reclutador y su empresa en Enlace.
create or replace function public.avisos_lista(p_dias integer default 14)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare r jsonb; v_admin_emp uuid;
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  select e.id into v_admin_emp from empresas e join user_roles u on u.user_id = e.owner_id and u.role = 'admin' order by e.created_at limit 1;
  select coalesce(jsonb_agg(x order by (x->>'orden')::int, x->>'creado' desc), '[]'::jsonb) into r from (
    select jsonb_build_object(
      'id', a.id, 'codigo', a.codigo, 'autor', a.autor, 'url', a.autor_url, 'post', a.post_url, 'empresa', a.empresa,
      'dia', a.dia, 'estado', a.estado, 'canales', a.canales, 'avisado', a.avisado_at, 'seguimiento', a.seguimiento_at,
      'siguio', a.siguio, 'notas', a.notas, 'creado', a.created_at,
      'orden', case a.estado when 'pendiente' then 0 when 'comentado' then 1 when 'mensaje' then 1 else 2 end,
      'vacantes', (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 't', v.titulo, 'p', v.provincia, 'e', v.estado,
                     'vi', (select coalesce(sum(n), 0) from vacante_vistas w where w.vacante_id = v.id),
                     'ap', (select count(*) from aplicaciones ap where ap.vacante_id = v.id)) order by v.created_at), '[]'::jsonb)
                   from vacantes v where v.id = any(a.vacantes)),
      'ev', (select coalesce(jsonb_object_agg(tipo, n), '{}'::jsonb) from (select tipo, count(*) n from avisos_eventos e where e.aviso_id = a.id group by tipo) q),
      'cuenta', (select jsonb_build_object('id', e.id, 'n', e.nombre, 'ver', e.verificada, 'rec', e.perfil_slug is not null, 'at', e.created_at,
                    'nueva', a.avisado_at is not null and e.created_at > a.avisado_at,
                    'publico', exists (select 1 from vacantes v2 where v2.empresa_id = e.id and v2.created_at > coalesce(a.avisado_at, a.created_at)))
                   from empresas e
                  where e.id <> coalesce(v_admin_emp, '00000000-0000-0000-0000-000000000000'::uuid)
                    and (privado.aviso_clave(e.nombre) = privado.aviso_clave(a.empresa)
                         or (e.contacto_email is not null and split_part(lower(e.contacto_email), '@', 2) in (
                               select split_part(lower(c), '@', 2) from vacantes v3, unnest(v3.correos) c
                                where v3.id = any(a.vacantes) and split_part(lower(c), '@', 2) not in ('gmail.com','hotmail.com','outlook.com','yahoo.com','live.com','icloud.com','outlook.es','hotmail.es','yahoo.es'))))
                  order by e.verificada desc, e.created_at limit 1)
    ) x
    from avisos_reclutadores a
   where a.created_at > now() - make_interval(days => greatest(p_dias, 1))
  ) s;
  return r;
end $f$;
grant execute on function public.avisos_lista(integer) to authenticated;

-- Marcar un aviso (solo admin).
create or replace function public.aviso_marcar(p_id uuid, p_estado text default null, p_canal text default null,
  p_siguio boolean default null, p_notas text default null, p_post text default null, p_seguimiento boolean default false)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  update avisos_reclutadores set
    estado = coalesce(p_estado, estado),
    canales = case when p_canal is null or p_canal = any(canales) then canales else canales || p_canal end,
    avisado_at = case when p_estado in ('comentado','mensaje') and avisado_at is null then now() else avisado_at end,
    seguimiento_at = case when p_seguimiento then now() else seguimiento_at end,
    siguio = coalesce(p_siguio, siguio),
    notas = case when p_notas is null then notas else nullif(left(p_notas, 500), '') end,
    post_url = case when p_post is null then post_url when p_post ~ '^https://(www\.)?linkedin\.com/' then left(p_post, 500) when p_post = '' then null else post_url end
  where id = p_id;
end $f$;
grant execute on function public.aviso_marcar(uuid, text, text, boolean, text, text, boolean) to authenticated;

-- Página pública /tu-vacante/<codigo>: datos mínimos y registra la visita.
create or replace function public.aviso_landing(p_codigo text)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare a avisos_reclutadores; r jsonb;
begin
  select * into a from avisos_reclutadores where codigo = left(p_codigo, 12);
  if not found or a.estado = 'descartado' then return null; end if;
  if not exists (select 1 from avisos_eventos where aviso_id = a.id and tipo = 'vista' and at > now() - interval '10 minutes')
     and (select count(*) from avisos_eventos where aviso_id = a.id) < 500 then
    insert into avisos_eventos (aviso_id, tipo) values (a.id, 'vista');
  end if;
  select jsonb_build_object(
    'nombre', split_part(a.autor, ' ', 1),
    'empresa', case when a.empresa ilike '%confidencial%' then null else a.empresa end,
    'vacantes', (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 't', v.titulo, 'p', v.provincia, 'abierta', v.estado = 'publicada',
                   'vi', (select coalesce(sum(n), 0) from vacante_vistas w where w.vacante_id = v.id)) order by v.created_at), '[]'::jsonb)
                 from vacantes v where v.id = any(a.vacantes))
  ) into r;
  return r;
end $f$;
grant execute on function public.aviso_landing(text) to anon, authenticated;

-- Clics desde la página o desde el enlace del comentario.
create or replace function public.aviso_evento(p_codigo text, p_tipo text)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid;
begin
  if p_tipo not in ('vacante','seguir','publicar','reclamar','retirar') then return; end if;
  select id into v_id from avisos_reclutadores where codigo = left(p_codigo, 12);
  if v_id is null then return; end if;
  if (select count(*) from avisos_eventos where aviso_id = v_id) >= 500 then return; end if;
  if exists (select 1 from avisos_eventos where aviso_id = v_id and tipo = p_tipo and at > now() - interval '2 minutes') then return; end if;
  insert into avisos_eventos (aviso_id, tipo) values (v_id, p_tipo);
end $f$;
grant execute on function public.aviso_evento(text, text) to anon, authenticated;

-- Cada 20 minutos.
select cron.unschedule(jobid) from cron.job where jobname = 'avisos-reclutadores';
select cron.schedule('avisos-reclutadores', '*/20 * * * *', $c$ select privado.avisos_generar() $c$);
select privado.avisos_generar();

-- Número para el aviso del menú (Crecer).
create or replace function public.avisos_pendientes() returns integer
language sql stable security definer set search_path to 'public' as $f$
  select case when public.has_role(auth.uid(), 'admin'::app_role)
    then (select count(*)::int from avisos_reclutadores where estado = 'pendiente' and created_at > now() - interval '21 days') else 0 end
$f$;
grant execute on function public.avisos_pendientes() to authenticated;

-- Saludo en /tu-vacante: primer nombre si es persona; nombre completo si es empresa o inicial («B. Mera Ortiz»).
-- (aplicado en la base junto con la versión final de aviso_landing, que usa privado.aviso_saludo(a.autor, a.empresa) en 'nombre')
create or replace function privado.aviso_saludo(p_autor text, p_empresa text) returns text
language sql immutable set search_path to '' as $f$
  with l as (select trim(regexp_replace(coalesce(p_autor,''), '^(lic|licda|ing|dra?)\.?\s+', '', 'i')) a)
  select case
    when a !~ '\s' or a ~* '[&()]|s\.?r\.?l|\m(grupo|rrhh|empleos?|talents?|solutions|staff|industrias?|publicidad|construcci[oó]n|hotels?|banco|farma)\M'
         or privado.aviso_clave(a) = privado.aviso_clave(p_empresa) then a
    when length(split_part(a, ' ', 1)) <= 2 then a
    else initcap(split_part(a, ' ', 1)) end
  from l
$f$;

-- Enlace corto del comentario: enlacelaboralrd.com/e/<codigo> → la vacante (src/server.ts).
create or replace function public.aviso_destino(p_codigo text)
returns uuid language sql stable security definer set search_path to 'public' as $f$
  select coalesce(
    (select v.id from avisos_reclutadores a join vacantes v on v.id = any(a.vacantes) where a.codigo = left(p_codigo, 12) and v.estado = 'publicada' order by v.created_at limit 1),
    (select v.id from avisos_reclutadores a join vacantes v on v.id = any(a.vacantes) where a.codigo = left(p_codigo, 12) order by v.created_at limit 1))
$f$;
grant execute on function public.aviso_destino(text) to anon, authenticated;
