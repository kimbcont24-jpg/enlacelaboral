-- 22 dic 2026 · Pedido de Kim: que el filtro deje pasar a las consultoras (siempre fuera del CRM) y que no se vuelva a perder un flyer sin avisar.
-- La SISALRIL sigue bloqueada (tr_00_bloquear_sisalril y el robot): aquí no se toca.

-- 1) «Capital Humano» es el nombre de un departamento: solo cuenta como firma si lleva apellido de firma (Capital Humano SD, SRL…).
--    Por esto se quedaban fuera vacantes de Dinant («presentar CV en Capital Humano»).
do $do$
declare d text := pg_get_functiondef('privado.es_consultora(text,text)'::regprocedure); n text;
begin
  n := replace(d, 'capital\s+humano|', 'capital\s+humano\s+(sd|rd|srl|dominican\w*|consult\w*|group|solution\w*|asociados)\M|');
  if n = d then raise exception 'es_consultora: no se encontró el texto a cambiar'; end if;
  execute n;
end $do$;

-- 2) Las vacantes de consultoras ya no se rechazan: se publican marcadas para que el CRM no las tome.
create or replace function privado.bloquear_consultoras()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare nom text; et text[] := coalesce(new.etiquetas, '{}'::text[]); emp text;
begin
  -- Regla de Kim desde el 13 dic 2026 (reemplaza la del 11 nov): las vacantes de consultoras SÍ se publican, siempre fuera del CRM.
  -- Esta función ya no rechaza nada (conserva el nombre porque la citan otros documentos): solo pone m:consultora:aprobada y m:crm:no.
  if new.estado not in ('publicada','revision') then return new; end if;
  if 'm:crm:no' = any(et) or 'm:consultora:anterior' = any(et) or 'm:consultora:aprobada' = any(et) then return new; end if;
  if tg_op = 'UPDATE' and old.estado in ('publicada','revision') then return new; end if;
  emp := coalesce(public.vacante_empresa(et), '');
  if emp ~* 'neuro\s*stem' then return new; end if;
  select nombre into nom from public.empresas where id = new.empresa_id;
  if emp ~* '\(\s*v[ií]a\s' or privado.es_consultora(array_to_string(et, ' ') || ' ' || coalesce(nom, ''), new.descripcion) then
    new.etiquetas := array(select e from unnest(et) e where e <> 'm:bloqueo:consultora') || array['m:consultora:aprobada', 'm:crm:no'];
  end if;
  return new;
end $function$;

-- 3) CRM de Enlace: «… (vía X)» siempre es una consultora o un reclutador.
do $do$
declare d text := pg_get_functiondef('crm_enlace.excluir_empresa(text,text)'::regprocedure); n text;
begin
  n := replace(d, '|importante empresa)', '|importante empresa|\(\s*v[ií]a\s)');
  if n = d then raise exception 'excluir_empresa: no se encontró el texto a cambiar'; end if;
  execute n;
end $do$;

-- 4) CRM de Enlace: lo marcado m:crm:no entra sin empresa ni contacto (cuenta para las estadísticas, nunca para escribirle).
do $do$
declare d text := pg_get_functiondef('crm_enlace.sync_procesar()'::regprocedure); n text;
begin
  n := replace(d, 'from jsonb_array_elements(r.content::jsonb) x', $q$from (select case when coalesce(y->'etiquetas','[]'::jsonb) ? 'm:crm:no'
        then (y - 'empresa_id') || jsonb_build_object('etiquetas', coalesce((select jsonb_agg(e) from jsonb_array_elements_text(y->'etiquetas') e where e not like 'm:empresa:%' and e not like 'm:aplicar:%'), '[]'::jsonb))
        else y end x from jsonb_array_elements(r.content::jsonb) y) q -- m:crm:no: sin empresa ni contacto$q$ || E'\n   ');
  if n = d then raise exception 'sync_procesar: no se encontró el texto a cambiar'; end if;
  execute n;
end $do$;

-- 5) Comprobación: ¿llegó al sitio todo lo que dejó el robot, y con su flyer? Solo lee. Si no devuelve filas, todo está bien.
--    select * from privado.flyers_por_revisar();
create or replace function privado.flyers_por_revisar(p_respuesta bigint default null, p_desde timestamptz default '2026-12-22 19:00:00-04')
 returns table(problema text, titulo text, empresa text, provincia text, detalle text, vacante uuid)
 language plpgsql
 stable
 security definer
 set search_path to ''
as $function$
declare
  v_cuerpo text; v_omit jsonb;
  provs text[] := array['Distrito Nacional','Santo Domingo','Santiago','La Altagracia (Punta Cana)','La Romana','Puerto Plata','San Cristóbal','San Pedro de Macorís','Duarte (San Francisco)','La Vega','Espaillat (Moca)','Monseñor Nouel (Bonao)','Peravia (Baní)','Sánchez Ramírez (Cotuí)','Samaná','María Trinidad Sánchez (Nagua)','Hermanas Mirabal (Salcedo)','Valverde (Mao)','Monte Cristi','Dajabón','Santiago Rodríguez','Azua','San Juan','Barahona','Baoruco (Neiba)','Independencia (Jimaní)','Pedernales','Elías Piña','San José de Ocoa','Monte Plata','Hato Mayor','El Seibo','Remoto desde RD'];
begin
  if p_respuesta is null then
    select h.content into v_cuerpo from privado.importaciones i join net._http_response h on h.id = (i.resultado->>'pedido')::bigint
     where i.url = 'auto-latest' and i.resultado ? 'resultado' and h.status_code = 200 order by i.id desc limit 1;
  else
    select h.content into v_cuerpo from net._http_response h where h.id = p_respuesta and h.status_code = 200;
  end if;
  if v_cuerpo is null then
    return query select 'no se pudo leer el archivo del robot'::text, null::text, null::text, null::text, 'esperar a la próxima importación (cada 20 minutos)'::text, null::uuid;
    return;
  end if;
  select i.resultado->'resultado'->'omitidas' into v_omit from privado.importaciones i
   where i.resultado->>'hash' = md5(v_cuerpo) and jsonb_typeof(i.resultado->'resultado') = 'object' order by i.id desc limit 1;
  return query
  with f as (
    select t.o::int fila, left(btrim(coalesce(t.x->>'titulo','')), 120) tit, left(btrim(coalesce(t.x->>'empresa','')), 100) emp,
      (select p from unnest(provs) p where lower(p) = lower(btrim(coalesce(t.x->>'provincia',''))) or lower(split_part(p, ' (', 1)) = lower(btrim(coalesce(t.x->>'provincia',''))) limit 1) prov,
      t.x->>'provincia' prov_txt, nullif(btrim(coalesce(t.x->>'imagen','')), '') img, nullif(btrim(coalesce(t.x->>'sin_imagen','')), '') motivo,
      coalesce(t.x->>'fuente','') ilike '%flyer%' es_flyer, nullif(btrim(coalesce(t.x->>'fuente_url','')), '') url
      from jsonb_array_elements(v_cuerpo::jsonb) with ordinality t(x, o)
  ), g as (
    select f.*, 'm:hoja:manual:' || md5(lower(f.tit) || '|' || lower(f.emp) || '|' || lower(f.prov)) tag from f
  ), v as (
    select g.*, a.id vid, a.estado est, a.created_at creada,
      exists (select 1 from unnest(a.etiquetas) e where e like 'm:imagen:%') con_flyer
      from g left join lateral (select z.id, z.estado, z.created_at, z.etiquetas from public.vacantes z where z.etiquetas @> array[g.tag] order by (z.estado = 'publicada') desc limit 1) a on true
  ), r as (
    select v.*, case
      when v.vid is null and v.prov is null then 'falta en el sitio'
      when v.vid is null and not exists (select 1 from privado.importados i where i.tag = v.tag)
        and not exists (select 1 from public.vacantes z where v.url is not null and z.etiquetas @> array['m:fuente_url:' || v.url]) then 'falta en el sitio'
      when v.est in ('rechazada', 'revision') then 'está en ' || v.est
      when v.est = 'publicada' and v.img is not null and not v.con_flyer then 'publicada sin su flyer'
      when v.est = 'publicada' and v.es_flyer and v.img is null and v.motivo is null and not v.con_flyer and v.creada >= p_desde then 'flyer sin imagen y sin motivo anotado'
      end prob
      from v
  )
  select r.prob, r.tit, r.emp, coalesce(r.prov, r.prov_txt),
    coalesce((select string_agg(o->>'motivo', ' · ') from jsonb_array_elements(coalesce(v_omit, '[]'::jsonb)) o where (o->>'fila')::int = r.fila), r.img), r.vid
    from r where r.prob is not null order by r.prob, r.fila;
end $function$;
revoke all on function privado.flyers_por_revisar(bigint, timestamptz) from public;
