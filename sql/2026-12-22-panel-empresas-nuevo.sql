-- Panel de empresas nuevo (22 dic 2026). Dos cosas, en este orden:
--
-- 1) ARREGLO: desde la mudanza del 2 de diciembre las empresas no podían guardar nada sobre sus candidatos («permission denied
--    for table aplicaciones»): ni pasarlos de paso, ni notas, ni estrellas, ni entrevistas. Faltaba el permiso de escritura.
--    Se da solo sobre las columnas que la empresa maneja; el nombre, el contacto y el CV de la persona siguen sin poder tocarse,
--    y las reglas de siempre (RLS) siguen limitando a cada empresa a lo suyo.
--    Con esto vuelven a salir los correos automáticos al candidato (invitación a entrevista, contratado, no siguió).
grant update (etapa, etapa_at, nota, puntaje, entrevista_at, entrevista_lugar, historial) on public.aplicaciones to authenticated;
grant update (asistio) on public.inscripciones_jornada to authenticated;

-- 2) NUEVO: aviso al celular o la computadora de la empresa cuando alguien aplica a su vacante.
--    Le llega a la cuenta dueña y a su equipo activo, solo si tocaron «Activar avisos» en su panel.
--    Usa la cola que ya existe (privado.avisos_equipo): /api/avisos-candidato la envía cada 10 minutos, de 7 a. m. a 9 p. m.
--    Hay un solo aviso sin enviar por persona: si aplican varias a la vez, se cuentan en el mismo.
--    Si algo falla aquí, la aplicación entra igual.
create or replace function privado.aviso_empresa_aplicacion() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
declare
  v record; r record; a record; n int;
  quien text := left(coalesce(nullif(btrim(new.nombre), ''), 'Una persona'), 60);
begin
  if not privado.aplicacion_gestionada(new.vacante_id) then return new; end if;
  select x.titulo, x.owner_id, x.empresa_id into v from vacantes x where x.id = new.vacante_id;
  for r in
    select u.user_id
      from (select v.owner_id as user_id
            union
            select m.user_id from empresa_miembros m where m.empresa_id = v.empresa_id and m.estado = 'activo' and m.user_id is not null) u
     where exists (select 1 from privado.suscripciones_push s where s.user_id = u.user_id)
  loop
    select x.id, x.creado into a from privado.avisos_equipo x
     where x.para_user = r.user_id and x.etiqueta = 'panel-aplicacion' and x.enviado_at is null
     order by x.creado limit 1;
    if a.id is null then
      insert into privado.avisos_equipo (titulo, cuerpo, url, etiqueta, para_user)
      values (left(quien || ' aplicó', 80), left('A tu vacante de ' || v.titulo || '. Mira su información y respóndele.', 200),
              '/panel?s=candidatos&c=' || new.id, 'panel-aplicacion', r.user_id);
    else
      select count(*) into n from aplicaciones p join vacantes w on w.id = p.vacante_id
       where w.owner_id = v.owner_id and p.created_at >= a.creado - interval '1 minute';
      update privado.avisos_equipo x
         set titulo = greatest(n, 2) || ' personas nuevas aplicaron', url = '/panel?s=candidatos&e=nuevo',
             cuerpo = left(quien || case when greatest(n, 2) = 2 then ' y 1 persona más' else ' y ' || (n - 1) || ' personas más' end || '. Revísalas en tu panel.', 200)
       where x.id = a.id;
    end if;
  end loop;
  return new;
exception when others then
  return new;
end $function$;
revoke all on function privado.aviso_empresa_aplicacion() from public, anon, authenticated;

drop trigger if exists tr_aviso_empresa on public.aplicaciones;
create trigger tr_aviso_empresa after insert on public.aplicaciones for each row execute function privado.aviso_empresa_aplicacion();

-- Para deshacer:
--   revoke update (etapa, etapa_at, nota, puntaje, entrevista_at, entrevista_lugar, historial) on public.aplicaciones from authenticated;
--   revoke update (asistio) on public.inscripciones_jornada from authenticated;
--   drop trigger if exists tr_aviso_empresa on public.aplicaciones; drop function if exists privado.aviso_empresa_aplicacion();
