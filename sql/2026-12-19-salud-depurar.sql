-- Enlace Salud (19 dic 2026, pedido de Kim): fuera colegios, universidades, cuidado infantil y veterinarias
-- (Carol Morgan «Médico escolar»), un lugar en el nombre ya no hace a nadie de salud («próximo al Hospital…»)
-- y Nissha Medical Technologies va a Industria. Misma regla que src/lib/salud.ts y src/lib/industria.ts.
do $d$
declare d text;
begin
  d := pg_get_functiondef('public.vacante_colecciones(public.vacantes)'::regprocedure);
  if position('cuidado infantil' in d) > 0 then return; end if;
  d := replace(d, $o$and v.area is distinct from 'Belleza y Cuidado Personal'
              and (v.area = 'Salud' or emp ~ $rx$hospital(?!ity)$o$,
    $n$and v.area is distinct from 'Belleza y Cuidado Personal'
              and not emp ~ $rx$school|colegio|escuela|liceo|universidad|\yuapa\y|\ypucmm\y|\yintec\y|\yunibe\y|\yunphu\y|\yapec\y|\yuasd\y|\yitla\y|educa|cuidado infantil|guarderia|daycare|kinder|veterinari|\ycoaves$rx$
              and not ti ~ 'veterinari'
              and (v.area = 'Salud' or regexp_replace(emp, ',?\s*\y(proxim[oa]s?|cerca|frente|al lado|detras|esquina)\y.*$', '') ~ $rx$hospital(?!ity)$n$);
  if position('cuidado infantil' in d) = 0 then raise exception 'no se pudo depurar salud'; end if;
  d := replace(d, 'medtronic|', 'medtronic|nissha|');
  execute d;
end $d$;
