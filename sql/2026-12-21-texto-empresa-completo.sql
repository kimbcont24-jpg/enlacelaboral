-- 21 dic 2026 · Lo que escribe la empresa se publica COMPLETO (pedido de Kim).
-- Antes, al publicar un borrador de /empresas, un lector automático recortaba el texto
-- (hubo vacantes publicadas con la descripción vacía). Desde ahora la base pone el texto
-- original de la empresa en la descripción, sin importar quién publique (Admin, revisor
-- automático o cualquier tarea). Solo se respeta un cambio si Kim lo hizo a propósito
-- en «Revisar» (etiqueta m:texto:editado).

create or replace function privado.texto_original(t text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  lineas text[] := string_to_array(replace(coalesce(t, ''), E'\r', ''), E'\n');
  i int := 1;
  n int := coalesce(array_length(lineas, 1), 0);
  interna text := '^(Plan|Autoriza compartir en redes|Enviada con flyer|Compromisos de inclusi[oó]n|Publicar como confidencial|Ficha confidencial):';
  cabecera text := '^(Puesto|Empresa|Ubicaci[oó]n):';
  salida text[] := '{}';
  l text;
begin
  -- Encabezado que arma el formulario (Puesto / Empresa / Ubicación / ficha).
  while i <= n and (btrim(lineas[i]) ~* cabecera or btrim(lineas[i]) ~* interna) loop
    i := i + 1;
  end loop;
  while i <= n loop
    l := lineas[i];
    if btrim(l) !~* interna then salida := salida || l; end if;
    i := i + 1;
  end loop;
  return btrim(regexp_replace(array_to_string(salida, E'\n'), E'\n{3,}', E'\n\n', 'g'), E' \n\t');
end $$;

create or replace function privado.texto_empresa_completo()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  b record;
  emp text;
  original text;
begin
  if not ('m:fuente:Publicada por la empresa' = any(coalesce(new.etiquetas, '{}'))) then return new; end if;
  if 'm:texto:editado' = any(new.etiquetas) then return new; end if;
  select substring(e from 11) into emp from unnest(new.etiquetas) e where e like 'm:empresa:%' limit 1;
  select bo.texto into b
    from public.borradores bo
   where bo.origen = 'empresa'
     and bo.estado in ('pendiente', 'publicado')
     and bo.created_at > now() - interval '60 days'
     and lower(btrim(bo.titulo)) = lower(btrim(new.titulo))
     and (lower(btrim(coalesce(bo.empresa, ''))) = lower(btrim(coalesce(emp, '')))
          or 'm:confidencial:si' = any(new.etiquetas)
          or bo.datos ? 'confidencial')
   order by bo.created_at desc
   limit 1;
  if not found then return new; end if;
  original := privado.texto_original(b.texto);
  if original = '' then return new; end if;
  new.descripcion := original;
  new.requisitos := '{}';
  if not ('m:texto:empresa' = any(new.etiquetas)) then new.etiquetas := array_append(new.etiquetas, 'm:texto:empresa'::text); end if;
  return new;
end $$;

drop trigger if exists tr_aa_texto_empresa on public.vacantes;
create trigger tr_aa_texto_empresa before insert on public.vacantes
  for each row execute function privado.texto_empresa_completo();
