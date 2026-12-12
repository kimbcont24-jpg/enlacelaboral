// Genera sql/2026-12-12-clasificacion-areas.sql desde src/lib/clasificacion.ts (las mismas reglas en la base).
// Uso: node --experimental-strip-types scripts/generar-sql-areas.mjs
import { writeFileSync } from "node:fs";
const { REGLAS_AREA, NOMBRES_AREA } = await import("../src/lib/clasificacion.ts");
const q = (s) => `'${s.replace(/'/g, "''")}'`;
const pg = (re) => re.replace(/\\b/g, "\\y");
const casos = REGLAS_AREA.map(([a, re]) => `  if t ~ ${q(pg(re))} then return ${q(a)}; end if;`).join("\n");
const sql = `-- 12 dic 2026 · Nueva clasificación de áreas de Enlace Laboral (21 áreas).
-- ⚠️ ARCHIVO GENERADO por scripts/generar-sql-areas.mjs desde src/lib/clasificacion.ts. No editar a mano.

create or replace function public.clasificar_area(p_titulo text, p_area text default '')
returns text language plpgsql immutable as $$
declare
  t text := translate(lower(coalesce(p_titulo, '')), 'áéíóúüñàèìòù', 'aeiouunaeiou');
  validas text[] := array[${NOMBRES_AREA.map(q).join(", ")}];
  a text;
begin
${casos}
  -- Sin pistas en el título: se queda el área que traía, si es una de las 21.
  select v into a from unnest(validas) v where lower(v) = lower(trim(coalesce(p_area, ''))) limit 1;
  return coalesce(a, 'Otros');
end $$;

-- Al crear una vacante (o cambiarle el título) se clasifica sola. Si se cambia solo el área a mano, se respeta.
-- Las vacantes que publica la empresa desde su panel conservan el área que ella eligió.
create or replace function public.vacantes_clasificar_area() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.titulo is not distinct from old.titulo then return new; end if;
  if 'm:fuente:Publicada por la empresa' = any(coalesce(new.etiquetas, '{}')) and new.area = any(array[${NOMBRES_AREA.map(q).join(", ")}]) then return new; end if;
  new.area := public.clasificar_area(new.titulo, new.area);
  return new;
end $$;

drop trigger if exists vacantes_clasificar_area on public.vacantes;
create trigger vacantes_clasificar_area before insert or update of titulo on public.vacantes
  for each row execute function public.vacantes_clasificar_area();

-- Reclasificar lo que ya está cargado (con respaldo). Correr SOLO después de publicar el sitio con las 21 áreas.
create table if not exists privado.respaldo_area_20261212 as select id, area from public.vacantes;
update public.vacantes v set area = public.clasificar_area(v.titulo, v.area)
where not ('m:fuente:Publicada por la empresa' = any(coalesce(v.etiquetas, '{}')) and v.area = any(array[${NOMBRES_AREA.map(q).join(", ")}]))
  and v.area is distinct from public.clasificar_area(v.titulo, v.area);
-- Para deshacer: update public.vacantes v set area = r.area from privado.respaldo_area_20261212 r where r.id = v.id;
`;
writeFileSync(new URL("../sql/2026-12-12-clasificacion-areas.sql", import.meta.url), sql);
console.log("listo", REGLAS_AREA.length, "reglas");
