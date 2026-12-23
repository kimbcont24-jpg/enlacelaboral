-- Enlace Tech: suma servidores, informática, virtualización, Linux, Azure e integraciones; deja fuera diseño gráfico.
-- Misma regla que src/lib/tech.ts (PUESTO_TECH y NO_TECH).
do $do$
declare
  d text := pg_get_functiondef('public.vacante_colecciones(public.vacantes)'::regprocedure);
  a1 text := 'transformacion digital|engineer\y$rx$';
  a2 text := 'medios digitales|reportes regulatorios$rx$';
begin
  if (length(d) - length(replace(d, a1, ''))) <> length(a1) or (length(d) - length(replace(d, a2, ''))) <> length(a2) then
    raise exception 'La regla tech no está como se esperaba';
  end if;
  d := replace(d, a1, 'transformacion digital|engineer\y|\yservidores\y(?! public)|\yinformatic[ao]s?\y|virtualizacion|\ylinux\y|\yazure\y|windows server|integraciones$rx$');
  d := replace(d, a2, 'medios digitales|reportes regulatorios|disenador(\(?/?a\)?)? grafic|diseno grafico|graphic design$rx$');
  execute d;
end $do$;
