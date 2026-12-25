-- Salud de lo publicado (solo lectura). Lo corre el revisor de borradores en cada pasada.
-- Lo que diga «contra el flyer»: abrir m:imagen, comparar y corregir solo lo que el lector dañó. No reescribir lo que la empresa escribió.
-- «via = cuenta» sin forma de aplicar es normal: se aplica en el panel de la empresa.
with v as (
  select id, titulo, empresa, via, created_at, descripcion, correos, requisitos,
    exists (select 1 from unnest(requisitos) r where r ~* '(\s(de|del|la|el|los|las|y|e|o|u|en|con|para|por|al|su)|,)$') partida,
    exists (select 1 from unnest(requisitos) r where r ~* '^\W*((aplica|post[uú]late)(\s+(aqu.|agu.|ya|ahora|hoy))?|(interesad[oa]s\s+)?(env[ií]a(r|nos)?|m[aá]nda(nos)?)\s+(tu|su|el)?\s*(cv|curr[ií]cul\w*))\W*$') boton,
    exists (select 1 from unnest(requisitos) r where r ~* '^\W*(masculino|femenin[oa]|hombres?|mujer(es)?)\W*$') sexo,
    (requisitos::text || coalesce(descripcion,'')) ~ '\y(IDOPPRI|IDOPRIL|TSsS|INF0TEP)\y' or coalesce(descripcion,'') ~ '(^|\n)(e|L|do») [A-ZÁÉÍÓÚÑ][a-záéíóúñ]' basura,
    (select substr(e,11) from unnest(etiquetas) e where e like 'm:aplicar:%' limit 1) ap
  from public.vacantes where estado = 'publicada' and created_at > now() - interval '7 days'
), p as (
  select v.*, concat_ws(' ', ap, array_to_string(correos,' ')) k from v
)
select id, titulo, empresa, via, ap, array_remove(array[
  case when via is distinct from 'cuenta' and btrim(k) = '' then 'sin forma de aplicar' end,
  case when k ~* '@(gmai[^l]|gmal|gmial|gmaill|gnail|hotmai[^l]|hotmal|outlok|yaho\.)' or k ~* '@[^ ]*\.(con|cm|comm|co\.do|com\.d|com\.de)\y' then 'correo mal escrito' end,
  case when k ~* '[a-z0-9](gmail|hotmail)\.com' and k !~* '@(gmail|hotmail)\.com' then 'correo sin @' end,
  case when descripcion ~* '[a-z0-9.](gmail|hotmail)\.com' and descripcion !~* '@(gmail|hotmail)\.com' then 'texto con correo sin @' end,
  case when titulo ~* '^\W*(únete|sé parte|requisitos|estamos|buscamos|forma parte|\(\d|quieres)' or length(titulo) < 4 or titulo ~ '[%{}|]' then 'puesto dudoso' end,
  case when coalesce(btrim(empresa),'') ~* '^(conocimientos|buscamos|requisitos|únete|tu empresa|…)' then 'empresa dudosa' end,
  case when btrim(coalesce(descripcion,'')) = '' then 'sin descripción' end,
  case when partida then 'requisito partido en dos: corregir contra el flyer' end,
  case when boton then '«Aplica aquí» o «Envía tu CV» entre los requisitos: quitarlo' end,
  case when sexo then 'pide un sexo en los requisitos: quitarlo, y el flyer también' end,
  case when basura then 'letras mal leídas: corregir contra el flyer' end
], null) problemas
from p where (via is distinct from 'cuenta' and btrim(k) = '')
  or k ~* '@(gmai[^l]|gmal|gmial|gmaill|gnail|hotmai[^l]|hotmal|outlok|yaho\.)' or k ~* '@[^ ]*\.(con|cm|comm|co\.do|com\.d|com\.de)\y'
  or (k ~* '[a-z0-9](gmail|hotmail)\.com' and k !~* '@(gmail|hotmail)\.com')
  or (descripcion ~* '[a-z0-9.](gmail|hotmail)\.com' and descripcion !~* '@(gmail|hotmail)\.com')
  or titulo ~* '^\W*(únete|sé parte|requisitos|estamos|buscamos|forma parte|\(\d|quieres)' or length(titulo) < 4 or titulo ~ '[%{}|]'
  or coalesce(btrim(empresa),'') ~* '^(conocimientos|buscamos|requisitos|únete|tu empresa|…)' or btrim(coalesce(descripcion,'')) = ''
  or partida or boton or sexo or basura
order by created_at desc limit 50;
