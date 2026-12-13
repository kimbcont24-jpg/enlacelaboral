-- Perfil público completo de Enlace RD (cuenta de la plataforma, dueña administradora).
-- Las 3 funciones ocultan cuentas de administradora; se exceptúa solo el perfil 'enlace-rd'.
-- Sus "activas" son 0: esa cuenta es dueña de las vacantes reunidas de otras empresas, no son suyas.
do $$
declare d text;
begin
  select pg_get_functiondef(oid) into d from pg_proc where pronamespace='public'::regnamespace and proname='empresa_publica';
  d := replace(d, $q$and not public.has_role(e.owner_id, 'admin'::app_role)$q$, $q$and (not public.has_role(e.owner_id, 'admin'::app_role) or e.perfil_slug = 'enlace-rd')$q$);
  d := replace(d, $q$(select count(*)::int from vacantes v2 where v2.empresa_id = e.id and v2.estado = 'publicada' and v2.created_at > now() - interval '30 days')$q$, $q$case when e.perfil_slug = 'enlace-rd' then 0 else (select count(*)::int from vacantes v2 where v2.empresa_id = e.id and v2.estado = 'publicada' and v2.created_at > now() - interval '30 days') end$q$);
  execute d;
end $$;

create or replace function public.empresa_audiencia(p_slug text)
returns json language sql stable security definer set search_path to 'public' as $function$
  with v as (
    select id from vacantes
    where estado = 'publicada' and created_at > now() - interval '30 days'
      and empresa_slug(vacante_empresa(etiquetas)) = p_slug
  )
  select json_build_object(
    'vistas', coalesce((select sum(n) from vacante_vistas vv where vv.vacante_id in (select id from v) and vv.dia >= current_date - 30), 0),
    'aplicaciones', (select count(*) from aplicaciones a where a.vacante_id in (select id from v)),
    'seguidores', (select count(*) from seguidores_empresa s where s.slug = p_slug),
    'empresa_id', (select x.id from empresas x
                   where x.verificada and x.perfil_slug = p_slug
                     and (not has_role(x.owner_id, 'admin'::app_role) or x.perfil_slug = 'enlace-rd')
                   limit 1)
  )
$function$;

create or replace function public.empresa_marca(p_empresa uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select e.marca from empresas e
  where e.id = p_empresa and (not has_role(e.owner_id, 'admin'::app_role) or e.perfil_slug = 'enlace-rd')
$function$;

update public.empresas set
  sector = 'Servicios',
  marca = jsonb_build_object(
    'logo', 'https://enlacelaboralrd.com/img/enlace-rd/logo.png',
    'fotos', jsonb_build_array(
      'https://enlacelaboralrd.com/img/enlace-rd/foto-1.jpg',
      'https://enlacelaboralrd.com/img/enlace-rd/foto-2.jpg',
      'https://enlacelaboralrd.com/img/enlace-rd/foto-3.jpg',
      'https://enlacelaboralrd.com/img/enlace-rd/foto-4.jpg'),
    'valores', jsonb_build_array('Transparencia salarial','Información clara y completa','Vacantes reales y revisadas','Aplicar siempre es gratis'),
    'beneficios', '[]'::jsonb,
    'cultura', 'Somos un equipo pequeño con una idea simple: buscar empleo no debería ser una adivinanza. Preferimos decir las cosas claras, aun cuando falte información.',
    'dia', 'Revisamos las vacantes nuevas, comprobamos que tengan la información completa y que no haya señales de estafa, y las publicamos con el salario visible cuando la empresa lo comparte. También atendemos a candidatos y empresas.')
where perfil_slug = 'enlace-rd';
