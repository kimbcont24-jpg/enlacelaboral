-- Se ejecuta EN SUPABASE PROPIO (rdsjrvryaoufnsxjnnow). Monta la base del sitio con el diseño y los datos
-- exactos que mandó Lovable al buzón mudanza.recibido. Los errores quedan en mudanza.log, no detienen el proceso.
create table if not exists mudanza.log (id bigserial primary key, paso text, objeto text, error text, at timestamptz default now());

create or replace function mudanza.filas(p_tabla text) returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(fila order by id), '[]'::jsonb) from mudanza.recibido where tabla = p_tabla
$$;

-- Inserta las filas de una tabla con las columnas que tienen ambas versiones (sin columnas generadas).
create or replace function mudanza.cargar(p_s text, p_t text, p_upsert boolean default false) returns int language plpgsql as $$
declare cols text; sets text; arr jsonb := mudanza.filas(p_s || '.' || p_t); n int;
begin
  if jsonb_array_length(arr) = 0 then return 0; end if;
  select string_agg(quote_ident(c.column_name), ',' order by c.ordinal_position),
         string_agg(format('%1$I = excluded.%1$I', c.column_name), ',' order by c.ordinal_position) filter (where c.column_name <> 'id')
    into cols, sets
  from information_schema.columns c
  where c.table_schema = p_s and c.table_name = p_t and c.is_generated = 'NEVER' and coalesce(c.identity_generation, '') <> 'ALWAYS'
    and c.column_name in (select jsonb_object_keys(arr->0));
  execute format('insert into %I.%I (%s) select %s from jsonb_populate_recordset(null::%I.%I, $1) %s',
    p_s, p_t, cols, cols, p_s, p_t,
    case when p_upsert then 'on conflict (id) do update set ' || sets else 'on conflict do nothing' end) using arr;
  get diagnostics n = row_count;
  return n;
end $$;

do $m$
declare r record; sql text; pas int; pendientes text[]; hechas text[] := '{}'; n int; err text;
begin
  set local check_function_bodies = off;

  -- 0) Quitar mi reconstrucción vacía (nada de esto tiene datos). La tabla vacantes del CRM se queda.
  drop policy if exists p_vacantes_publicas on public.vacantes; drop policy if exists p_vacantes_crear on public.vacantes;
  drop policy if exists p_vacantes_editar on public.vacantes; drop policy if exists p_vacantes_borrar on public.vacantes;
  drop policy if exists "admin sube flyers y blog" on storage.objects; drop policy if exists "empresa sube en su carpeta" on storage.objects;
  for r in select fila->>'s' s, fila->>'t' t from mudanza.recibido where tabla = '_rls' and not (fila->>'s' = 'public' and fila->>'t' = 'vacantes') loop
    execute format('drop table if exists %I.%I cascade', r.s, r.t);
  end loop;
  alter table public.vacantes drop constraint if exists vacantes_empresa_id_fkey, drop constraint if exists vacantes_owner_id_fkey;
  drop function if exists public.mi_dueno() cascade; drop function if exists privado.proteger_verificada() cascade; drop function if exists privado.es_admin() cascade;
  drop function if exists public.has_role(uuid, public.app_role) cascade;
  drop type if exists public.app_role cascade;
  revoke usage on schema privado from anon, authenticated;

  -- 1) Tipos
  for r in select fila->>'s' s, fila->>'nombre' nombre, fila->'valores' v from mudanza.recibido where tabla = '_tipos' loop
    begin
      execute format('create type %I.%I as enum (%s)', r.s, r.nombre, (select string_agg(quote_literal(x), ',') from jsonb_array_elements_text(r.v) x));
    exception when others then insert into mudanza.log (paso, objeto, error) values ('tipo', r.nombre, sqlerrm); end;
  end loop;

  -- 2) Secuencias usadas en valores por defecto
  for r in select distinct substring(fila->>'def' from 'nextval\(''([^'']+)''') sq from mudanza.recibido where tabla = '_columnas' and fila->>'def' like 'nextval(%' loop
    begin execute format('create sequence if not exists %s', r.sq); exception when others then insert into mudanza.log values (default, 'secuencia', r.sq, sqlerrm); end;
  end loop;

  -- 3) Tablas (vacantes: solo se le agregan las columnas que le falten)
  for r in select fila->>'s' s, fila->>'t' t from mudanza.recibido where tabla = '_rls' loop
    begin
      if r.s = 'public' and r.t = 'vacantes' then
        for sql in select format('alter table public.vacantes add column if not exists %I %s%s', c.fila->>'col', c.fila->>'tipo', coalesce(' default ' || (c.fila->>'def'), ''))
                   from mudanza.recibido c where c.tabla = '_columnas' and c.fila->>'s' = 'public' and c.fila->>'t' = 'vacantes' loop
          execute sql;
        end loop;
      else
        select format('create table %I.%I (%s)', r.s, r.t, string_agg(format('%I %s%s%s', c.fila->>'col', c.fila->>'tipo',
                 case when (c.fila->>'nn')::boolean then ' not null' else '' end, coalesce(' default ' || (c.fila->>'def'), '')), ', ' order by (c.fila->>'pos')::int))
          into sql from mudanza.recibido c where c.tabla = '_columnas' and c.fila->>'s' = r.s and c.fila->>'t' = r.t;
        execute sql;
      end if;
    exception when others then insert into mudanza.log values (default, 'tabla', r.s || '.' || r.t, sqlerrm);
    end;
  end loop;

  -- 4) Restricciones: primarias, únicas y checks primero; foráneas después
  for r in select fila->>'s' s, fila->>'t' t, fila->>'nombre' nombre, fila->>'def' def, fila->>'tipo' tipo from mudanza.recibido where tabla = '_restricciones'
           order by case fila->>'tipo' when 'p' then 1 when 'u' then 2 when 'c' then 3 when 'f' then 5 else 4 end loop
    begin
      if not exists (select 1 from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname = r.s and c.relname = r.t and k.conname = r.nombre)
         and not (r.s = 'public' and r.t = 'vacantes' and r.tipo = 'p') then
        execute format('alter table %I.%I add constraint %I %s', r.s, r.t, r.nombre, r.def);
      end if;
    exception when others then insert into mudanza.log values (default, 'restriccion', r.t || '.' || r.nombre, sqlerrm);
    end;
  end loop;

  -- 5) Índices
  for r in select fila->>'nombre' nombre, fila->>'def' def from mudanza.recibido where tabla = '_indices' loop
    begin
      execute regexp_replace(r.def, '^CREATE (UNIQUE )?INDEX ', 'CREATE \1INDEX IF NOT EXISTS ');
    exception when others then insert into mudanza.log values (default, 'indice', r.nombre, sqlerrm);
    end;
  end loop;

  -- 6) Datos. Cuentas primero (antes del disparador que crea perfiles), luego tablas en el orden que permitan las foráneas.
  begin perform mudanza.cargar('auth', 'users'); exception when others then insert into mudanza.log values (default, 'datos', 'auth.users', sqlerrm); end;
  begin perform mudanza.cargar('auth', 'identities'); exception when others then insert into mudanza.log values (default, 'datos', 'auth.identities', sqlerrm); end;
  begin
    perform mudanza.cargar('public', 'vacantes', true);
  exception when others then insert into mudanza.log values (default, 'datos', 'public.vacantes', sqlerrm); end;
  update public.vacantes set sincronizada = coalesce(sincronizada, now());  -- recalcula empresa y correos del CRM (disparador)
  select array_agg((fila->>'s') || '.' || (fila->>'t')) into pendientes from mudanza.recibido where tabla = '_rls' and not (fila->>'s' = 'public' and fila->>'t' = 'vacantes');
  for pas in 1..6 loop
    for r in select split_part(x, '.', 1) s, split_part(x, '.', 2) t, x from unnest(pendientes) x where not x = any(hechas) loop
      begin
        perform mudanza.cargar(r.s, r.t);
        hechas := hechas || r.x;
      exception when others then
        if pas = 6 then insert into mudanza.log values (default, 'datos', r.x, sqlerrm); end if;
      end;
    end loop;
  end loop;

  -- 7) Funciones (definición exacta de Lovable) y sus permisos
  for r in select fila->>'firma' firma, fila->>'def' def, fila->'acl' acl from mudanza.recibido where tabla = '_funciones' loop
    begin
      execute r.def;
      execute format('revoke all on function %s from public, anon, authenticated', r.firma);
      for sql in select distinct format('grant execute on function %s to %s', r.firma, a->>'rol') from jsonb_array_elements(coalesce(r.acl, '[]')) a
                 where a->>'priv' = 'EXECUTE' and a->>'rol' in ('public', 'anon', 'authenticated', 'service_role') loop
        execute sql;
      end loop;
    exception when others then insert into mudanza.log values (default, 'funcion', r.firma, sqlerrm);
    end;
  end loop;

  -- 8) Disparadores (incluye el de auth.users que crea perfil/empresa al registrarse)
  for r in select fila->>'s' s, fila->>'t' t, fila->>'nombre' nombre, fila->>'def' def from mudanza.recibido where tabla = '_disparadores' loop
    begin
      execute format('drop trigger if exists %I on %I.%I', r.nombre, r.s, r.t);
      execute r.def;
    exception when others then insert into mudanza.log values (default, 'disparador', r.t || '.' || r.nombre, sqlerrm);
    end;
  end loop;

  -- 9) RLS y políticas
  for r in select fila->>'s' s, fila->>'t' t from mudanza.recibido where tabla = '_rls' and (fila->>'rls')::boolean loop
    begin execute format('alter table %I.%I enable row level security', r.s, r.t); exception when others then insert into mudanza.log values (default, 'rls', r.t, sqlerrm); end;
  end loop;
  for r in select fila->>'schemaname' s, fila->>'tablename' t, fila->>'policyname' nombre, fila->>'permissive' perm, fila->>'cmd' cmd,
                  (select string_agg(case when x = 'public' then 'public' else quote_ident(x) end, ', ') from jsonb_array_elements_text(fila->'roles') x) roles,
                  fila->>'qual' qual, fila->>'with_check' wc
           from mudanza.recibido where tabla = '_politicas' loop
    begin
      execute format('drop policy if exists %I on %I.%I', r.nombre, r.s, r.t);
      execute format('create policy %I on %I.%I as %s for %s to %s%s%s', r.nombre, r.s, r.t, r.perm, r.cmd, r.roles,
        coalesce(' using (' || r.qual || ')', ''), coalesce(' with check (' || r.wc || ')', ''));
    exception when others then insert into mudanza.log values (default, 'politica', r.t || '.' || r.nombre, sqlerrm);
    end;
  end loop;

  -- 10) Permisos de tablas, igual que en Lovable
  for r in select distinct fila->>'s' s, fila->>'t' t from mudanza.recibido where tabla = '_rls' loop
    begin execute format('revoke all on %I.%I from anon, authenticated', r.s, r.t); exception when others then null; end;
  end loop;
  for r in select fila->>'s' s, fila->>'t' t, fila->>'rol' rol, fila->>'priv' priv from mudanza.recibido where tabla = '_permisos' loop
    begin execute format('grant %s on %I.%I to %I', r.priv, r.s, r.t, r.rol); exception when others then insert into mudanza.log values (default, 'permiso', r.t || ' ' || r.rol, sqlerrm); end;
  end loop;
  grant usage, select on all sequences in schema public to anon, authenticated;

  -- 11) Secuencias al día
  for r in select c.table_schema s, c.table_name t, c.column_name col, pg_get_serial_sequence(format('%I.%I', c.table_schema, c.table_name), c.column_name) sq
           from information_schema.columns c where c.table_schema in ('public', 'privado') and c.column_default like 'nextval(%' loop
    begin
      if r.sq is not null then execute format('select setval(%L, greatest((select coalesce(max(%I), 0) from %I.%I), 1))', r.sq, r.col, r.s, r.t); end if;
    exception when others then insert into mudanza.log values (default, 'secuencia', r.t, sqlerrm);
    end;
  end loop;

  -- 12) Lo que llegó por el respaldo mientras Lovable estuvo caída pasa a las tablas reales
  begin
    insert into public.borradores (origen, texto, titulo, empresa, provincia, contacto_nombre, contacto_email, contacto_telefono, fuente, created_at)
    select 'empresa', texto, titulo, empresa, provincia, contacto_nombre, contacto_email, contacto_telefono, 'Publicada por la empresa', created_at
    from public.respaldo_borradores where pasado_a_lovable is null;
    update public.respaldo_borradores set pasado_a_lovable = now() where pasado_a_lovable is null;
  exception when others then insert into mudanza.log values (default, 'respaldo', 'borradores', sqlerrm); end;
  begin
    insert into public.aplicaciones (id, vacante_id, nombre, contacto, mensaje, respuestas, correo_aviso, created_at)
    select id, vacante_id, nombre, contacto, mensaje, respuestas, correo_aviso, created_at from public.respaldo_aplicaciones where pasada_a_lovable is null
    on conflict do nothing;
    update public.respaldo_aplicaciones set pasada_a_lovable = now() where pasada_a_lovable is null;
  exception when others then insert into mudanza.log values (default, 'respaldo', 'aplicaciones', sqlerrm); end;
end $m$;

notify pgrst, 'reload schema';
select paso, objeto, error from mudanza.log order by id;
