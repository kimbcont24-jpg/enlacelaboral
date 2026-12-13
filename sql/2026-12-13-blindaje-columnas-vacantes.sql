-- 13 dic 2026 · Seguridad (aplicada en Supabase como migración blindaje_columnas_vacantes_13dic).
-- Antes: cualquiera con la llave pública podía descargar de /rest/v1/vacantes la columna `correos`
-- (2,210 correos de contacto de reclutadores), `renov_token`, `owner_id` y `empresa`.
-- Ahora el público solo ve las columnas que el sitio muestra. El código no lee esas columnas
-- (revisado: src/lib/vacantes.ts SELECT, src/server.ts, scripts/*), y el servidor y los cron usan service_role/postgres.
--
-- Para deshacer: grant select on public.vacantes to anon, authenticated;

revoke select on public.vacantes from anon;
grant select (id, titulo, area, provincia, modalidad, tipo, experiencia, descripcion, requisitos, etiquetas, estado, created_at,
  salario_min, salario_max, beneficios, destacada, empresa_id, preguntas, updated_at, verificada_at, destacada_hasta)
  on public.vacantes to anon;

revoke select on public.vacantes from authenticated;
grant select (id, titulo, area, provincia, modalidad, tipo, experiencia, descripcion, requisitos, etiquetas, estado, created_at,
  empresa, sincronizada, salario_min, salario_max, beneficios, destacada, empresa_id, owner_id, preguntas, updated_at, verificada_at, destacada_hasta)
  on public.vacantes to authenticated;

-- TRUNCATE salta las reglas de acceso (RLS): nadie de afuera lo necesita.
do $$ declare t record; begin
  for t in select schemaname, tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, trigger on %I.%I from anon, authenticated', t.schemaname, t.tablename);
  end loop;
end $$;

-- OJO para el futuro: si una tabla o columna nueva de vacantes debe verse en el sitio, hay que darle
-- grant select (columna) on public.vacantes to anon, authenticated;
