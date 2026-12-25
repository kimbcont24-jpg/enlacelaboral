-- Kim, 25 dic 2026. Aplicado en la base como motor_empresas_descongelado_20261225
-- La copia de vacantes se lee directo de la misma base (antes: 4 pedidos HTTP con tope de 4,000 filas)
create or replace function crm_enlace.sync_directo() returns integer language plpgsql security definer set search_path to 'crm_enlace','public' as $function$
declare n int;
begin
  insert into crm_enlace.vac(id,titulo,area,provincia,modalidad,tipo,salario_min,salario_max,empresa,empresa_id,correos,telefonos,fuente,estado,created_at,visto)
  select v.id, v.titulo, v.area, v.provincia, v.modalidad, v.tipo, nullif(v.salario_min::numeric,0), nullif(v.salario_max::numeric,0),
    case when not s.sin_crm then (select substr(e,11) from unnest(v.etiquetas) e where e like 'm:empresa:%' limit 1) end,
    case when not s.sin_crm then nullif(v.empresa_id::text,'5f2c7973-8497-4644-8836-f362a9b85882')::uuid end,
    case when not s.sin_crm then (select array_agg(distinct lower(m[1])) from unnest(v.etiquetas) e, regexp_matches(e, '([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})','g') m where e like 'm:aplicar:%') end,
    case when not s.sin_crm then (select array_agg(distinct regexp_replace(m[1],'\D','','g')) from unnest(v.etiquetas) e, regexp_matches(e, '((\+?1[\s.-]?)?\(?8[024]9\)?[\s.-]?\d{3}[\s.-]?\d{4})','g') m where e like 'm:aplicar:%') end,
    (select substr(e,10) from unnest(v.etiquetas) e where e like 'm:fuente:%' limit 1),
    v.estado::text, v.created_at, now()
  from public.vacantes v cross join lateral (select coalesce('m:crm:no' = any(v.etiquetas), false) sin_crm) s
  where v.estado = 'publicada'
  on conflict (id) do update set titulo=excluded.titulo, area=excluded.area, provincia=excluded.provincia, salario_min=excluded.salario_min, salario_max=excluded.salario_max,
    empresa=excluded.empresa, empresa_id=excluded.empresa_id, correos=excluded.correos, telefonos=excluded.telefonos, estado=excluded.estado, visto=now();
  get diagnostics n = row_count;
  return n;
end $function$;
revoke all on function crm_enlace.sync_directo() from public, anon, authenticated;

-- recalcular(): la clave de cada empresa se calcula una sola vez
do $do$
declare d text; o text;
begin
  select pg_get_functiondef('crm_enlace.recalcular()'::regprocedure) into d; o := d;
  d := replace(d, '(select count(*) from (select lower(v2.titulo) from crm_enlace.vac v2 where crm_enlace.clave(v2.empresa)=k group by 1 having count(*)>1) z)',
                  'coalesce((select r.n from rep r where r.k = v.k), 0)');
  d := replace(d, '(select array_agg(distinct t) from crm_enlace.vac v3, unnest(v3.telefonos) t where crm_enlace.clave(v3.empresa)=k)',
                  '(select t.tels from tel t where t.k = v.k)');
  d := replace(d, E'registrada, telefonos, excluida, actualizado)\n  select k, (array_agg(empresa',
                  E'registrada, telefonos, excluida, actualizado)\n  with base as materialized (select *, crm_enlace.clave(empresa) k from crm_enlace.vac),\n  rep as materialized (select k, count(*) n from (select k, lower(titulo) from base where k is not null group by 1, 2 having count(*) > 1) z group by 1),\n  tel as materialized (select b.k, array_agg(distinct t) tels from base b, unnest(b.telefonos) t where b.k is not null group by 1)\n  select k, (array_agg(empresa');
  d := replace(d, 'from (select *, crm_enlace.clave(empresa) k from crm_enlace.vac where estado=''publicada'') v', 'from (select * from base where estado=''publicada'') v');
  if position('from rep r' in d)=0 or position('from tel t' in d)=0 or position('base as materialized' in d)=0 or position('from (select * from base' in d)=0 then raise exception 'no se pudo ajustar recalcular'; end if;
  execute d;
end $do$;

-- Trabajos separados: si uno falla, el otro sigue
select cron.unschedule('crm_enlace_sync_pedir');
select cron.unschedule('crm_enlace_recalcular');
select cron.schedule('crm_enlace_copiar_vacantes', '5 */3 * * *', 'select crm_enlace.sync_directo()');
select cron.schedule('crm_enlace_recalcular', '8 */3 * * *', 'select crm_enlace.recalcular()');
select cron.schedule('crm_enlace_pedir_mx', '10 */3 * * *', 'select crm_enlace.pedir_mx()');
