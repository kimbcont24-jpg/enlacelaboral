/* Panel de Kim (25 dic 2026): lista negra editable, «Consígueme el correo» y cola de WhatsApp. */

/* ── 1. Lista negra ── */
create or replace function privado.ln_norm(t text) returns text language sql immutable set search_path to '' as $f$
  select ' ' || trim(regexp_replace(privado.sin_tildes(t), '[^a-z0-9]+', ' ', 'g')) || ' ' $f$;

create table if not exists privado.lista_negra (
  id uuid primary key default gen_random_uuid(), nombre text not null, alias text[] not null default '{}',
  donde text not null default 'fuente' check (donde in ('fuente','todo')), motivo text not null default '', activo boolean not null default true,
  bloqueadas int not null default 0, ultima_at timestamptz, creado timestamptz not null default now());
alter table privado.lista_negra enable row level security;
create unique index if not exists lista_negra_nombre on privado.lista_negra (privado.ln_norm(nombre));

insert into privado.lista_negra(nombre, alias, donde, motivo, creado) values
('Recludr', '{}', 'todo', 'Es otra página de empleo', '2026-12-24 12:00-04'),
('Rey Durán', array['reyduran','Rey Bolívar Durán','reybolivarduran'], 'todo', 'Publica para ganar clics', '2026-12-24 12:01-04'),
('Disi Mota', array['Disimota','Dissi Mota','Disy Mota','Dissy Mota','Dissimota'], 'todo', '', '2026-12-25 12:00-04'),
('Jorge Valdez', array['jorgevaldez'], 'fuente', '', '2026-12-25 12:01-04'),
('Tu Empleo RD', array['tuempleord'], 'fuente', '', '2026-12-25 12:02-04'),
('Worki RD', array['workird','Empleo Worki'], 'fuente', '', '2026-12-20 12:00-04'),
('Endris Cuevas', array['endriscuevas'], 'fuente', '', '2026-12-20 12:01-04'),
('Kybalion Empleos', array['kybalionempleos','Kybalion'], 'fuente', '', '2026-12-20 12:02-04')
on conflict do nothing;

/* Palabras completas; un nombre de una sola palabra y 7 letras o más también cuenta pegado a otra («recludrrd»). */
create or replace function privado.ln_toca(p_nombre text, p_alias text[], p_texto text) returns boolean language sql immutable set search_path to '' as $f$
  select exists (select 1 from unnest(coalesce(p_alias,'{}'::text[]) || p_nombre) a(x) cross join lateral (select privado.ln_norm(a.x) n) k
    where length(trim(k.n)) >= 4 and (strpos(p_texto, k.n) > 0 or (length(trim(k.n)) >= 7 and strpos(trim(k.n), ' ') = 0 and strpos(p_texto, trim(k.n)) > 0))) $f$;

create or replace function privado.ln_buscar(p_titulo text, p_empresa text, p_desc text, p_req text[], p_etq text[], p_correos text[]) returns uuid
language sql stable security definer set search_path to '' as $f$
  with t as materialized (select privado.ln_norm(concat_ws(' ', p_empresa, array_to_string(p_etq,' '), array_to_string(p_correos,' '))) fuente,
    privado.ln_norm(concat_ws(' ', p_titulo, p_desc, array_to_string(p_req,' '))) texto)
  select l.id from privado.lista_negra l, t
  where l.activo and (privado.ln_toca(l.nombre, l.alias, t.fuente) or (l.donde = 'todo' and privado.ln_toca(l.nombre, l.alias, t.texto)))
  order by l.creado limit 1 $f$;

create or replace function privado.bloquear_competencia_vacante() returns trigger language plpgsql security definer set search_path to '' as $f$
declare v_id uuid;
begin
  if new.estado not in ('publicada','revision') then return new; end if;
  -- Las que ya estaban publicadas no se tocan solas: las decide Kim desde el panel
  if tg_op = 'UPDATE' and old.estado = 'publicada' then return new; end if;
  v_id := privado.ln_buscar(new.titulo, new.empresa, new.descripcion, new.requisitos, new.etiquetas, new.correos);
  if v_id is null then return new; end if;
  update privado.lista_negra set bloqueadas = bloqueadas + 1, ultima_at = now() where id = v_id;
  if tg_op = 'UPDATE' then new.estado := 'rechazada'; return new; end if;
  if auth.uid() is null then return null; end if;
  raise exception 'No pudimos completar la publicación en este momento. Inténtalo más tarde.' using errcode = 'P0001';
end $f$;

create or replace function privado.lista_negra_texto() returns text language sql stable security definer set search_path to '' as $f$
  select 'Nunca cargar nada de: SISALRIL; ' || coalesce(string_agg(nombre || case when cardinality(alias) > 0 then ' (' || array_to_string(alias, ', ') || ')' else '' end, '; ' order by nombre), '') from privado.lista_negra where activo $f$;

create or replace function privado.ln_publicadas(p_nombre text, p_alias text[], p_donde text) returns setof uuid language sql stable security definer set search_path to '' as $f$
  select v.id from public.vacantes v where v.estado = 'publicada' and (
    privado.ln_toca(p_nombre, p_alias, privado.ln_norm(concat_ws(' ', v.empresa, array_to_string(v.etiquetas,' '), array_to_string(v.correos,' '))))
    or (p_donde = 'todo' and privado.ln_toca(p_nombre, p_alias, privado.ln_norm(concat_ws(' ', v.titulo, v.descripcion, array_to_string(v.requisitos,' ')))))) $f$;

create or replace function public.lista_negra_ver() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  perform privado.solo_admin();
  return (with t as materialized (select v.id, privado.ln_norm(concat_ws(' ', v.empresa, array_to_string(v.etiquetas,' '), array_to_string(v.correos,' '))) fuente,
        privado.ln_norm(concat_ws(' ', v.titulo, v.descripcion, array_to_string(v.requisitos,' '))) texto from public.vacantes v where v.estado = 'publicada')
    select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'nombre', l.nombre, 'alias', l.alias, 'donde', l.donde, 'motivo', l.motivo, 'activo', l.activo, 'bloqueadas', l.bloqueadas,
      'ultima_at', l.ultima_at, 'creado', l.creado, 'publicadas', (select count(*) from t where privado.ln_toca(l.nombre, l.alias, t.fuente) or (l.donde = 'todo' and privado.ln_toca(l.nombre, l.alias, t.texto)))) order by l.creado desc), '[]'::jsonb)
    from privado.lista_negra l);
end $f$;

create or replace function public.lista_negra_guardar(p_id uuid, p_nombre text, p_alias text[], p_donde text, p_motivo text, p_activo boolean) returns uuid
language plpgsql security definer set search_path to '' as $f$
declare v_id uuid; v_x text; v_n text;
begin
  perform privado.solo_admin();
  if length(trim(privado.ln_norm(p_nombre))) < 4 then raise exception 'Escribe un nombre de 4 letras o más.'; end if;
  foreach v_x in array coalesce(p_alias,'{}'::text[]) || p_nombre loop
    v_n := trim(privado.ln_norm(v_x));
    if v_n <> '' and length(v_n) < 4 then raise exception '«%» es muy corto: usa 4 letras o más.', v_x; end if;
    if v_n = any (array['empresa','empresas','vacante','vacantes','empleo','empleos','trabajo','trabajos','grupo','ventas','vendedor','vendedora','cajero','cajera','santo domingo','santiago','dominicana',
      'republica dominicana','confidencial','empresa confidencial','consultora','gmail','gmail com','hotmail','hotmail com','linkedin','instagram','facebook','whatsapp','recursos humanos','reclutamiento','talento','correo','telefono','servicio','servicios','tiempo completo'])
      then raise exception '«%» es una palabra muy común: bloquearía vacantes buenas.', v_x; end if;
  end loop;
  begin
    if p_id is null then
      insert into privado.lista_negra(nombre, alias, donde, motivo, activo) values (trim(p_nombre), coalesce(p_alias,'{}'), case when p_donde = 'todo' then 'todo' else 'fuente' end, left(trim(coalesce(p_motivo,'')),160), coalesce(p_activo,true)) returning id into v_id;
    else
      update privado.lista_negra set nombre = trim(p_nombre), alias = coalesce(p_alias,'{}'), donde = case when p_donde = 'todo' then 'todo' else 'fuente' end, motivo = left(trim(coalesce(p_motivo,'')),160), activo = coalesce(p_activo,true) where id = p_id returning id into v_id;
      if v_id is null then raise exception 'Ya no está en la lista.'; end if;
    end if;
  exception when unique_violation then raise exception 'Ya está en la lista.';
  end;
  return v_id;
end $f$;

create or replace function public.lista_negra_vista(p_nombre text, p_alias text[], p_donde text) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  perform privado.solo_admin();
  return (with x as materialized (select v.id, v.titulo, v.empresa, v.created_at from public.vacantes v where v.id in (select privado.ln_publicadas(p_nombre, p_alias, p_donde)))
    select jsonb_build_object('n', (select count(*) from x), 'ejemplos', (select coalesce(jsonb_agg(jsonb_build_object('id', y.id, 'titulo', y.titulo, 'empresa', y.empresa)), '[]'::jsonb) from (select * from x order by created_at desc limit 5) y)));
end $f$;

create or replace function public.lista_negra_quitar(p_id uuid) returns void language plpgsql security definer set search_path to '' as $f$
begin perform privado.solo_admin(); delete from privado.lista_negra where id = p_id; end $f$;

create or replace function public.lista_negra_bajar(p_id uuid) returns int language plpgsql security definer set search_path to '' as $f$
declare l privado.lista_negra; v_n int;
begin
  perform privado.solo_admin();
  select * into l from privado.lista_negra where id = p_id;
  if l.id is null then raise exception 'Ya no está en la lista.'; end if;
  update public.vacantes set estado = 'pausada' where id in (select privado.ln_publicadas(l.nombre, l.alias, l.donde));
  get diagnostics v_n = row_count; return v_n;
end $f$;

/* ── 2. Consígueme el correo ── */
create table if not exists privado.sin_correo (
  id uuid primary key default gen_random_uuid(), clave text not null, empresa text not null, puesto text not null, provincia text, enlace text, fuente text,
  visto date not null default current_date, estado text not null default 'pendiente' check (estado in ('pendiente','conseguido','publicada','descartada')), creado timestamptz not null default now());
create unique index if not exists sin_correo_unico on privado.sin_correo (clave, lower(puesto), coalesce(provincia,''));
create table if not exists privado.correos_conseguidos (clave text primary key, empresa text not null, correo text not null, creado timestamptz not null default now(), actualizado timestamptz not null default now());
create table if not exists privado.sin_correo_ignorar (clave text primary key, empresa text not null, creado timestamptz not null default now());
alter table privado.sin_correo enable row level security; alter table privado.correos_conseguidos enable row level security; alter table privado.sin_correo_ignorar enable row level security;

create or replace function privado.sin_correo_anotar(p jsonb) returns int language plpgsql security definer set search_path to '' as $f$
declare f jsonb; v_c text; v_e text; v_p text; v_n int := 0;
begin
  for f in select * from jsonb_array_elements(case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end) loop
    v_e := left(trim(f->>'empresa'),120); v_p := left(trim(f->>'puesto'),160); v_c := crm_enlace.clave(v_e);
    continue when v_c is null or coalesce(v_p,'') = '' or privado.ln_norm(v_e) ~ '(confidencial|confidential|sisalril|self employed)';
    continue when exists (select 1 from privado.sin_correo_ignorar i where i.clave = v_c);
    continue when privado.ln_buscar(v_p, v_e, null, null, null, null) is not null;
    insert into privado.sin_correo(clave, empresa, puesto, provincia, enlace, fuente, visto, estado)
    values (v_c, v_e, v_p, nullif(left(trim(f->>'provincia'),60),''), case when f->>'enlace' ~ '^https?://' then left(f->>'enlace',500) end, nullif(left(f->>'fuente',60),''),
      case when f->>'visto' ~ '^\d{4}-\d{2}-\d{2}$' then (f->>'visto')::date else current_date end,
      case when exists (select 1 from privado.correos_conseguidos k where k.clave = v_c) then 'conseguido' else 'pendiente' end)
    on conflict (clave, lower(puesto), coalesce(provincia,'')) do update set visto = greatest(privado.sin_correo.visto, excluded.visto), enlace = coalesce(privado.sin_correo.enlace, excluded.enlace);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $f$;

create or replace function privado.correos_de_kim() returns table(empresa text, correo text, puestos text) language sql stable security definer set search_path to '' as $f$
  select k.empresa, k.correo, (select string_agg(s.puesto || coalesce(' (' || s.provincia || ')', '') || coalesce(' ' || s.enlace, ''), ' | ' order by s.visto desc) from privado.sin_correo s where s.clave = k.clave and s.estado = 'conseguido')
  from privado.correos_conseguidos k order by k.actualizado desc $f$;

create or replace function privado.sin_correo_cerrar() returns void language plpgsql security definer set search_path to '' as $f$
begin
  with v as materialized (select crm_enlace.clave(x.empresa) c, trim(privado.ln_norm(x.titulo)) t, x.created_at::date d from public.vacantes x where x.estado = 'publicada' and x.created_at > now() - interval '65 days')
  update privado.sin_correo s set estado = 'publicada' from v
  where s.estado in ('pendiente','conseguido') and v.c = s.clave and v.d >= s.visto - 3 and v.t <> '' and (v.t = trim(privado.ln_norm(s.puesto)) or strpos(privado.ln_norm(s.puesto), ' ' || v.t || ' ') > 0 or strpos(' ' || v.t || ' ', privado.ln_norm(s.puesto)) > 0);
  delete from privado.sin_correo where visto < current_date - 60;
end $f$;
select cron.schedule('sin-correo-cerrar', '27 */3 * * *', 'select privado.sin_correo_cerrar()');
insert into privado.robots(clave,nombre,que,grupo,tipo,ref,horario,protegido) values
('b:sin-correo-cerrar','Correos por conseguir','Quita de tu lista las vacantes que ya se publicaron.','Vacantes','base','sin-correo-cerrar','Cada 3 horas',false) on conflict do nothing;

create or replace function public.sin_correo_ver() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  perform privado.solo_admin();
  return jsonb_build_object(
    'pendientes', (select coalesce(jsonb_agg(to_jsonb(g) order by g.n desc, g.visto desc), '[]'::jsonb) from (
      select s.clave, (array_agg(s.empresa order by s.visto desc))[1] empresa, count(*) n, max(s.visto) visto,
        jsonb_agg(jsonb_build_object('puesto', s.puesto, 'provincia', s.provincia, 'enlace', s.enlace, 'visto', s.visto) order by s.visto desc) puestos
      from privado.sin_correo s where s.estado = 'pendiente' group by s.clave) g),
    'conseguidos', (select coalesce(jsonb_agg(jsonb_build_object('clave', k.clave, 'empresa', k.empresa, 'correo', k.correo, 'at', k.actualizado,
        'esperan', (select count(*) from privado.sin_correo s where s.clave = k.clave and s.estado = 'conseguido'), 'publicadas', (select count(*) from privado.sin_correo s where s.clave = k.clave and s.estado = 'publicada')) order by k.actualizado desc), '[]'::jsonb) from privado.correos_conseguidos k));
end $f$;

create or replace function public.sin_correo_guardar(p_clave text, p_empresa text, p_correo text) returns void language plpgsql security definer set search_path to '' as $f$
declare v text := lower(trim(p_correo));
begin
  perform privado.solo_admin();
  if v is null or v !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' then raise exception 'Ese correo no está completo. Revísalo.'; end if;
  if coalesce(p_clave,'') = '' or coalesce(trim(p_empresa),'') = '' then raise exception 'Falta la empresa.'; end if;
  insert into privado.correos_conseguidos(clave, empresa, correo) values (p_clave, left(trim(p_empresa),120), v)
    on conflict (clave) do update set correo = excluded.correo, empresa = excluded.empresa, actualizado = now();
  update privado.sin_correo set estado = 'conseguido' where clave = p_clave and estado = 'pendiente';
end $f$;

create or replace function public.sin_correo_descartar(p_clave text, p_empresa text, p_deshacer boolean default false) returns void language plpgsql security definer set search_path to '' as $f$
begin
  perform privado.solo_admin();
  if p_deshacer then
    delete from privado.sin_correo_ignorar where clave = p_clave;
    update privado.sin_correo set estado = 'pendiente' where clave = p_clave and estado = 'descartada';
  else
    insert into privado.sin_correo_ignorar(clave, empresa) values (p_clave, left(p_empresa,120)) on conflict do nothing;
    update privado.sin_correo set estado = 'descartada' where clave = p_clave and estado = 'pendiente';
  end if;
end $f$;

/* ── 3. Cola de WhatsApp (nada se envía solo) ── */
create table if not exists privado.cola_wa (clave text primary key, estado text not null check (estado in ('enviado','saltado')), n int not null default 1, at timestamptz not null default now());
alter table privado.cola_wa enable row level security;

create or replace function public.cola_whatsapp() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  perform privado.solo_admin();
  return jsonb_build_object(
    'empresas', (select coalesce(jsonb_agg(to_jsonb(g) order by g.n desc, g.desde), '[]'::jsonb) from (
      select 'emp:' || e.id clave, e.id, e.nombre, count(*) n, min(a.created_at) desde, e.contacto_nombre contacto,
        coalesce(nullif(trim(e.contacto_telefono),''), (select nullif(trim(p.telefono),'') from public.profiles p where p.id = e.owner_id)) telefono, e.contacto_email correo, max(c.at) filter (where c.estado = 'enviado') ultimo
      from public.aplicaciones a join public.vacantes v on v.id = a.vacante_id join public.empresas e on e.id = v.empresa_id left join privado.cola_wa c on c.clave = 'emp:' || e.id
      where coalesce(a.etapa,'nuevo') = 'nuevo' and a.created_at < now() - interval '2 days' and v.owner_id = e.owner_id and not public.has_role(e.owner_id, 'admin'::public.app_role)
        and (c.clave is null or c.at < now() - case c.estado when 'enviado' then interval '7 days' else interval '1 day' end)
      group by e.id) g),
    'borradores', (select coalesce(jsonb_agg(to_jsonb(h)), '[]'::jsonb) from (
      select 'bor:' || right(b.tel,10) clave, max(b.quien) nombre, right(b.tel,10) telefono, jsonb_agg(regexp_replace(b.titulo, '\s*%\w*$', '') order by b.created_at) titulos, max(b.duda) duda
      from (select d.titulo, d.created_at, left(d.datos->'revision'->>'motivo',240) duda,
          coalesce(substring(d.datos->'revision'->>'motivo' from '\mcon ([^()]{2,40}) \([+1 -]*8[024]9'), d.contacto_nombre) quien,
          regexp_replace(coalesce(nullif(d.contacto_telefono,''), substring(d.datos->'revision'->>'motivo' from '(8[024]9[-. ]?\d{3}[-. ]?\d{4})')), '\D', '', 'g') tel
        from public.borradores d where d.estado = 'pendiente' and d.datos->'revision'->>'estado' = 'duda') b
      left join privado.cola_wa c on c.clave = 'bor:' || right(b.tel,10)
      where length(b.tel) >= 10 and (c.clave is null or c.at < now() - case c.estado when 'enviado' then interval '3 days' else interval '1 day' end)
      group by right(b.tel,10)) h),
    'reclutadores', (select count(*) from public.avisos_reclutadores where estado = 'pendiente'),
    'enviados_hoy', (select count(*) from privado.cola_wa where estado = 'enviado' and at >= date_trunc('day', now() at time zone 'America/Santo_Domingo') at time zone 'America/Santo_Domingo'));
end $f$;

create or replace function public.cola_marcar(p_clave text, p_estado text) returns void language plpgsql security definer set search_path to '' as $f$
begin
  perform privado.solo_admin();
  if p_clave !~ '^(emp|bor):[a-z0-9-]{8,40}$' then raise exception 'No se reconoce ese mensaje.'; end if;
  if p_estado = 'deshacer' then delete from privado.cola_wa where clave = p_clave; return; end if;
  if p_estado is null or p_estado not in ('enviado','saltado') then raise exception 'No se reconoce esa opción.'; end if;
  insert into privado.cola_wa(clave, estado) values (p_clave, p_estado) on conflict (clave) do update set estado = excluded.estado, n = privado.cola_wa.n + 1, at = now();
end $f$;

/* ── 4. Resumen de la mañana: «1 robot con falla» ── */
create or replace function privado.panel_resumen_manana() returns void language plpgsql security definer set search_path to '' as $f$
declare v_ap int; v_du int; v_ca int; v_ro int; v_nu int; v_co int; ini timestamptz := date_trunc('day', now() at time zone 'America/Santo_Domingo') at time zone 'America/Santo_Domingo';
begin
  if not (select resumen from privado.robots_ajustes where id = 1) then return; end if;
  select count(*) into v_ap from public.vacantes where estado = 'revision';
  select count(*) into v_du from public.borradores where estado = 'pendiente';
  select count(*) into v_ca from public.aplicaciones a join public.vacantes v on v.id = a.vacante_id join public.empresas e on e.id = v.empresa_id
    where coalesce(a.etapa,'nuevo') = 'nuevo' and a.created_at < now() - interval '2 days' and v.owner_id = e.owner_id and not public.has_role(e.owner_id, 'admin'::public.app_role);
  select count(*) into v_ro from privado.robots where encendido and ultima_ok = false;
  select count(*) into v_nu from public.vacantes where created_at >= ini - interval '1 day' and created_at < ini;
  select count(*) into v_co from public.aplicaciones where created_at >= ini - interval '1 day' and created_at < ini;
  insert into privado.avisos_equipo(titulo, cuerpo, url, etiqueta) values ('Buenos días, Kim',
    left(concat_ws(' · ', 'Ayer: ' || v_nu || case when v_nu = 1 then ' vacante y ' else ' vacantes y ' end || v_co || case when v_co = 1 then ' aplicación' else ' aplicaciones' end,
      case when v_ro = 1 then '1 robot con falla' when v_ro > 1 then v_ro || ' robots con falla' else 'Robots al día' end,
      case when v_ap > 0 then v_ap || ' por aprobar' end, case when v_du = 1 then '1 borrador' when v_du > 1 then v_du || ' borradores' end,
      case when v_ca = 1 then '1 candidato sin respuesta' when v_ca > 1 then v_ca || ' candidatos sin respuesta' end), 200), '/admin', 'panel-manana');
end $f$;

/* ── 5. Permisos ── */
do $p$
declare r record;
begin
  for r in select p.oid::regprocedure f, s.nspname from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace
    where (s.nspname = 'privado' and p.proname in ('ln_norm','ln_toca','ln_buscar','ln_publicadas','lista_negra_texto','sin_correo_anotar','correos_de_kim','sin_correo_cerrar'))
       or (s.nspname = 'public' and p.proname in ('lista_negra_ver','lista_negra_guardar','lista_negra_vista','lista_negra_quitar','lista_negra_bajar','sin_correo_ver','sin_correo_guardar','sin_correo_descartar','cola_whatsapp','cola_marcar')) loop
    execute format('revoke all on function %s from public, anon, authenticated', r.f);
    if r.nspname = 'public' then execute format('grant execute on function %s to authenticated', r.f); end if;
  end loop;
end $p$;
revoke all on privado.lista_negra, privado.sin_correo, privado.correos_conseguidos, privado.sin_correo_ignorar, privado.cola_wa from public, anon, authenticated;
