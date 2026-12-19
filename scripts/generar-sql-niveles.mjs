// Genera sql/2026-12-19-mandos-medios-directivos.sql con la copia en la base de las reglas de NIVEL de
// src/lib/clasificacion.ts (privado.nivel_puesto) y las colecciones «mandos-medios» y «directivos».
// Uso: npx tsx scripts/generar-sql-niveles.mjs
import { writeFileSync } from "node:fs";
import { PASANTIA, PATRONES_NIVEL } from "../src/lib/clasificacion.ts";

const pg = (re) => re.source.replace(/\\b/g, "\\y");
const casos = PATRONES_NIVEL.map(([n, re]) => `    ('${n}', ${PATRONES_NIVEL.findIndex(([m]) => m === n)}, regexp_instr(t, $rx$${pg(re)}$rx$))`).join(",\n");

const sql = `-- Enlace Mandos Medios y Enlace Directivos (19 dic 2026). GENERADO por scripts/generar-sql-niveles.mjs desde src/lib/clasificacion.ts.
-- privado.nivel_puesto: mismo nivel que nivelDe() para Directivo, Gerencial y Supervisión (gana el patrón que aparece primero en el título).
-- Los demás niveles salen como 'Otro' (la base no los necesita).
create or replace function privado.nivel_puesto(titulo text, tipo text) returns text language sql immutable set search_path = '' as $f$
  with x as (select translate(lower(coalesce(titulo, '')), 'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou') as t)
  select case
    when tipo = 'Pasantía' or t ~ $rx$${pg(PASANTIA)}$rx$ then 'Pasantía'
    else coalesce((select n from (values
${casos}
    ) as p(n, orden, pos) where pos > 0 order by pos, orden limit 1), 'Otro')
  end from x
$f$;

do $d$
declare d text;
begin
  d := pg_get_functiondef('public.vacante_colecciones(public.vacantes)'::regprocedure);
  if position('liderazgo.ts' in d) > 0 then return; end if;
  d := replace(d, $o$    -- Enlace Salud (misma regla que src/lib/salud.ts, 19 dic 2026)$o$,
    $n$    -- Enlace Mandos Medios y Enlace Directivos (misma regla que src/lib/liderazgo.ts, 19 dic 2026)
    case when privado.nivel_puesto(v.titulo, v.tipo) = 'Gerencial'
           or (privado.nivel_puesto(v.titulo, v.tipo) = 'Supervisión' and ti !~ $rx$jef[ea](\\/a)? de partida$rx$) then 'mandos-medios' end,
    case when privado.nivel_puesto(v.titulo, v.tipo) = 'Directivo' then 'directivos' end,
    -- Enlace Salud (misma regla que src/lib/salud.ts, 19 dic 2026)$n$);
  if position('liderazgo.ts' in d) = 0 then raise exception 'no se encontró dónde poner mandos medios y directivos'; end if;
  execute d;
end $d$;

do $d$
declare d text;
begin
  d := pg_get_functiondef('public.suscribir_alerta(text,text,text,text)'::regprocedure);
  if position('''mandos-medios''' in d) > 0 then return; end if;
  d := replace(d, $o$'turismo','industria','salud')$o$, $n$'turismo','industria','salud','mandos-medios','directivos')$n$);
  if position('''mandos-medios''' in d) = 0 then raise exception 'no se encontró la lista de colecciones'; end if;
  execute d;
end $d$;

do $d$
declare d text;
begin
  d := pg_get_functiondef('privado.coleccion_nombre(text)'::regprocedure);
  if position('Enlace Directivos' in d) > 0 then return; end if;
  d := replace(d, $o$when 'industria' then 'Enlace Industria'$o$, $n$when 'industria' then 'Enlace Industria' when 'mandos-medios' then 'Enlace Mandos Medios' when 'directivos' then 'Enlace Directivos'$n$);
  if position('Enlace Directivos' in d) = 0 then raise exception 'no se encontró coleccion_nombre'; end if;
  execute d;
end $d$;

do $d$
declare d text;
begin
  d := pg_get_functiondef('privado.alertas_para_enviar_v3'::regproc);
  if position('''mandos-medios''' in d) > 0 then return; end if;
  d := replace(d, $o$when p.s_col in ('turismo', 'industria', 'salud')$o$, $n$when p.s_col in ('turismo', 'industria', 'salud', 'mandos-medios', 'directivos')$n$);
  if position('''mandos-medios''' in d) = 0 then raise exception 'no se encontró el enlace de ver todas'; end if;
  execute d;
end $d$;
`;
writeFileSync(new URL("../sql/2026-12-19-mandos-medios-directivos.sql", import.meta.url), sql);
console.log("listo");
