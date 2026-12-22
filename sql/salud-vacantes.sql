-- Salud de lo publicado (solo lectura). Lo corre el revisor de borradores en cada pasada.
-- «via = cuenta» sin forma de aplicar es normal: se aplica en el panel de la empresa.
with v as (
  select id, titulo, empresa, via, created_at, descripcion, correos,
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
  case when btrim(coalesce(descripcion,'')) = '' then 'sin descripción' end
], null) problemas
from p where (via is distinct from 'cuenta' and btrim(k) = '')
  or k ~* '@(gmai[^l]|gmal|gmial|gmaill|gnail|hotmai[^l]|hotmal|outlok|yaho\.)' or k ~* '@[^ ]*\.(con|cm|comm|co\.do|com\.d|com\.de)\y'
  or (k ~* '[a-z0-9](gmail|hotmail)\.com' and k !~* '@(gmail|hotmail)\.com')
  or (descripcion ~* '[a-z0-9.](gmail|hotmail)\.com' and descripcion !~* '@(gmail|hotmail)\.com')
  or titulo ~* '^\W*(únete|sé parte|requisitos|estamos|buscamos|forma parte|\(\d|quieres)' or length(titulo) < 4 or titulo ~ '[%{}|]'
  or coalesce(btrim(empresa),'') ~* '^(conocimientos|buscamos|requisitos|únete|tu empresa|…)' or btrim(coalesce(descripcion,'')) = ''
order by created_at desc limit 50;
