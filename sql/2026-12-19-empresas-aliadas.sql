-- Copia de la migración empresas_aliadas_slugs_19dic (ya aplicada en Supabase).
create or replace function public.empresas_aliadas_slugs()
returns setof text language sql stable security definer set search_path to 'public' as $f$
  select distinct s from (
    select e.perfil_slug as s from empresas e
     where e.verificada and e.perfil_slug is not null and not has_role(e.owner_id, 'admin'::app_role)
    union
    select empresa_slug(e.nombre) from empresas e
     where e.verificada and coalesce(e.nombre,'') <> '' and not has_role(e.owner_id, 'admin'::app_role)
  ) x where s is not null and s <> '' and s <> 'enlace-rd'
$f$;
revoke all on function public.empresas_aliadas_slugs() from public;
grant execute on function public.empresas_aliadas_slugs() to anon, authenticated;
