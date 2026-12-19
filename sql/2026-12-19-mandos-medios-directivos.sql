-- Enlace Mandos Medios y Enlace Directivos (19 dic 2026). GENERADO por scripts/generar-sql-niveles.mjs desde src/lib/clasificacion.ts.
-- privado.nivel_puesto: mismo nivel que nivelDe() para Directivo, Gerencial y Supervisión (gana el patrón que aparece primero en el título).
-- Los demás niveles salen como 'Otro' (la base no los necesita).
create or replace function privado.nivel_puesto(titulo text, tipo text) returns text language sql immutable set search_path = '' as $f$
  with x as (select translate(lower(coalesce(titulo, '')), 'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou') as t)
  select case
    when tipo = 'Pasantía' or t ~ $rx$pasante|pasantia|practicante|trainee|\yintern\y|internship|\yco-op\y|aprendiz$rx$ then 'Pasantía'
    else coalesce((select n from (values
    ('Directivo', 0, regexp_instr(t, $rx$\ydirector(a|es)?\y|vicepresident|\yvp\y|\ypresidente|\yceo\y|\ycfo\y|\ycoo\y|\ycto\y|country manager|gerente (general|pais|de pais)|\ygeneral manager$rx$)),
    ('Gerencial', 1, regexp_instr(t, $rx$assistant (general )?manager|gerente|gerencia\y|sub ?gerente|sub ?director|\ymanager|head of|jef[ea] de (departamento|division|area|unidad|seccion)|encargad[oa](\/a|\(a\))? de (departamento|division|unidad|seccion)$rx$)),
    ('Supervisión', 2, regexp_instr(t, $rx$supervisor|coordinador|\ylider|\yleader|\ylead\y|\yjef[ea]s?\y|encargad|sous chef|\ychef\y(?! de partida)|capitan|gobernant|mayordom|capataz|maestro de obra$rx$)),
    ('Profesional', 3, regexp_instr(t, $rx$analista|analyst|ingenier|engineer|\ying\y|abogad|contador|\ymedic[oa]|doctor|odontolog|psicolog|arquitect|especialista|specialist|consultor|desarrollador|developer|programador|disenador|designer|ejecutiv|gestor|oficial(?! de (seguridad|proteccion|prevencion))|officer|auditor|docente|maestr[oa]|profesor|teacher|bioanalist|enfermer|farmaceutic|nutricionist|fisioterap|optometr|licenciad|planificador|comprador|buyer|community manager|project manager|account|product owner|scrum|strateg|redactor|editor|periodist|productor|investigador|defensor|trabajador(a)? social|administrador|tesorer|economista|actuari|expert$rx$)),
    ('Técnico y oficios', 4, regexp_instr(t, $rx$tecnic|tecnologo|\ytech\y|soporte|instalador|electricista|mecanic|refrigeracion|plomer|soldador|carpinter|ebanist|herrer|\ypintor|tapicer|albanil|instrumentista|dibujante|topograf|laboratorista|flebotom|paramedic|inspector|cocinero|cocinera|\ycook\y|panader|reposter|pasteler|carnicer|bartender|barista|estilista|stylist|peluquer|barber|manicur|pedicur|maquillad|champun|esteticista|masajista|gomer|decorad|fotograf|creador de contenido|terminador$rx$)),
    ('Asistencial', 5, regexp_instr(t, $rx$asistente|assistant(?! (general )?manager)|auxiliar(?! (de )?(almacen|limpieza|cocina|mantenimiento|fregado|panaderia|servicios|produccion|bodega|carga|suministros?|recepcion de mercancia|carniceria|despacho|ruta|instalacion|refrigeracion|montaje|tecnic))|secretari|recepcionista|digitador|archivista|oficinista|procesador de datos|clerk|paralegal|facturador$rx$)),
    ('Operativo', 6, regexp_instr(t, $rx$operari|operador|ayudante|auxiliar|chofer|conductor|driver|mensajer|delivery|repartid|motorista|montacarg|almacenista|despachador|empacador|estibador|cargador|seguridad(?! (y salud|industrial|ocupacional|en el trabajo))|vigilan|guardian|agente|conserje|limpieza|jardiner|camarist|houseman|steward|stuart|pasiller|gondoler|mercaderista|promotor|vendedor|cajer|mesero|mesera|camarer|\yhost|anfitri|botones|valet|salvavidas|socorrista|lavador|domestic|ninera|cuidador|utility|cobrador|representante|asesor|dependiente|personal de|personal para|recibidor|guardalmacen|ensamblador|armador|montador|costurer|cristaler|fregad|lavaplatos|obrer|\ypeon|jornalero|concierge|guest service|customer service|call center|teleoperador|patanista|gondolero|servicio al cliente|empleada$rx$))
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
           or (privado.nivel_puesto(v.titulo, v.tipo) = 'Supervisión' and ti !~ $rx$jef[ea](\/a)? de partida$rx$) then 'mandos-medios' end,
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
