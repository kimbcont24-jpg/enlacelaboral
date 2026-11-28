-- 28 nov 2026 · Revisión del recorrido de empresas.
-- Problema: la fila de `empresas` solo la creaba el navegador (al registrarse con sesión o al abrir /panel).
-- Si en ese momento la base no respondía (19–20 nov, sin créditos de Lovable Cloud), la cuenta quedaba sin empresa
-- y la persona no volvía. Quedaron así: Zona Women, Abogados Simples y Codalta Solutions.
-- Arreglo: al crear la cuenta (tipo = empresa, con nombre y RNC válidos) la base crea la empresa sola.
-- Nunca bloquea el registro: si algo falla, el panel la crea al entrar como antes.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); r text;
begin
  insert into public.profiles (id, nombre)
  values (new.id, m ->> 'nombre')
  on conflict (id) do nothing;
  if lower(new.email) = 'kimbcont24@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  -- Empresa: se crea con los datos del registro (queda sin verificar; la verifica la administradora).
  r := regexp_replace(coalesce(m ->> 'rnc', ''), '\D', '', 'g');
  if m ->> 'tipo' = 'empresa' and length(btrim(coalesce(m ->> 'empresa', ''))) between 2 and 150 and length(r) in (9, 11) then
    begin
      insert into public.empresas (owner_id, nombre, rnc, verificada, contacto_nombre, contacto_email)
      values (new.id, btrim(m ->> 'empresa'), r, false, nullif(left(btrim(coalesce(m ->> 'nombre', '')), 120), ''), lower(new.email))
      on conflict (owner_id) do nothing;
    exception when others then null; -- el panel la crea al entrar
    end;
  end if;
  return new;
end;
$function$;

-- Recuperar las cuentas de empresa que se quedaron sin empresa (excepto quien ya es parte de un equipo)
insert into public.empresas (owner_id, nombre, rnc, verificada, contacto_nombre, contacto_email)
select u.id, btrim(u.raw_user_meta_data ->> 'empresa'), regexp_replace(u.raw_user_meta_data ->> 'rnc', '\D', '', 'g'), false,
       nullif(btrim(coalesce(u.raw_user_meta_data ->> 'nombre', '')), ''), lower(u.email)
from auth.users u
where u.raw_user_meta_data ->> 'tipo' = 'empresa'
  and u.email_confirmed_at is not null
  and length(regexp_replace(coalesce(u.raw_user_meta_data ->> 'rnc', ''), '\D', '', 'g')) in (9, 11)
  and length(btrim(coalesce(u.raw_user_meta_data ->> 'empresa', ''))) >= 2
  and not exists (select 1 from public.empresas e where e.owner_id = u.id)
  and not exists (select 1 from public.empresa_miembros mm where mm.user_id = u.id or lower(mm.email) = lower(u.email))
on conflict (owner_id) do nothing;
-- Resultado 28 nov: Zona Women, Abogados Simples, Codalta Solutions (sin verificar).

-- La cuenta de la administradora (Enlace RD) tenía perfil_slug = 'baxter' por una prueba del reclamo de perfil.
-- Eso impedía que la Baxter real reclamara su perfil (reclamar_empresa devolvía «ya_reclamada»).
update public.empresas set perfil_slug = null where owner_id in (select user_id from public.user_roles where role = 'admin') and perfil_slug is not null;
