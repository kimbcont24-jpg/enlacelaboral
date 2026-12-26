-- Kim, 25 dic 2026: ver en el panel (Vacantes → Publicadas → Todas) cuántas vistas y aplicaciones tuvo cada vacante.
-- Solo lee: suma `vacante_vistas` (desde el 28 nov 2026) y `aplicaciones`. Entrega de 50 en 50 y ya ordenado, para no bajar las 5,000.
-- via: formulario (se aplica en Enlace) · correo (en Enlace o directo a la empresa) · fuera (WhatsApp, sitio o instrucciones: Enlace no ve si aplicaron).
create or replace function public.admin_vacantes_movimiento(p_q text default '', p_estado text default 'visibles', p_orden text default 'recientes', p_desde int default 0, p_n int default 50)
returns jsonb
language plpgsql
stable security definer
set search_path to ''
as $function$
declare
  r jsonb;
  hoy date := (now() at time zone 'America/Santo_Domingo')::date;
  -- Cada palabra por separado y en cualquier orden, sin acentos: «cajera santiago» encuentra «Cajera» en Santiago.
  palabras text[] := (select coalesce(array_agg('%' || p || '%'), '{}') from unnest(string_to_array(public.empresa_slug(coalesce(p_q, '')), '-')) p where p <> '');
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;

  with vis as (
    select vacante_id, sum(n)::int total, coalesce(sum(n) filter (where dia > hoy - 7), 0)::int semana
    from public.vacante_vistas group by vacante_id
  ),
  ap as (select vacante_id, count(*)::int n from public.aplicaciones group by vacante_id),
  base as (
    select v.id, v.created_at,
      case when v.estado = 'publicada' then case when v.created_at > now() - interval '30 days' then 'visibles' else 'vencidas' end else v.estado end grupo,
      coalesce(vis.total, 0) vistas, coalesce(vis.semana, 0) semana, coalesce(ap.n, 0) apps,
      coalesce((select btrim(substr(e, 11)) from unnest(v.etiquetas) e where e like 'm:aplicar:%' limit 1), '') aplicar
    from public.vacantes v left join vis on vis.vacante_id = v.id left join ap on ap.vacante_id = v.id
    where cardinality(palabras) = 0 or public.empresa_slug(concat_ws(' ', v.titulo, v.empresa, v.provincia, public.vacante_empresa(v.etiquetas))) like all (palabras)
  ),
  b as (
    select base.*, case when aplicar = '' then 'formulario' when aplicar !~* 'https?://' and aplicar ~ '[[:alnum:]_.+-]+@[[:alnum:]_-]+\.[[:alnum:]_.]+' then 'correo' else 'fuera' end via from base
  ),
  sel as (
    select * from b
    where (coalesce(p_estado, 'visibles') = 'todas' or grupo = coalesce(p_estado, 'visibles'))
      -- «Muchas vistas, 0 aplicaciones»: solo donde Enlace puede saberlo, y con público suficiente para decir algo.
      and (p_orden is distinct from 'frias' or (via <> 'fuera' and vistas >= 30 and apps = 0))
  ),
  pag as (
    select row_number() over (order by
        case when p_orden in ('mas', 'frias') then vistas when p_orden = 'semana' then semana when p_orden = 'apps' then apps end desc nulls last,
        case when p_orden = 'menos' then vistas end asc nulls last,
        case when p_orden in ('apps', 'semana') then vistas end desc nulls last,
        created_at desc, id) k, sel.*
    from sel
    order by k offset greatest(0, coalesce(p_desde, 0)) limit least(500, greatest(1, coalesce(p_n, 50)))
  )
  select jsonb_build_object(
    'total', (select count(*) from sel),
    'vistas', (select coalesce(sum(vistas), 0) from sel),
    'semana', (select coalesce(sum(semana), 0) from sel),
    'apps', (select coalesce(sum(apps), 0) from sel),
    'sin_vistas', (select count(*) from sel where vistas = 0),
    'grupos', coalesce((select jsonb_object_agg(grupo, n) from (select grupo, count(*) n from b group by grupo) g), '{}'::jsonb),
    'filas', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'v', vistas, 's', semana, 'a', apps, 'via', via) order by k) from pag), '[]'::jsonb)
  ) into r;
  return r;
end $function$;

revoke all on function public.admin_vacantes_movimiento(text, text, text, int, int) from public, anon;
grant execute on function public.admin_vacantes_movimiento(text, text, text, int, int) to authenticated;
