-- 28 nov 2026 · Aplicado en la base del sitio (Lovable Cloud, proyecto e91d0f08…).
-- Regla de Kim (18 nov): «experiencia previa / experiencia en X» sin años = «1-3 años».
-- Había 24 vacantes que decían «Sin experiencia» y en los requisitos pedían «Experiencia en …»
-- (pasaban el candado porque también mencionaban «estudiante»). El candidato veía una contradicción.

CREATE OR REPLACE FUNCTION privado.pide_experiencia_sin_tiempo(reqs text[]) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO '' AS $f$
  select exists (select 1 from unnest(coalesce(reqs,'{}')) q
    where q ~* '\mexperiencia\s+(previa|comprobable|comprobada|m[ií]nima|demostrable|laboral)?\s*(en|como|de|con|previa|comprobable|comprobada|m[ií]nima)\M|conocimiento previo de funciones|experiencia previa|a[ñn]os? de experiencia'
      and q !~* '(sin experiencia|no (se )?(requiere|necesita|exige|es necesaria|es indispensable)|deseabl|preferib|valorad|plus|no excluyente|no indispensable|menos de|hasta 1|opcional|ideal|pasante o|estudiante o|0\s*(-|a)\s*\d+\s*mes)');
$f$;

-- privado.experiencia_honesta(): igual que la del 23 nov, más un paso:
--   elsif privado.pide_experiencia_sin_tiempo(new.requisitos) then new.experiencia := '1-3 años';
-- (texto completo aplicado en la base; ver sql/2026-11-23-experiencia-con-tiempo.sql para la base)

-- Corrección hecha: 24 publicadas pasaron a «1-3 años» (Vendedor de Counter de Teselta quedó en «No indica»
-- porque dice «0-6 meses»).
-- Duplicados cerrados (misma empresa, mismo puesto, misma provincia, sin aplicaciones): 6
--   Velvety Mercaderista (Duarte, Santiago, Santo Domingo), Tokmakjian Limpieza temporal,
--   NowVision Vendedora Optómetra (La Romana), Defensa Pública concurso (copia de prensa).
