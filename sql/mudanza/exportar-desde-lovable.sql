-- Se ejecuta EN LA BASE DE LOVABLE (query_database). Manda todo, por lotes, al buzón de Supabase propio
-- (public.mudanza_recibir en rdsjrvryaoufnsxjnnow) usando pg_net. La clave va en :TOKEN.
do $mud$
declare
  u text := 'https://rdsjrvryaoufnsxjnnow.supabase.co/rest/v1/rpc/mudanza_recibir';
  h jsonb := jsonb_build_object('apikey', 'sb_publishable_nEbr1Ao31lHSJTCtoiQa8Q_bd-xl4qv', 'content-type', 'application/json');
  tok text := ':TOKEN';
  t record; n bigint; i int; lote jsonb; enviados int := 0;
  procedure_dummy int;
begin
  -- 1) Datos de cada tabla de public y privado, y cuentas
  for t in
    select n.nspname s, c.relname r from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where c.relkind = 'r' and n.nspname in ('public', 'privado')
    union all select 'auth', 'users' union all select 'auth', 'identities'
    order by 1, 2
  loop
    execute format('select count(*) from %I.%I', t.s, t.r) into n;
    i := 0;
    while i * 200 < n loop
      execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]'') from (select * from %I.%I order by ctid offset %s limit 200) x', t.s, t.r, i * 200) into lote;
      perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000,
        body := jsonb_build_object('p_token', tok, 'p_tabla', t.s || '.' || t.r, 'p_lote', i, 'p_filas', lote));
      i := i + 1; enviados := enviados + 1;
    end loop;
    perform net.http_post(url := u, headers := h, body := jsonb_build_object('p_token', tok, 'p_tabla', '_conteo', 'p_lote', 0, 'p_filas', jsonb_build_array(jsonb_build_object('tabla', t.s || '.' || t.r, 'filas', n))));
  end loop;

  -- 2) Diseño: columnas, restricciones, índices, funciones, disparadores, políticas, permisos, cron, almacenamiento
  perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_columnas', 'p_lote', 0, 'p_filas',
    (select jsonb_agg(jsonb_build_object('s', n.nspname, 't', c.relname, 'col', a.attname, 'tipo', format_type(a.atttypid, a.atttypmod), 'nn', a.attnotnull, 'def', pg_get_expr(d.adbin, d.adrelid), 'pos', a.attnum))
     from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
     where c.relkind = 'r' and n.nspname in ('public', 'privado') and a.attnum > 0 and not a.attisdropped)));
  perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_restricciones', 'p_lote', 0, 'p_filas',
    (select jsonb_agg(jsonb_build_object('s', n.nspname, 't', c.relname, 'nombre', k.conname, 'tipo', k.contype, 'def', pg_get_constraintdef(k.oid)))
     from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'privado'))));
  perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_indices', 'p_lote', 0, 'p_filas',
    (select jsonb_agg(jsonb_build_object('s', schemaname, 't', tablename, 'nombre', indexname, 'def', indexdef)) from pg_indexes where schemaname in ('public', 'privado'))));
  perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_tipos', 'p_lote', 0, 'p_filas',
    (select jsonb_agg(jsonb_build_object('s', n.nspname, 'nombre', t.typname, 'valores', (select jsonb_agg(e.enumlabel order by e.enumsortorder) from pg_enum e where e.enumtypid = t.oid)))
     from pg_type t join pg_namespace n on n.oid = t.typnamespace where t.typtype = 'e' and n.nspname in ('public', 'privado'))));
  for i in 0..9 loop
    perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_funciones', 'p_lote', i, 'p_filas',
      (select coalesce(jsonb_agg(jsonb_build_object('s', n.nspname, 'nombre', p.proname, 'firma', p.oid::regprocedure::text, 'def', pg_get_functiondef(p.oid),
         'acl', (select jsonb_agg(jsonb_build_object('rol', coalesce(r.rolname, 'public'), 'priv', x.privilege_type)) from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x left join pg_roles r on r.oid = x.grantee))), '[]')
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public', 'privado') and p.prokind in ('f', 'p') and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
         and abs(hashtext(p.oid::text)) % 10 = i)));
  end loop;
  perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_disparadores', 'p_lote', 0, 'p_filas',
    (select coalesce(jsonb_agg(jsonb_build_object('s', n.nspname, 't', c.relname, 'nombre', g.tgname, 'def', pg_get_triggerdef(g.oid))), '[]')
     from pg_trigger g join pg_class c on c.oid = g.tgrelid join pg_namespace n on n.oid = c.relnamespace where not g.tgisinternal and (n.nspname in ('public', 'privado') or (n.nspname = 'auth' and c.relname = 'users')))));
  perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_politicas', 'p_lote', 0, 'p_filas',
    (select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname in ('public', 'privado', 'storage'))));
  perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_rls', 'p_lote', 0, 'p_filas',
    (select jsonb_agg(jsonb_build_object('s', n.nspname, 't', c.relname, 'rls', c.relrowsecurity)) from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and n.nspname in ('public', 'privado'))));
  perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_permisos', 'p_lote', 0, 'p_filas',
    (select jsonb_agg(jsonb_build_object('s', table_schema, 't', table_name, 'rol', grantee, 'priv', privilege_type)) from information_schema.role_table_grants where table_schema in ('public', 'privado') and grantee in ('anon', 'authenticated', 'service_role'))));
  perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_cron', 'p_lote', 0, 'p_filas',
    (select coalesce(jsonb_agg(jsonb_build_object('nombre', jobname, 'horario', schedule, 'orden', command, 'activo', active)), '[]') from cron.job)));
  perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_buckets', 'p_lote', 0, 'p_filas',
    (select coalesce(jsonb_agg(to_jsonb(b)), '[]') from storage.buckets b)));
  perform net.http_post(url := u, headers := h, timeout_milliseconds := 60000, body := jsonb_build_object('p_token', tok, 'p_tabla', '_archivos', 'p_lote', 0, 'p_filas',
    (select coalesce(jsonb_agg(jsonb_build_object('bucket', bucket_id, 'nombre', name, 'tam', metadata->>'size', 'tipo', metadata->>'mimetype')), '[]') from storage.objects)));
  raise notice 'lotes de datos enviados: %', enviados;
end $mud$;
