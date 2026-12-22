-- Solo lectura. Contactos de lo publicado con flyer, para scripts/auditar-flyers.py --base (guardar el resultado en archivo).
select json_agg(json_build_object('id',id,'t',titulo,'emp',empresa,'correos',correos,
  'img',(select e from unnest(etiquetas) e where e like 'm:imagen:%' limit 1),
  'ap',(select e from unnest(etiquetas) e where e like 'm:aplicar:%' limit 1),
  'tel',(select e from unnest(etiquetas) e where e like 'm:telefono:%' limit 1)))
from public.vacantes where estado='publicada' and exists(select 1 from unnest(etiquetas) e where e like 'm:imagen:%/flyers/%');
