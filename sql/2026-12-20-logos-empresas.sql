-- Logos públicos de empresas verificadas, para mostrarlos en las vacantes.
create or replace function public.empresas_logos()
returns table (nombre text, perfil_slug text, logo text)
language sql stable security definer set search_path to 'public' as $function$
  select e.nombre, e.perfil_slug, e.marca->>'logo'
  from empresas e
  where e.verificada
    and coalesce(e.marca->>'logo','') <> ''
    and (not has_role(e.owner_id, 'admin'::app_role) or e.perfil_slug = 'enlace-rd')
$function$;
grant execute on function public.empresas_logos() to anon, authenticated;
