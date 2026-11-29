-- 28 nov 2026 · «Reclamar empresa» seguro.
-- HUECO (probado en la base): una empresa verificada podía cambiar su nombre (Mi empresa → Nombre comercial)
-- a «Banco Popular Dominicano» y quedaba unida al perfil público /empresa/banco-popular-dominicano:
-- salían sus datos con sello de verificada y podía responder en público las opiniones de esa empresa,
-- sin reclamo ni aprobación de Kim (empresa_audiencia y mi_empresa_slug unen por el nombre).
-- ARREGLO:
-- 1) Después de verificada, la empresa no puede cambiar su nombre ni su RNC (solo la administradora).
-- 2) mi_empresa_slug usa primero el perfil aprobado (perfil_slug) y sirve también al equipo (mi_dueno):
--    antes, una empresa con reclamo aprobado no podía responder las opiniones de su perfil si su nombre era distinto.

create or replace function public.proteger_verificada()
returns trigger language plpgsql security definer set search_path to '' as $function$
declare v_admin boolean := coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false);
begin
  if auth.uid() is null or current_setting('enlace.prueba', true) = '1' then return new; end if;
  if tg_op = 'INSERT' then
    if not v_admin then new.verificada := false; new.plan := 'gratis'; new.plan_hasta := null; new.prueba_usada := false; new.perfil_slug := null; end if;
  elsif not v_admin then
    new.verificada := old.verificada; new.plan := old.plan; new.plan_hasta := old.plan_hasta; new.prueba_usada := old.prueba_usada; new.perfil_slug := old.perfil_slug;
    -- Verificada = nombre y RNC confirmados por Enlace: ya no se cambian desde el panel.
    if old.verificada then new.nombre := old.nombre; new.rnc := old.rnc; end if;
  end if;
  return new;
end $function$;

create or replace function public.mi_empresa_slug()
returns text language sql stable security definer set search_path to 'public' as $function$
  select coalesce(e.perfil_slug, public.empresa_slug(e.nombre)) from empresas e
  where e.owner_id = public.mi_dueno() and e.verificada order by e.created_at limit 1
$function$;
