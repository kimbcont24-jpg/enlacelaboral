-- Enlace Primer Empleo (19 dic 2026): la colección «sin-experiencia» usa la misma regla que src/lib/primer-empleo.ts
-- (pasantías, vacantes sin experiencia y puestos de entrada abiertos a estudiantes; fuera los puestos de mando).
do $d$
declare d text;
begin
  d := pg_get_functiondef('public.vacante_colecciones(public.vacantes)'::regprocedure);
  if position('primer-empleo.ts' in d) > 0 then return; end if;
  d := replace(d, $o$    case when v.experiencia = 'Sin experiencia' or 'incl:primer-empleo' = any(tags) then 'sin-experiencia' end,$o$,
    $n$    -- Primer empleo (misma regla que src/lib/primer-empleo.ts, 19 dic 2026)
    case when v.tipo = 'Pasantía' or ti ~ $rx$pasante|pasantia|practicante|trainee|\yintern\y|internship|aprendiz$rx$ then 'sin-experiencia'
         when ti ~ $rx$senior|\ysr\y|encargad|\ylider|supervis|gerente|jef[ea]\y|coordinador|director|manager|gobernant$rx$ then null
         when v.experiencia = 'Sin experiencia' or 'incl:primer-empleo' = any(tags) then 'sin-experiencia'
         when v.experiencia in ('1-3 años', '3+ años', '3 años') then null
         when translate(lower(concat_ws(' ', v.descripcion, array_to_string(v.requisitos, ' '))), 'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou') ~ $rx$no (se )?(requiere|necesita|exige|es necesari[ao]) experiencia|con o sin experiencia|no importa (si no tienes |la )?experiencia|no necesitas experiencia|sin experiencia previa|primer empleo|recien graduad$rx$ then 'sin-experiencia'
         when ('incl:estudiantes' = any(tags) or translate(lower(concat_ws(' ', v.descripcion, array_to_string(v.requisitos, ' '))), 'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou') ~ $rx$estudiantes? (universitari|de termino|activ|de ultimo|de la carrera)|cursando|estudiando$rx$)
              and ti ~ $rx$auxiliar|asistente|representante|cajer|recepcion|mercaderista|agente|promotor|vendedor|digitador|operari|ayudante|mensajer|soporte|atencion|servicio al cliente|call center|telemarketing|encuestador|anfitri|host|mesero|camarer|barista|dependiente$rx$ and ti !~ $rx$senior|\ysr\y|principal|encargad|lider|supervis|gerente|jef[ea]|coordinador|director|especialista|manager|analista$rx$ then 'sin-experiencia' end,$n$);
  if position('primer-empleo.ts' in d) = 0 then raise exception 'no se encontró la regla de sin-experiencia'; end if;
  execute d;
end $d$;

create or replace function privado.coleccion_nombre(c text) returns text language sql immutable as $f$
  select case c when 'sector-publico' then 'Sector público' when 'zonas-francas' then 'Zonas francas' when 'remoto' then 'Desde casa'
    when 'sin-experiencia' then 'Enlace Primer Empleo' when 'con-salario' then 'Con salario visible' when 'bilingues' then 'Bilingües'
    when 'turismo' then 'Enlace Turismo' when 'industria' then 'Enlace Industria' end
$f$;

do $d$
declare d text;
begin
  d := pg_get_functiondef('privado.alertas_para_enviar_v3'::regproc);
  if position('''/primer-empleo''' in d) > 0 then return; end if;
  d := replace(d, $o$        when p.s_col in ('turismo', 'industria') and p.s_area is null and p.s_prov is null then sitio || '/' || p.s_col$o$,
    $n$        when p.s_col in ('turismo', 'industria') and p.s_area is null and p.s_prov is null then sitio || '/' || p.s_col
        when p.s_col = 'sin-experiencia' and p.s_area is null and p.s_prov is null then sitio || '/primer-empleo'$n$);
  if position('''/primer-empleo''' in d) = 0 then raise exception 'no se encontró el enlace de ver todas'; end if;
  execute d;
end $d$;
