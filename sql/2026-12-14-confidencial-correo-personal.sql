-- Vacantes confidenciales con correo personal (14 dic 2026, decisión de Kim)
-- Antes: Gmail/Hotmail/Outlook se rechazaban. Ahora se aceptan, pero la vacante queda en «revision»
-- (por verificar): no sale hasta que Enlace confirme por llamada o WhatsApp que la empresa es real.
-- Requiere sql/2026-12-13-vacantes-confidenciales.sql.

create or replace function public.ficha_confidencial_guardar(p_vacante uuid, p_datos jsonb)
returns text language plpgsql security definer set search_path to 'public' as $$
declare v record; correo text; adm boolean;
begin
  if auth.uid() is null then raise exception 'sesion'; end if;
  adm := public.has_role(auth.uid(), 'admin'::app_role);
  select x.id, x.owner_id, x.etiquetas, x.estado into v from vacantes x where x.id = p_vacante;
  if v.id is null then raise exception 'vacante'; end if;
  if not (adm or v.owner_id = public.mi_dueno()) then raise exception 'permiso'; end if;
  if not ('m:confidencial:si' = any(coalesce(v.etiquetas, '{}'::text[]))) then raise exception 'no_confidencial'; end if;
  if p_datos is null or jsonb_typeof(p_datos) <> 'object' or length(p_datos::text) > 7000 then raise exception 'datos'; end if;
  correo := lower(trim(coalesce(p_datos->>'correo_corporativo', '')));
  if correo !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then raise exception 'correo'; end if;
  if length(trim(coalesce(p_datos->>'empresa_real', ''))) < 2 then raise exception 'empresa_real'; end if;
  if length(regexp_replace(coalesce(p_datos->>'telefono', ''), '\D', '', 'g')) < 10 then raise exception 'telefono'; end if;
  insert into fichas_confidenciales (vacante_id, creada_por, datos) values (p_vacante, auth.uid(), p_datos)
  on conflict (vacante_id) do update set datos = excluded.datos, updated_at = now();
  -- Correo personal y no es Enlace: queda por verificar (fuera de la página y sin sello).
  if not adm and privado.correo_gratis(correo) and v.estado = 'publicada' then
    update vacantes set estado = 'revision', etiquetas = array_remove(etiquetas, 'm:conf_verificada:si') where id = p_vacante;
    return 'por_verificar';
  end if;
  return case when privado.correo_gratis(correo) then 'por_verificar' else 'ok' end;
end $$;
revoke all on function public.ficha_confidencial_guardar(uuid, jsonb) from public, anon;
grant execute on function public.ficha_confidencial_guardar(uuid, jsonb) to authenticated;

-- Si la empresa edita y vuelve a poner «publicada» una confidencial con correo personal, vuelve a revisión.
create or replace function privado.confidencial_por_verificar() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.estado = 'publicada'
     and 'm:confidencial:si' = any(coalesce(new.etiquetas, '{}'::text[]))
     and not (auth.uid() is not null and public.has_role(auth.uid(), 'admin'::public.app_role))
     and not (tg_op = 'UPDATE' and old.estado = 'publicada')
     and exists (select 1 from public.fichas_confidenciales f where f.vacante_id = new.id and privado.correo_gratis(f.datos->>'correo_corporativo')) then
    new.estado := 'revision';
    new.etiquetas := array_remove(new.etiquetas, 'm:conf_verificada:si');
  end if;
  return new;
end $$;
drop trigger if exists tr_zzzz_conf_por_verificar on public.vacantes;
create trigger tr_zzzz_conf_por_verificar before insert or update on public.vacantes
  for each row execute function privado.confidencial_por_verificar();
