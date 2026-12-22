-- Responderle a un candidato: un botón aparte y una confirmación (Kim, 22 dic 2026).
-- «Pon un botón que la empresa presione y confirme para retroalimentar… Hasta le vas a preguntar para confirmar, y ahí sí salen los correos.»
--
-- Cómo queda:
--   · Mover a alguien de paso no envía nada (sql/2026-12-22-nada-sale-solo.sql).
--   · Un correo sale solo si alguien de la empresa lo confirmó en la ventana «Responder»: queda quién, cuándo y con qué motivo.
--   · Entre la confirmación y el envío hay un margen para cancelar: 30 minutos si es un «no», 10 si es buena noticia.
--   · Un «no» sale de lunes a sábado, de 8 a. m. a 6 p. m. Nunca un domingo, ni el 24, 25 o 31 de diciembre, ni el 1 de enero.
--   · Nadie recibe dos veces el mismo «no».

alter table privado.avisos_candidato add column if not exists pedido_por uuid;
alter table privado.avisos_candidato add column if not exists datos jsonb;
comment on column privado.avisos_candidato.pedido_por is 'Quién de la empresa confirmó el envío. Sin esto, un aviso de entrevista, contratado, descartado o recordatorio no sale.';
comment on column privado.avisos_candidato.datos is 'Para un «no»: el motivo que la empresa quiso compartir (de una lista cerrada, sin texto libre).';

-- Por dónde se puede enterar esta persona: su correo o los avisos de su teléfono. Nulo si no dejó ninguno.
create or replace function privado.canal_candidato(a public.aplicaciones)
returns text language sql stable security definer set search_path to 'public' as $$
  select case
    when a.contacto ~* '^[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}$' or a.correo_aviso is not null
      or exists (select 1 from auth.users u where u.id = a.candidato_id and u.email is not null) then 'correo'
    when exists (select 1 from privado.suscripciones_push s
                  where (a.candidato_id is not null and s.user_id = a.candidato_id) or a.id = any(s.aplicaciones)) then 'telefono'
  end
$$;

-- La hora exacta en que va a salir una respuesta confirmada en p_desde. El envío corre cada 10 minutos.
create or replace function privado.hora_respuesta(p_tipo text, p_desde timestamptz default now())
returns timestamptz language plpgsql stable set search_path to 'public' as $$
declare
  tz constant text := 'America/Santo_Domingo';
  es_no boolean := p_tipo = 'descartado';
  abre time := case when es_no then time '08:00' else time '07:00' end;
  cierra time := case when es_no then time '18:00' else time '20:50' end;
  t timestamp := (p_desde + case when es_no then interval '30 minutes' else interval '10 minutes' end) at time zone tz;
begin
  t := date_bin('10 minutes', t + interval '10 minutes' - interval '1 microsecond', timestamp '2000-01-01');
  for i in 1..15 loop
    if t::time < abre then t := t::date + abre; end if;
    if t::time <= cierra and not (es_no and (extract(dow from t) = 0 or to_char(t, 'MM-DD') in ('12-24','12-25','12-31','01-01'))) then exit; end if;
    -- El próximo día, a primera hora de la mañana.
    t := (t::date + 1) + case when es_no then time '09:00' else abre end;
  end loop;
  return t at time zone tz;
end $$;

-- Lo que la empresa confirma. Con p_probar = true solo dice a quién le llegaría y a qué hora: no guarda ni envía nada.
create or replace function public.responder_candidatos(p_ids uuid[], p_tipo text, p_motivo text default null, p_probar boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  tz constant text := 'America/Santo_Domingo';
  -- Cuántos «no» salen por día en todo Enlace. El correo gratis da 100 al día y los códigos de acceso van primero; el resto sale el próximo día hábil.
  tope constant int := 40;
  d uuid := mi_dueno();
  r aplicaciones;
  v_listo timestamptz; v_dia date; n_dia int := 0; v_firma text; v_aviso timestamptz;
  v_evento jsonb;
  prog jsonb := '[]'; sin jsonb := '[]'; ya jsonb := '[]'; no_van jsonb := '[]';
begin
  if auth.uid() is null or d is null then raise exception 'Entra con la cuenta de tu empresa' using errcode = '42501'; end if;
  if p_tipo is null or p_tipo not in ('descartado','entrevista','contratado') then raise exception 'Respuesta desconocida' using errcode = '22023'; end if;
  if p_motivo is not null and (p_tipo <> 'descartado' or p_motivo not in ('cubierto','cancelada','requisito','experiencia','condiciones')) then raise exception 'Motivo desconocido' using errcode = '22023'; end if;
  if coalesce(cardinality(p_ids), 0) not between 1 and 300 then raise exception 'Elige entre 1 y 300 personas' using errcode = '22023'; end if;
  if not p_probar then perform pg_advisory_xact_lock(hashtext('responder_candidatos')); end if;

  v_listo := privado.hora_respuesta(p_tipo);
  v_evento := jsonb_build_object('t', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'tipo', 'respuesta',
      'texto', case p_tipo when 'descartado' then 'Confirmaste enviarle la respuesta: no sigue en el proceso' when 'entrevista' then 'Confirmaste enviarle la invitación a la entrevista' else 'Confirmaste enviarle la buena noticia' end)
    || case when d <> auth.uid() then jsonb_build_object('por', split_part(coalesce(auth.jwt()->>'email', ''), '@', 1)) else '{}'::jsonb end;

  for r in select a.* from aplicaciones a join vacantes v on v.id = a.vacante_id
            where a.id = any(p_ids) and v.owner_id = d and privado.aplicacion_gestionada(v.id)
            order by a.created_at, a.id
  loop
    -- Al enviar, la decisión tiene que ser la que está guardada en el panel.
    if not p_probar and r.etapa is distinct from p_tipo then no_van := no_van || to_jsonb(r.id); continue; end if;
    if privado.canal_candidato(r) is null then sin := sin || to_jsonb(r.id); continue; end if;
    v_firma := case when p_tipo = 'entrevista' then coalesce(r.entrevista_at::text, '') else '' end;
    if exists (select 1 from privado.avisos_candidato q where q.tipo = p_tipo and q.ref_id = r.id and q.firma = v_firma and (q.enviado_at is not null or not q.cancelado)) then ya := ya || to_jsonb(r.id); continue; end if;

    if p_tipo = 'descartado' then
      loop
        if v_dia is distinct from (v_listo at time zone tz)::date then
          v_dia := (v_listo at time zone tz)::date;
          select count(*) into n_dia from privado.avisos_candidato q
           where q.tipo = 'descartado' and (q.enviado_at is not null or not q.cancelado) and (coalesce(q.enviado_at, q.listo_at) at time zone tz)::date = v_dia;
        end if;
        exit when n_dia < tope;
        v_listo := privado.hora_respuesta('descartado', ((v_dia + 1) + time '08:30') at time zone tz);
      end loop;
      n_dia := n_dia + 1;
    elsif p_tipo = 'entrevista' and (r.entrevista_at is null or r.entrevista_at <= v_listo) then
      no_van := no_van || to_jsonb(r.id); continue; -- la cita es antes de que el correo alcance a salir
    end if;

    if not p_probar then
      insert into privado.avisos_candidato (tipo, ref_id, firma, listo_at, pedido_por, datos)
      values (p_tipo, r.id, v_firma, v_listo, auth.uid(), case when p_motivo is not null then jsonb_build_object('motivo', p_motivo) end)
      on conflict (tipo, ref_id, firma) do update
        set listo_at = excluded.listo_at, pedido_por = excluded.pedido_por, datos = excluded.datos, cancelado = false, motivo = null, creado = now()
        where avisos_candidato.enviado_at is null;
      -- Con la invitación confirmada va también el recordatorio: el día antes, a las 4 de la tarde.
      if p_tipo = 'entrevista' then
        v_aviso := ((r.entrevista_at at time zone tz)::date - 1 + time '16:00') at time zone tz;
        if v_aviso > v_listo + interval '3 hours' then
          insert into privado.avisos_candidato (tipo, ref_id, firma, listo_at, pedido_por) values ('recordatorio', r.id, v_firma, v_aviso, auth.uid())
          on conflict (tipo, ref_id, firma) do update set listo_at = excluded.listo_at, pedido_por = excluded.pedido_por, cancelado = false, motivo = null
            where avisos_candidato.enviado_at is null;
        end if;
      end if;
      update aplicaciones set historial = (case when jsonb_typeof(historial) = 'array' then historial else '[]'::jsonb end) || jsonb_build_array(v_evento) where id = r.id;
    end if;
    prog := prog || jsonb_build_object('id', r.id, 'cuando', v_listo);
  end loop;
  return jsonb_build_object('programadas', prog, 'sin_canal', sin, 'ya', ya, 'no_van', no_van, 'evento', v_evento);
end $$;

-- Arrepentirse a tiempo: mientras no llegue la hora, la empresa puede cancelar.
create or replace function public.cancelar_respuestas(p_ids uuid[])
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare d uuid := mi_dueno(); v_ids uuid[]; v_citas uuid[]; v_evento jsonb;
begin
  if auth.uid() is null or d is null then raise exception 'Entra con la cuenta de tu empresa' using errcode = '42501'; end if;
  with c as (
    update privado.avisos_candidato q set cancelado = true, motivo = 'cancelado_por_empresa'
      from aplicaciones a join vacantes v on v.id = a.vacante_id
     where q.ref_id = a.id and a.id = any(p_ids) and v.owner_id = d and q.tipo in ('descartado','entrevista','contratado')
       and q.enviado_at is null and not q.cancelado and q.listo_at > now()
    returning q.ref_id, q.tipo)
  select coalesce(array_agg(distinct ref_id), '{}'), coalesce(array_agg(distinct ref_id) filter (where tipo = 'entrevista'), '{}') into v_ids, v_citas from c;
  update privado.avisos_candidato set cancelado = true, motivo = 'cancelado_por_empresa'
   where tipo = 'recordatorio' and ref_id = any(v_citas) and enviado_at is null and not cancelado;
  v_evento := jsonb_build_object('t', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'tipo', 'respuesta', 'texto', 'Cancelaste el envío antes de que saliera')
    || case when d <> auth.uid() then jsonb_build_object('por', split_part(coalesce(auth.jwt()->>'email', ''), '@', 1)) else '{}'::jsonb end;
  update aplicaciones set historial = (case when jsonb_typeof(historial) = 'array' then historial else '[]'::jsonb end) || jsonb_build_array(v_evento) where id = any(v_ids);
  return jsonb_build_object('canceladas', to_jsonb(v_ids), 'evento', v_evento);
end $$;

-- Lo que sabe cada candidato, para enseñarlo en el panel: por dónde se entera y qué se le ha enviado o está por salir.
-- A la empresa no se le dice cuál es el correo de la persona, solo que lo dejó.
create or replace function public.respuestas_panel()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_object_agg(a.id, jsonb_strip_nulls(jsonb_build_object(
      'canal', privado.canal_candidato(a),
      'avisos', (select jsonb_object_agg(q.tipo, jsonb_build_object('estado', case when q.enviado_at is not null then 'enviada' when q.cancelado then 'fallo' else 'programada' end, 'cuando', coalesce(q.enviado_at, q.listo_at)))
                   from privado.avisos_candidato q
                  where q.ref_id = a.id and q.tipo in ('descartado','entrevista','contratado')
                    and (q.tipo <> 'entrevista' or q.firma = coalesce(a.entrevista_at::text, ''))
                    and (q.enviado_at is not null or not q.cancelado or q.motivo in ('vencido','sin_correo')))))), '{}'::jsonb)
    from aplicaciones a join vacantes v on v.id = a.vacante_id
   where auth.uid() is not null and v.owner_id = mi_dueno() and privado.aplicacion_gestionada(v.id)
$$;

revoke all on function privado.canal_candidato(public.aplicaciones), privado.hora_respuesta(text, timestamptz) from public, anon, authenticated;
revoke all on function public.responder_candidatos(uuid[], text, text, boolean), public.cancelar_respuestas(uuid[]), public.respuestas_panel() from public, anon;
grant execute on function public.responder_candidatos(uuid[], text, text, boolean), public.cancelar_respuestas(uuid[]), public.respuestas_panel() to authenticated;

-- El que entrega los correos lleva su propio candado: lo que nadie confirmó no sale, venga de donde venga. Y ahora pasa el motivo.
create or replace function public.avisos_pendientes(p_clave text, p_max integer default 20)
returns table (id uuid, tipo text, correo text, nombre text, puesto text, empresa text, vacante_id uuid, entrevista_at timestamptz, entrevista_lugar text, mensaje text, datos jsonb, push jsonb)
language plpgsql security definer set search_path to 'public' as $$
begin
  if not exists (select 1 from privado.claves k where k.nombre = 'avisos' and k.valor = p_clave) then raise exception 'clave'; end if;
  update privado.avisos_candidato q set cancelado = true, motivo = 'sin_confirmar'
   where q.enviado_at is null and not q.cancelado and q.tipo in ('entrevista','contratado','descartado','recordatorio') and q.pedido_por is null;
  update privado.avisos_candidato q set cancelado = true, motivo = 'ya_no_aplica'
   where q.enviado_at is null and not q.cancelado and q.listo_at <= now() and q.tipo not in ('invitacion','cv')
     and not exists (select 1 from aplicaciones a where a.id = q.ref_id
                      and a.etapa = case when q.tipo = 'recordatorio' then 'entrevista' else q.tipo end
                      and (q.tipo not in ('entrevista','recordatorio') or coalesce(a.entrevista_at::text, '') = q.firma)
                      and (q.tipo not in ('entrevista','recordatorio') or a.entrevista_at > now()));
  update privado.avisos_candidato q set cancelado = true, motivo = 'ya_no_aplica'
   where q.enviado_at is null and not q.cancelado and q.tipo = 'invitacion'
     and not exists (select 1 from invitaciones i join vacantes v on v.id = i.vacante_id where i.id = q.ref_id and v.estado = 'publicada' and coalesce(i.estado, 'enviada') not in ('rechazada','aceptada'));
  update privado.avisos_candidato q set cancelado = true, motivo = 'cv_al_dia'
   where q.enviado_at is null and not q.cancelado and q.tipo = 'cv'
     and not exists (select 1 from candidatos c where c.user_id = q.ref_id and cardinality(privado.cv_faltan(c.cv)) > 0 and c.updated_at < now() - interval '2 days');
  update privado.avisos_candidato q set cancelado = true, motivo = 'vencido'
   where q.enviado_at is null and not q.cancelado and q.listo_at < now() - interval '3 days';
  return query
  with listos as (
    select q.* from privado.avisos_candidato q
     where q.enviado_at is null and not q.cancelado and q.listo_at <= now()
     order by q.listo_at limit greatest(1, least(p_max, 50))
  ), filas as (
    select l.id, l.tipo,
      coalesce(case when a.contacto ~* '^[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}$' then lower(trim(a.contacto)) end,
               a.correo_aviso,
               (select lower(u.email) from auth.users u where u.id = a.candidato_id)) as correo,
      split_part(trim(a.nombre), ' ', 1) as nombre, v.titulo, coalesce(e.nombre, 'La empresa') as empresa, v.id as vacante_id,
      a.entrevista_at, a.entrevista_lugar, null::text as mensaje, l.datos, a.candidato_id as uid, a.id as apl
    from listos l join aplicaciones a on a.id = l.ref_id join vacantes v on v.id = a.vacante_id left join empresas e on e.id = v.empresa_id
    where l.tipo not in ('invitacion','cv')
    union all
    select l.id, l.tipo, (select lower(u.email) from auth.users u where u.id = i.candidato_id),
      split_part(trim(coalesce(c.cv->>'nombre', '')), ' ', 1), v.titulo, coalesce(e.nombre, 'Una empresa'), v.id,
      null, null, i.mensaje, null, i.candidato_id, null::uuid
    from listos l join invitaciones i on i.id = l.ref_id join vacantes v on v.id = i.vacante_id
      left join empresas e on e.id = i.empresa_id left join candidatos c on c.user_id = i.candidato_id
    where l.tipo = 'invitacion'
    union all
    select l.id, l.tipo, (select lower(u.email) from auth.users u where u.id = c.user_id),
      split_part(trim(coalesce(c.cv->>'nombre', '')), ' ', 1), coalesce(c.cv->>'puesto', ''), '', null::uuid,
      null, null, null,
      jsonb_build_object('faltan', to_jsonb(privado.cv_faltan(c.cv)), 'segundo', l.firma = '2'), c.user_id, null::uuid
    from listos l join candidatos c on c.user_id = l.ref_id
    where l.tipo = 'cv'
  ), con_push as (
    select f.*, (select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
                   from privado.suscripciones_push s
                  where (f.uid is not null and s.user_id = f.uid) or (f.apl is not null and f.apl = any(s.aplicaciones))) as push
      from filas f
  ), sin_canal as (
    update privado.avisos_candidato q set cancelado = true, motivo = 'sin_correo'
      from con_push f where q.id = f.id and f.correo is null and f.push is null returning q.id
  )
  select f.id, f.tipo, f.correo, f.nombre, f.titulo, f.empresa, f.vacante_id, f.entrevista_at, f.entrevista_lugar, f.mensaje, f.datos, f.push
    from con_push f where f.correo is not null or f.push is not null;
end $$;
