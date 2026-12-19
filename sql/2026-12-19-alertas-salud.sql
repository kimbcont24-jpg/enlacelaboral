-- Enlace Salud (19 dic 2026): alertas por sector «salud». Misma regla que src/lib/salud.ts.
do $d$
declare d text;
begin
  d := pg_get_functiondef('public.vacante_colecciones(public.vacantes)'::regprocedure);
  if position('''salud''' in d) > 0 then return; end if;
  d := replace(d, $o$  ], null) from b, r;$o$, $n$    -- Enlace Salud (misma regla que src/lib/salud.ts, 19 dic 2026)
    case when not (emp ~ r.emp_tur or ti ~ r.pue_tur) and not emp ~ r.emp_ind
              and (v.area = 'Salud' or emp ~ $rx$hospital(?!ity)|cl[ií]nic|policl[ií]nic|centro m[eé]dico|centro de salud|centro de atenci[oó]n primaria|laboratorio cl[ií]nico|laboratorio de referencia|amadita|diagn[oó]stic|imagenes|radiolog|banco de sangre|farmacia|pharmacy|\yfarma\y|farmaprix|farmavalue|farma value|farma extra|odontol|\ydental|[oó]ptic[oa]\y|centro [oó]ptico|rehabilitaci|fisio|geri[aá]tric|envejecient|hogar de ancianos|salud mental|psiqui|hemodi[aá]lisis|renal|oncol|materno|profamilia|cimer|cedimat|homs\y|corazones unidos|uni[oó]n m[eé]dica|\yars\y|senasa|serena salud|ser salud|vivamax|medipaz|alma ata|cemeco|\ysalud\y|m[eé]dic[oa]s?\y|medical$rx$ or ti ~ $rx$m[eé]dic[oa]\y|m[eé]dico\/a|enfermer|bioanal|flebotom|farmac[eé]utic|auxiliar de farmacia|dependiente de farmacia|regente|odont[oó]log|dentist|higienista dental|radi[oó]log|sonograf|tecn[oó]log[oa] (m[eé]dic|de imagen|en imagen)|imagenolog|fisioterap|terapeuta|terapia (f[ií]sica|ocupacional|del lenguaje|respiratoria)|rehabilitaci|nutricion|nutri[oó]log|psic[oó]log[oa] cl[ií]nic|param[eé]dic|camiller|cuidador|envejecient|geri[aá]tr|optometr|opt[oó]metr|pediatr|ginec|cardi[oó]log|dermat[oó]log|endocrin|anestesi|cirujan|intensivist|urgenci|emergenci[oó]log|laboratorio cl[ií]nico|visita m[eé]dica|visitador m[eé]dic|neumolog|gastroenter|otorrino|ur[oó]log|internista|bionalista|histotecn|citotecn$rx$) then 'salud' end
  ], null) from b, r;$n$);
  if position('''salud''' in d) = 0 then raise exception 'no se pudo agregar salud'; end if;
  -- la coma que falta entre el caso anterior y el nuevo
  d := replace(d, $o$then 'industria' end
    -- Enlace Salud$o$, $n$then 'industria' end,
    -- Enlace Salud$n$);
  execute d;
end $d$;

create or replace function privado.coleccion_nombre(c text) returns text language sql immutable as $f$
  select case c when 'sector-publico' then 'Sector público' when 'zonas-francas' then 'Zonas francas' when 'remoto' then 'Desde casa'
    when 'sin-experiencia' then 'Enlace Primer Empleo' when 'con-salario' then 'Con salario visible' when 'bilingues' then 'Bilingües'
    when 'turismo' then 'Enlace Turismo' when 'industria' then 'Enlace Industria' when 'salud' then 'Enlace Salud' end
$f$;

do $d$
declare d text;
begin
  d := pg_get_functiondef('public.suscribir_alerta(text, text, text, text)'::regprocedure);
  d := replace(d, $o$'turismo','industria')$o$, $n$'turismo','industria','salud')$n$);
  if position('''salud''' in d) = 0 then raise exception 'no se pudo permitir salud'; end if;
  execute d;
  d := pg_get_functiondef('privado.alertas_para_enviar_v3'::regproc);
  d := replace(d, $o$when p.s_col in ('turismo', 'industria') and$o$, $n$when p.s_col in ('turismo', 'industria', 'salud') and$n$);
  if position('''salud''' in d) = 0 then raise exception 'no se pudo enlazar salud'; end if;
  execute d;
end $d$;

-- Fuera las barberías y salones («The Hair Clinic»…): el área Belleza no es salud.
do $d$
declare d text;
begin
  d := pg_get_functiondef('public.vacante_colecciones(public.vacantes)'::regprocedure);
  if position('Belleza y Cuidado Personal' in d) > 0 then return; end if;
  d := replace(d, $o$    case when not (emp ~ r.emp_tur or ti ~ r.pue_tur) and not emp ~ r.emp_ind
              and (v.area = 'Salud'$o$, $n$    case when not (emp ~ r.emp_tur or ti ~ r.pue_tur) and not emp ~ r.emp_ind and v.area is distinct from 'Belleza y Cuidado Personal'
              and (v.area = 'Salud'$n$);
  execute d;
end $d$;
