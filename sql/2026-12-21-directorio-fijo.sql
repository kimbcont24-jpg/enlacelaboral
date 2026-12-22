-- Directorio fijo (liviano, milisegundos): directorio_historial() recorre todas las vacantes (~1.6 s) y a veces se cortaba.
create or replace function public.directorio_fijo()
returns table(empresa text, portal text, sector text)
language sql stable security definer set search_path = ''
as $$ select f.empresa, f.portal, f.sector from public.directorio_fijas f where f.activa and f.empresa !~* 'sisalril' order by 1 $$;
revoke all on function public.directorio_fijo() from public;
grant execute on function public.directorio_fijo() to anon, authenticated;
