-- Kim, 25 dic 2026. Aplicado en la base como centro_de_robots_20261225
create table if not exists privado.robots (
  clave text primary key,
  nombre text not null,
  que text not null default '',
  grupo text not null default 'Otros',
  tipo text not null check (tipo in ('base','claude','sitio')),
  ref text not null,
  horario text not null default '',
  es_redes boolean not null default false,
  protegido boolean not null default false,
  encendido boolean not null default true,
  quiere boolean,
  quiere_at timestamptz,
  por_pausa boolean not null default false,
  pausado_hasta timestamptz,
  ultima_at timestamptz,
  ultima_ok boolean,
  ultima_nota text,
  proxima_at timestamptz,
  avisado_at timestamptz,
  visto_at timestamptz not null default now(),
  creado timestamptz not null default now()
);
alter table privado.robots enable row level security;
create table if not exists privado.robots_ajustes (
  id int primary key default 1 check (id = 1),
  avisar_fallas boolean not null default true,
  resumen boolean not null default true,
  sync_at timestamptz,
  sync_avisado_at timestamptz,
  sin_vacantes_avisado_at timestamptz
);
alter table privado.robots_ajustes enable row level security;
insert into privado.robots_ajustes(id) values (1) on conflict do nothing;

insert into privado.robots(clave,nombre,que,grupo,tipo,ref,horario,es_redes,protegido) values
('b:enlace_importar_pedir','Buscar carga nueva del robot','Mira si el robot de portales dejó vacantes nuevas.','Vacantes','base','enlace_importar_pedir','Cada 20 minutos',false,false),
('b:enlace_importar_cargar','Subir la carga a la página','Sube a Enlace las vacantes que dejó el robot de portales.','Vacantes','base','enlace_importar_cargar','Cada 20 minutos',false,false),
('b:supervisor-ronda','Supervisor de vacantes','Comprueba que los dominios existan y detiene las dudosas.','Vacantes','base','supervisor-ronda','Cada 10 minutos',false,true),
('b:vacantes-viejas','Cerrar vacantes vencidas','Cierra las que cumplieron su tiempo publicadas.','Vacantes','base','vacantes-viejas','Todos los días, 4:10 a. m.',false,false),
('b:vencer-destacadas','Vencer destacadas','Quita el destacado cuando llega su fecha.','Vacantes','base','vencer-destacadas','Cada hora',false,false),
('b:crm_enlace_copiar_vacantes','Motor de empresas: copiar vacantes','Pasa las vacantes publicadas al Motor de empresas.','Empresas','base','crm_enlace_copiar_vacantes','Cada 3 horas',false,false),
('b:crm_enlace_recalcular','Motor de empresas: calcular','Actualiza temperatura, contactos y qué hacer con cada empresa. No envía correos.','Empresas','base','crm_enlace_recalcular','Cada 3 horas',false,false),
('b:crm_enlace_pedir_mx','Motor de empresas: revisar correos','Pregunta si el dominio de cada correo existe.','Empresas','base','crm_enlace_pedir_mx','Cada 3 horas',false,false),
('b:crm_enlace_leer_mx','Motor de empresas: guardar revisión','Anota cuáles correos son válidos.','Empresas','base','crm_enlace_leer_mx','Cada 3 horas',false,false),
('b:empresas-historicas','Directorio de empresas','Actualiza la lista de empresas que han publicado.','Empresas','base','empresas-historicas','Cada hora',false,false),
('b:avisos-reclutadores','Reclutadores por avisar','Arma la lista de quienes publicaron en LinkedIn.','Empresas','base','avisos-reclutadores','Cada 20 minutos',false,false),
('b:avisos-candidato','Avisos al celular','Entrega los avisos a candidatos, a empresas y a ti.','Candidatos','base','avisos-candidato','Cada 10 minutos, de 7 a. m. a 8:50 p. m.',false,true),
('b:recordatorio-cv','Recordatorio de CV','Prepara el recordatorio a quien dejó su CV a medias.','Candidatos','base','recordatorio-cv','Todos los días, 9:50 a. m.',false,false),
('b:talento-listo-piloto','Talento Listo: piloto','Invita candidatos y completa las listas.','Candidatos','base','talento-listo-piloto','Cada hora',false,false),
('b:talento-listo-resumen','Talento Listo: resumen','Tu resumen de Talento Listo.','Candidatos','base','talento-listo-resumen','Todos los días, 8:05 a. m.',false,false),
('b:banco-caducar','Banco de Talento: inactivos','Aparta los perfiles que ya cumplieron su tiempo.','Candidatos','base','banco-caducar','Lunes, 5:15 a. m.',false,false),
('b:banco-vencer-solicitudes','Banco de Talento: solicitudes','Vence las solicitudes viejas.','Candidatos','base','banco-vencer-solicitudes','Todos los días, 6:25 a. m.',false,false),
('b:plus-rueda','Enlace Plus','Mueve los planes y sus avisos.','Candidatos','base','plus-rueda','Cada 10 minutos',false,false),
('b:emprende-rueda','Enlace Emprende','Mueve pedidos y conexiones.','Empresas','base','emprende-rueda','Cada 10 minutos',false,false),
('b:emprende-diario','Enlace Emprende: repaso diario','Revisa vencimientos y resúmenes.','Empresas','base','emprende-diario','Todos los días, 8:20 a. m.',false,false),
('b:conservar-datos','Proteger datos personales','Borra lo que ya no se debe guardar, según la política de privacidad.','Limpieza','base','conservar-datos','Día 1 de cada mes',false,true),
('b:limpiar-busquedas','Limpiar búsquedas','Resume y borra búsquedas viejas.','Limpieza','base','limpiar-busquedas','Domingos',false,false),
('b:limpiar-flyers-borradores','Limpiar flyers de borradores','Borra las imágenes que ya no se usan.','Limpieza','base','limpiar-flyers-borradores','Todos los días, 5:35 a. m.',false,false),
('b:limpiar-nexa','Limpiar preguntas de Nexa','Borra las preguntas de más de 60 días.','Limpieza','base','limpiar-nexa','Domingos',false,true),
('b:limpiar-salarios','Limpiar aportes de salario','Borra los aportes vencidos.','Limpieza','base','limpiar-salarios','Día 1 de cada mes',false,true),
('s:telegram','Canal de Telegram','Publica en @enlacelaboral las vacantes autorizadas.','Redes','sitio','ctl_redes','Cada 30 minutos',true,false)
on conflict (clave) do nothing;

-- ¿Cada cuánto debería correr? Solo se usa para saber si un trabajo de la base se quedó callado.
create or replace function privado.robots_refrescar() returns void language plpgsql security definer set search_path to '' as $f$
begin
  update privado.robots r set encendido = j.active,
    ultima_at = u.start_time, ultima_ok = case when u.status = 'succeeded' then true when u.status = 'failed' then false else r.ultima_ok end,
    ultima_nota = case when u.status = 'failed' then left(u.return_message, 300) end, visto_at = now()
  from cron.job j left join lateral (select d.start_time, d.status, d.return_message from cron.job_run_details d where d.jobid = j.jobid and d.status in ('succeeded','failed') order by d.runid desc limit 1) u on true
  where r.tipo = 'base' and r.ref = j.jobname;
  update privado.robots r set encendido = coalesce((select c.valor from public.contenido_sitio c where c.clave = r.ref), 'on') <> 'off',
    ultima_at = coalesce((select max(compartida_at) from public.compartidas where canal ilike '%telegram%'), r.ultima_at), ultima_ok = true, visto_at = now()
  where r.tipo = 'sitio';
end $f$;

create or replace function privado.robot_poner(p_clave text, p_on boolean) returns void language plpgsql security definer set search_path to '' as $f$
declare r privado.robots; v_job bigint;
begin
  select * into r from privado.robots where clave = p_clave;
  if r.clave is null then raise exception 'No existe ese robot'; end if;
  if r.tipo = 'base' then
    select jobid into v_job from cron.job where jobname = r.ref;
    if v_job is null then raise exception 'Ese trabajo ya no existe'; end if;
    perform cron.alter_job(v_job, active := p_on);
    update privado.robots set encendido = p_on, quiere = null, quiere_at = null, avisado_at = null where clave = p_clave;
  elsif r.tipo = 'sitio' then
    insert into public.contenido_sitio(clave, valor, updated_at) values (r.ref, case when p_on then 'on' else 'off' end, now())
      on conflict (clave) do update set valor = excluded.valor, updated_at = now();
    update privado.robots set encendido = p_on, quiere = null, quiere_at = null, avisado_at = null where clave = p_clave;
  else
    update privado.robots set quiere = case when encendido = p_on then null else p_on end, quiere_at = case when encendido = p_on then null else now() end where clave = p_clave;
  end if;
end $f$;

-- La tarea de Claude trae el estado real de las tareas programadas de Enlace
create or replace function privado.robots_claude_sync(p jsonb, p_completa boolean default true) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare x jsonb; n int := 0; v_n text; v_ini timestamptz := clock_timestamp();
begin
  if jsonb_typeof(p) <> 'array' then raise exception 'se espera una lista'; end if;
  for x in select * from jsonb_array_elements(p) loop
    if coalesce(x->>'id','') !~ '^trig_' or coalesce(x->>'nombre','') = '' then continue; end if;
    v_n := x->>'nombre';
    insert into privado.robots as r (clave, nombre, que, grupo, tipo, ref, horario, es_redes, protegido, encendido, ultima_at, ultima_ok, ultima_nota, proxima_at, visto_at)
    values ('c:' || (x->>'id'), left(v_n, 120), left(coalesce(x->>'que',''), 160),
      case when x->>'grupo' in ('Vacantes','Redes','Empresas','Candidatos','Correos','Vigilancia') then x->>'grupo' else 'Otros' end, 'claude', x->>'id', left(coalesce(x->>'horario',''), 80),
      coalesce((x->>'publica_en_redes')::boolean, false), v_n ilike 'Centro de robots%', coalesce((x->>'encendido')::boolean, true),
      nullif(x->>'ultima','')::timestamptz, (x->>'ok')::boolean, left(x->>'nota', 300), nullif(x->>'proxima','')::timestamptz, clock_timestamp())
    on conflict (clave) do update set nombre = excluded.nombre, que = coalesce(nullif(excluded.que,''), r.que), grupo = case when excluded.grupo <> 'Otros' then excluded.grupo else r.grupo end,
      horario = coalesce(nullif(excluded.horario,''), r.horario), es_redes = case when x ? 'publica_en_redes' then excluded.es_redes else r.es_redes end, encendido = excluded.encendido,
      quiere = case when r.quiere = excluded.encendido then null else r.quiere end,
      ultima_at = coalesce(excluded.ultima_at, r.ultima_at), ultima_ok = coalesce(excluded.ultima_ok, r.ultima_ok), ultima_nota = excluded.ultima_nota, proxima_at = excluded.proxima_at,
      avisado_at = case when excluded.ultima_ok then null else r.avisado_at end, visto_at = clock_timestamp();
    n := n + 1;
  end loop;
  if p_completa and n >= 5 then
    delete from privado.robots where tipo = 'claude' and visto_at < v_ini;
    update privado.robots_ajustes set sync_at = now(), sync_avisado_at = null where id = 1;
  end if;
  return jsonb_build_object('guardadas', n);
end $f$;
create or replace function privado.robots_por_aplicar() returns jsonb language sql security definer set search_path to '' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id', ref, 'nombre', nombre, 'encender', quiere) order by quiere_at), '[]'::jsonb) from privado.robots where tipo = 'claude' and quiere is not null and quiere <> encendido $f$;
create or replace function privado.robot_aplicado(p_id text, p_encendido boolean) returns void language sql security definer set search_path to '' as $f$
  update privado.robots set encendido = p_encendido, quiere = case when quiere = p_encendido then null else quiere end, quiere_at = case when quiere = p_encendido then null else quiere_at end where tipo = 'claude' and ref = p_id $f$;

-- Vigilante: reactiva lo pausado con fecha y avisa al celular cuando algo falla
create or replace function privado.robots_ronda() returns void language plpgsql security definer set search_path to '' as $f$
declare r record; a privado.robots_ajustes; v_fallas text[] := '{}'; v_hora int := extract(hour from now() at time zone 'America/Santo_Domingo');
begin
  perform privado.robots_refrescar();
  for r in select clave from privado.robots where pausado_hasta is not null and pausado_hasta <= now() loop
    perform privado.robot_poner(r.clave, true);
    update privado.robots set pausado_hasta = null, por_pausa = false where clave = r.clave;
  end loop;
  select * into a from privado.robots_ajustes where id = 1;
  update privado.robots set avisado_at = null where tipo = 'base' and ultima_ok and avisado_at is not null;
  if not a.avisar_fallas then return; end if;
  for r in
    select b.clave, b.nombre from privado.robots b where b.encendido and b.avisado_at is null and b.ultima_ok = false
      and (b.tipo = 'claude' or (select count(*) from (select d.status, d.start_time from cron.job j join cron.job_run_details d on d.jobid = j.jobid where j.jobname = b.ref and d.status in ('succeeded','failed') order by d.runid desc limit 2) z
            where z.status = 'failed') = 2
           or not exists (select 1 from cron.job j join cron.job_run_details d on d.jobid = j.jobid where j.jobname = b.ref and d.runid < (select max(d2.runid) from cron.job_run_details d2 where d2.jobid = j.jobid) and d.start_time > now() - interval '6 hours'))
  loop
    v_fallas := v_fallas || r.nombre;
    update privado.robots set avisado_at = now() where clave = r.clave;
  end loop;
  if cardinality(v_fallas) > 0 then
    insert into privado.avisos_equipo(titulo, cuerpo, url, etiqueta) values
      (case when cardinality(v_fallas) = 1 then 'Un robot está fallando' else cardinality(v_fallas) || ' robots están fallando' end, left(array_to_string(v_fallas, ' · ') || '. Toca para ver qué pasó.', 200), '/admin?s=robots', 'robots-falla');
  end if;
  if v_hora between 9 and 20 and a.sin_vacantes_avisado_at is distinct from null and exists (select 1 from public.vacantes where created_at > now() - interval '20 hours') then
    update privado.robots_ajustes set sin_vacantes_avisado_at = null where id = 1;
  elsif v_hora between 9 and 20 and a.sin_vacantes_avisado_at is null and not exists (select 1 from public.vacantes where created_at > now() - interval '24 hours') then
    insert into privado.avisos_equipo(titulo, cuerpo, url, etiqueta) values ('24 horas sin vacantes nuevas', 'No ha entrado ninguna vacante desde ayer a esta hora. Revisa el Centro de robots.', '/admin?s=robots', 'robots-sin-vacantes');
    update privado.robots_ajustes set sin_vacantes_avisado_at = now() where id = 1;
  end if;
  if a.sync_at < now() - interval '30 hours' and a.sync_avisado_at is null then
    insert into privado.avisos_equipo(titulo, cuerpo, url, etiqueta) values ('Las tareas de Claude no se han reportado', 'Hace más de un día que el Centro de robots no recibe su estado.', '/admin?s=robots', 'robots-sync');
    update privado.robots_ajustes set sync_avisado_at = now() where id = 1;
  end if;
end $f$;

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
    left(concat_ws(' · ', 'Ayer: ' || v_nu || ' vacantes y ' || v_co || ' aplicaciones', case when v_ro > 0 then v_ro || ' robots con falla' else 'Robots al día' end,
      case when v_ap > 0 then v_ap || ' por aprobar' end, case when v_du > 0 then v_du || ' borradores' end, case when v_ca > 0 then v_ca || ' candidatos sin respuesta' end), 200), '/admin', 'panel-manana');
end $f$;

select cron.schedule('centro-robots-ronda', '3-59/10 * * * *', 'select privado.robots_ronda()');
select cron.schedule('panel-resumen-manana', '35 11 * * *', 'select privado.panel_resumen_manana()');
insert into privado.robots(clave,nombre,que,grupo,tipo,ref,horario,protegido) values
('b:centro-robots-ronda','Vigilante de robots','Revisa a los demás, reactiva lo pausado y te avisa.','Vigilancia','base','centro-robots-ronda','Cada 10 minutos',true),
('b:panel-resumen-manana','Resumen de la mañana','Te manda al celular cómo amaneció Enlace.','Vigilancia','base','panel-resumen-manana','Todos los días, 7:35 a. m.',false)
on conflict do nothing;

/* ── Panel (solo administradora) ── */
create or replace function privado.solo_admin() returns void language plpgsql stable security definer set search_path to '' as $f$
begin if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if; end $f$;

create or replace function public.robots_panel() returns jsonb language plpgsql security definer set search_path to '' as $f$
begin
  perform privado.solo_admin(); perform privado.robots_refrescar();
  return jsonb_build_object('ajustes', (select jsonb_build_object('avisar_fallas', avisar_fallas, 'resumen', resumen, 'sync_at', sync_at) from privado.robots_ajustes where id = 1),
    'celulares', (select count(*) from privado.suscripciones_push s join public.user_roles u on u.user_id = s.user_id and u.role = 'admin'::public.app_role),
    'robots', (select coalesce(jsonb_agg(jsonb_build_object('clave', r.clave, 'nombre', r.nombre, 'que', r.que, 'grupo', r.grupo, 'tipo', r.tipo, 'horario', r.horario, 'es_redes', r.es_redes, 'protegido', r.protegido,
        'encendido', r.encendido, 'quiere', r.quiere, 'pausado_hasta', r.pausado_hasta, 'ultima_at', r.ultima_at, 'ok', r.ultima_ok, 'nota', r.ultima_nota, 'proxima_at', r.proxima_at,
        'dias', case when r.tipo = 'base' then (select coalesce(jsonb_agg(jsonb_build_array(g.ok, g.mal) order by g.d), '[]'::jsonb) from (
            select d.d, count(*) filter (where x.status = 'succeeded') ok, count(*) filter (where x.status = 'failed') mal
            from generate_series(current_date - 6, current_date, interval '1 day') d(d)
            left join (select z.status, z.start_time from cron.job j join cron.job_run_details z on z.jobid = j.jobid where j.jobname = r.ref and z.start_time > current_date - 6) x on x.start_time >= d.d and x.start_time < d.d + interval '1 day'
            group by d.d) g) end) order by r.nombre), '[]'::jsonb) from privado.robots r));
end $f$;

create or replace function public.robot_cambiar(p_clave text, p_on boolean) returns void language plpgsql security definer set search_path to '' as $f$
begin
  perform privado.solo_admin();
  if not p_on and exists (select 1 from privado.robots where clave = p_clave and protegido) then raise exception 'Este robot protege la página y no se apaga desde aquí.'; end if;
  perform privado.robot_poner(p_clave, p_on);
  update privado.robots set pausado_hasta = null, por_pausa = false where clave = p_clave;
end $f$;

create or replace function public.robots_pausar_redes(p_hasta timestamptz) returns int language plpgsql security definer set search_path to '' as $f$
declare r record; n int := 0;
begin
  perform privado.solo_admin(); perform privado.robots_refrescar();
  if p_hasta is null then
    for r in select clave from privado.robots where por_pausa loop perform privado.robot_poner(r.clave, true); n := n + 1; end loop;
    update privado.robots set por_pausa = false, pausado_hasta = null where por_pausa;
    return n;
  end if;
  if p_hasta <= now() or p_hasta > now() + interval '60 days' then raise exception 'La fecha debe estar entre hoy y 60 días.'; end if;
  for r in select clave from privado.robots where es_redes and (encendido or por_pausa) loop
    perform privado.robot_poner(r.clave, false);
    update privado.robots set por_pausa = true, pausado_hasta = p_hasta where clave = r.clave; n := n + 1;
  end loop;
  return n;
end $f$;
create or replace function public.robots_ajustar(p_fallas boolean, p_resumen boolean) returns void language plpgsql security definer set search_path to '' as $f$
begin perform privado.solo_admin(); update privado.robots_ajustes set avisar_fallas = p_fallas, resumen = p_resumen where id = 1; end $f$;
create or replace function public.robots_probar_aviso() returns void language plpgsql security definer set search_path to '' as $f$
begin perform privado.solo_admin(); insert into privado.avisos_equipo(titulo, cuerpo, url, etiqueta) values ('Prueba del Centro de robots', 'Si lees esto, tus avisos funcionan.', '/admin?s=robots', 'robots-prueba'); end $f$;

revoke all on function privado.robots_refrescar(), privado.robot_poner(text,boolean), privado.robots_claude_sync(jsonb,boolean), privado.robots_por_aplicar(), privado.robot_aplicado(text,boolean), privado.robots_ronda(), privado.panel_resumen_manana(), privado.solo_admin() from public, anon, authenticated;
revoke all on function public.robots_panel(), public.robot_cambiar(text,boolean), public.robots_pausar_redes(timestamptz), public.robots_ajustar(boolean,boolean), public.robots_probar_aviso() from public, anon;
grant execute on function public.robots_panel(), public.robot_cambiar(text,boolean), public.robots_pausar_redes(timestamptz), public.robots_ajustar(boolean,boolean), public.robots_probar_aviso() to authenticated;
