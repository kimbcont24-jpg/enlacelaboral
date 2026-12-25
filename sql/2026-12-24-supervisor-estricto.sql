-- Requiere privado.correo_gratis() y privado.supervisor_motivos() (migraciones supervisor_estricto_motivos y supervisor_estricto_por_aprobar en Supabase).
-- La versión vigente de supervisor_motivos vive en la base: select pg_get_functiondef('privado.supervisor_motivos(public.vacantes)'::regprocedure);

-- Supervisor estricto y sección «Vacantes por aprobar» (Kim, 24 dic 2026)
create table if not exists privado.supervision (
  vacante_id uuid primary key, motivos jsonb not null default '[]', manual text, estaba_publicada boolean not null default false,
  detenida_at timestamptz not null default now(), decision text check (decision in ('aprobada','descartada')), decidida_at timestamptz, nota text);
alter table privado.supervision enable row level security;
create table if not exists privado.dominios (dominio text primary key, pedido bigint, pedido_at timestamptz default now(), existe boolean, correo boolean, revisado_at timestamptz);
alter table privado.dominios enable row level security;
revoke all on privado.supervision, privado.dominios from public, anon, authenticated;

do $do$
declare s text := pg_get_functiondef('privado.supervisor_motivos(public.vacantes)'::regprocedure); t text;
begin
  t := s;
  s := replace(s, $q$coalesce(v.via,'') in$q$, $q$coalesce(v.via, privado.via_de_vacante(v.empresa_id, et), '') in$q$);
  if s=t then raise exception 'via'; end if; t := s;
  -- Un correo con dominio propio vale 2.
  s := replace(s, $q$  pruebas := (enlace)::int$q$, $q$  pruebas := (cardinality(corp)>0)::int + (enlace)::int$q$);
  if s=t then raise exception 'corp'; end if; t := s;
  s := replace(s, $q$  -- DUDAS$q$, $q$  select x.dominio into d from privado.dominios x where x.dominio = any(corp) and x.revisado_at is not null and not x.existe limit 1;
  if d is not null then r := r || jsonb_build_object('c','dominio','n','grave','t','El dominio del correo no existe en internet (@'||d||'): está mal escrito o es falso'); end if;
  select x.dominio into d from privado.dominios x where x.dominio = lower(substring(url from '^https?://(?:www\.)?([^/:?#]+)')) and x.revisado_at is not null and not x.existe limit 1;
  if d is not null then r := r || jsonb_build_object('c','pagina','n','grave','t','La página de donde salió no existe en internet ('||d||')'); end if;

  -- DUDAS
  select x.dominio into d from privado.dominios x where x.dominio = any(corp) and x.existe and not x.correo limit 1;
  if d is not null then r := r || jsonb_build_object('c','sincorreo','n','duda','t','El dominio @'||d||' existe, pero no está preparado para recibir correos: el CV no llegaría'); end if;$q$);
  if s=t then raise exception 'dudas'; end if;
  execute s;
end $do$;

create or replace function privado.supervisor_vigila() returns trigger language plpgsql security definer set search_path to '' as $f$
declare mo jsonb; s privado.supervision; uid uuid := auth.uid();
  excluye constant text := '(\medad\M.*\d{2}|\m\d{2}\s*(a|y|-|–|hasta)\s*\d{2}\s*años(?!\s*de\s*exp)|\msexo\M|preferible(mente)?\s+(hombre|mujer|masculin|femenin)|\m(solo|sólo)\s+(hombres|mujeres|damas|caballeros)|buena presencia|estado civil|con foto)';
begin
  if new.estado <> 'publicada' or (tg_op = 'UPDATE' and old.estado = 'publicada') then return new; end if;
  if uid is not null then
    -- Kim decide: queda anotado y ningún robot la vuelve a detener.
    if tg_op = 'UPDATE' and public.has_role(uid, 'admin'::public.app_role) then
      update privado.supervision set decision = 'aprobada', decidida_at = now() where vacante_id = new.id;
    end if;
    return new;
  end if;
  select * into s from privado.supervision where vacante_id = new.id;
  if s.decision = 'aprobada' then return new; end if;
  if s.decision = 'descartada' then new.estado := case when tg_op = 'UPDATE' then old.estado else 'rechazada' end; return new; end if;
  -- Cero discriminación: el requisito se quita y la vacante sigue (regla del 14 dic). Lo que escribió la empresa en su cuenta no se toca.
  if coalesce(new.via, privado.via_de_vacante(new.empresa_id, new.etiquetas), '') not in ('cuenta','formulario','envio') then
    new.requisitos := array(select x from unnest(coalesce(new.requisitos,'{}')) with ordinality q(x,o) where x !~* excluye order by o);
  end if;
  mo := privado.supervisor_motivos(new);
  if s.manual is not null then mo := jsonb_build_array(jsonb_build_object('c','supervisor','n','duda','t',s.manual)) || mo; end if;
  if jsonb_array_length(mo) > 0 then
    new.estado := 'revision';
    insert into privado.supervision(vacante_id, motivos) values (new.id, mo) on conflict (vacante_id) do update set motivos = excluded.motivos;
  else
    delete from privado.supervision where vacante_id = new.id;
  end if;
  return new;
end $f$;
drop trigger if exists zz_supervisor on public.vacantes;
create trigger zz_supervisor before insert or update of estado on public.vacantes for each row execute function privado.supervisor_vigila();

-- Baja una vacante publicada a «Por aprobar» con su motivo. La usan las tareas supervisoras.
create or replace function privado.mandar_a_aprobar(p_id uuid, p_motivo text) returns text language plpgsql security definer set search_path to '' as $f$
declare v public.vacantes; mo jsonb;
begin
  select * into v from public.vacantes where id = p_id;
  if v.id is null then return 'no existe'; end if;
  if v.estado not in ('publicada','revision') then return 'está '||v.estado; end if;
  if exists (select 1 from privado.supervision where vacante_id = p_id and decision = 'aprobada') then return 'Kim ya la aprobó'; end if;
  if nullif(btrim(p_motivo),'') is null then raise exception 'falta el motivo'; end if;
  mo := jsonb_build_array(jsonb_build_object('c','supervisor','n','duda','t',left(btrim(p_motivo),400))) || privado.supervisor_motivos(v);
  insert into privado.supervision(vacante_id, motivos, manual, estaba_publicada) values (p_id, mo, left(btrim(p_motivo),400), v.estado='publicada')
    on conflict (vacante_id) do update set motivos = excluded.motivos, manual = excluded.manual;
  update public.vacantes set estado = 'revision' where id = p_id;
  return 'por aprobar';
end $f$;

-- Cada 10 minutos: comprueba que existan los dominios de correos y páginas, y baja las que fallen.
create or replace function privado.supervisor_ronda() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a int; b int; c int := 0; x record;
begin
  update privado.dominios d set existe = (q.j->>'Status')::int <> 3, correo = exists (select 1 from jsonb_array_elements(coalesce(q.j->'Answer','[]')) y where y->>'type' = '15' and btrim(coalesce(y->>'data','')) !~ '^\d+\s+\.$'), revisado_at = now()
    from (select h.id, h.content::jsonb j from net._http_response h join privado.dominios p on p.pedido = h.id where p.revisado_at is null and h.status_code = 200 and h.content like '{%') q
   where q.id = d.pedido and d.revisado_at is null and (q.j->>'Status') in ('0','3');
  get diagnostics a = row_count;
  -- Sin respuesta útil en una hora: se vuelve a preguntar. Los que fallaron se repasan cada día.
  delete from privado.dominios where (revisado_at is null and pedido_at < now() - interval '1 hour') or (revisado_at < now() - interval '1 day' and not (existe and correo));
  insert into privado.dominios(dominio, pedido)
  select dom, net.http_get('https://dns.google/resolve?type=MX&name='||dom) from (
    select distinct dom from (
      select lower(m[1]) dom from public.vacantes v, unnest(v.etiquetas) e, regexp_matches(e,'[[:alnum:]._%+-]+@([[:alnum:].-]+\.[[:alpha:]]{2,})','g') m where v.estado in ('publicada','revision') and v.created_at > now() - interval '30 days' and e like 'm:aplicar:%'
      union select lower(substring(e from '^m:fuente_url:https?://(?:www\.)?([^/:?#]+)')) from public.vacantes v, unnest(v.etiquetas) e where v.estado in ('publicada','revision') and v.created_at > now() - interval '30 days' and e like 'm:fuente\_url:%') u
    where dom ~ '^[a-z0-9.-]+\.[a-z]{2,}$' and not privado.correo_gratis(dom) and not exists (select 1 from privado.dominios p where p.dominio = dom) limit 150) z
  on conflict do nothing;
  get diagnostics b = row_count;
  for x in select v.id, jsonb_agg(m) mo from public.vacantes v, jsonb_array_elements(privado.supervisor_motivos(v)) m
      where v.estado = 'publicada' and v.created_at > now() - interval '30 days' and m->>'c' in ('dominio','pagina','sincorreo')
        and exists (select 1 from privado.dominios d where d.revisado_at is not null and not (d.existe and d.correo) and array_to_string(v.etiquetas,' ') ilike '%'||d.dominio||'%')
        and not exists (select 1 from privado.supervision s where s.vacante_id = v.id and s.decision = 'aprobada') group by v.id loop
    insert into privado.supervision(vacante_id, motivos, estaba_publicada) values (x.id, x.mo, true) on conflict (vacante_id) do update set motivos = excluded.motivos, estaba_publicada = true;
    update public.vacantes set estado = 'revision' where id = x.id; c := c + 1;
  end loop;
  return jsonb_build_object('dominios_leidos', a, 'dominios_pedidos', b, 'detenidas', c);
end $f$;

create or replace function public.supervisor_lista() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id', v.id, 'titulo', v.titulo, 'empresa', public.vacante_empresa(v.etiquetas), 'provincia', v.provincia, 'area', v.area, 'creado', v.created_at,
    'salario_min', v.salario_min, 'salario_max', v.salario_max, 'descripcion', v.descripcion, 'requisitos', coalesce(to_jsonb(v.requisitos),'[]'), 'via', v.via,
    'fuente', (select substr(e,10) from unnest(v.etiquetas) e where e like 'm:fuente:%' limit 1),
    'fuente_url', (select substr(e,14) from unnest(v.etiquetas) e where e like 'm:fuente\_url:%' limit 1),
    'aplicar', (select substr(e,11) from unnest(v.etiquetas) e where e like 'm:aplicar:%' limit 1),
    'imagen', (select substr(e,10) from unnest(v.etiquetas) e where e like 'm:imagen:%' limit 1),
    'motivos', coalesce(s.motivos, '[]'), 'estaba_publicada', coalesce(s.estaba_publicada, false), 'detenida', coalesce(s.detenida_at, v.created_at)) order by coalesce(s.detenida_at, v.created_at) desc), '[]')
    from public.vacantes v left join privado.supervision s on s.vacante_id = v.id where v.estado = 'revision');
end $f$;

create or replace function public.supervisor_decidir(p_ids uuid[], p_accion text) returns integer language plpgsql security definer set search_path to '' as $f$
declare n int;
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;
  if p_accion = 'aprobar' then
    insert into privado.supervision(vacante_id) select id from public.vacantes where id = any(p_ids) and estado = 'revision' on conflict do nothing;
    -- La que nunca había salido entra como nueva; la que ya estaba conserva su fecha.
    update public.vacantes v set estado = 'publicada', created_at = case when s.estaba_publicada then v.created_at else now() end
      from privado.supervision s where s.vacante_id = v.id and v.id = any(p_ids) and v.estado = 'revision';
  elsif p_accion = 'descartar' then
    insert into privado.supervision(vacante_id, decision, decidida_at) select id, 'descartada', now() from public.vacantes where id = any(p_ids) and estado = 'revision'
      on conflict (vacante_id) do update set decision = 'descartada', decidida_at = now();
    update public.vacantes set estado = 'rechazada' where id = any(p_ids) and estado = 'revision';
  elsif p_accion = 'devolver' then
    update public.vacantes v set estado = 'revision' from privado.supervision s where s.vacante_id = v.id and s.decision is not null and v.id = any(p_ids) and v.estado in ('publicada','rechazada');
    get diagnostics n = row_count;
    update privado.supervision set decision = null, decidida_at = null where vacante_id = any(p_ids);
    return n;
  else raise exception 'acción no válida'; end if;
  get diagnostics n = row_count; return n;
end $f$;

revoke all on function privado.supervisor_vigila(), privado.mandar_a_aprobar(uuid,text), privado.supervisor_ronda(), privado.supervisor_motivos(public.vacantes) from public, anon, authenticated;
revoke all on function public.supervisor_lista(), public.supervisor_decidir(uuid[],text) from public, anon;
grant execute on function public.supervisor_lista(), public.supervisor_decidir(uuid[],text) to authenticated;

-- La carga ya no tira las dudosas: van a «Por aprobar». Campo nuevo opcional por fila: "duda".
do $do$
declare s text := pg_get_functiondef('privado.importar(uuid,jsonb,boolean)'::regprocedure); t text;
begin
  t := s; s := replace(s, $q$v_redes boolean;$q$, $q$v_redes boolean; v_duda text; v_nid uuid; v_est text; c_rev int := 0;$q$); if s=t then raise exception '1'; end if;
  t := s; s := replace(s, $q$    if length(v_t) < 3 then$q$, $q$    v_duda := nullif(btrim(coalesce(f->>'duda','')),'');
    if length(v_t) < 3 then$q$); if s=t then raise exception '2'; end if;
  t := s; s := replace(s, $q$v_omit := v_omit || jsonb_build_object('fila', i, 'motivo', 'Señales de estafa'); continue;$q$, $q$v_duda := concat_ws('. ', 'Trae palabras que usan las estafas (pedir dinero, inversión o ganancias)', v_duda);$q$); if s=t then raise exception '3'; end if;
  t := s; s := replace(s, $q$v_req, v_etq, 'publicada');$q$, $q$v_req, v_etq, 'publicada') returning id into v_nid;
      if v_duda is not null and v_nid is not null then perform privado.mandar_a_aprobar(v_nid, v_duda); update privado.supervision set estaba_publicada = false where vacante_id = v_nid; end if;
      select estado into v_est from public.vacantes where id = v_nid; if v_est = 'revision' then c_rev := c_rev + 1; end if;$q$); if s=t then raise exception '4'; end if;
  t := s; s := replace(s, $q$jsonb_build_object('creadas', c_new,$q$, $q$jsonb_build_object('creadas', c_new, 'por_aprobar', c_rev,$q$); if s=t then raise exception '5'; end if;
  execute s;
end $do$;
select cron.schedule('supervisor-ronda','*/10 * * * *','select privado.supervisor_ronda()');
