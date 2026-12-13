-- Talento Listo · volumen y filtro del equipo de reclutadores (12 dic 2026, noche).
-- Pedido de Kim: subir cantidades (ej. 10 candidatos listos para operativos) y resaltar que lo hace un equipo de reclutadores.
--  · ternas.cantidad hasta 20 (operativos: 5, 10 o 20; profesionales: 3 o 5) y ternas.reclutador (quién lleva el pedido).
--  · terna_invitaciones: verificado (el reclutador habló con la persona), expectativa salarial y desde cuándo puede empezar.
--  · terna_solicitar y terna_ver actualizados. Aplicado en Supabase (migración talento_listo_volumen_y_filtro).
alter table public.ternas drop constraint if exists ternas_cantidad_check;
alter table public.ternas add constraint ternas_cantidad_check check (cantidad between 1 and 20);
alter table public.ternas add column if not exists reclutador text;
alter table public.terna_invitaciones add column if not exists verificado boolean not null default false;
alter table public.terna_invitaciones add column if not exists expectativa text;
alter table public.terna_invitaciones add column if not exists disponible_desde text;

create or replace function public.terna_solicitar(p jsonb)
returns text language plpgsql security definer set search_path to 'public' as $f$
declare
  v_correo text := nullif(lower(trim(p->>'correo')), '');
  v_wa text := nullif(regexp_replace(coalesce(p->>'whatsapp', ''), '\D', '', 'g'), '');
  v_tipo text := case when p->>'tipo' = 'profesional' then 'profesional' else 'operativa' end;
  v_cant int := coalesce(nullif(p->>'cantidad', '')::int, 10);
  v_token text; recientes int; previas int;
begin
  if coalesce((p->>'acepta')::boolean, false) is not true then raise exception 'sin_consentimiento'; end if;
  if v_correo is null and v_wa is null then raise exception 'sin_contacto'; end if;
  if v_wa is not null and length(v_wa) = 10 then v_wa := '1' || v_wa; end if;
  if length(trim(coalesce(p->>'empresa', ''))) < 2 or length(trim(coalesce(p->>'contacto', ''))) < 2
     or length(trim(coalesce(p->>'puesto', ''))) < 2 or coalesce(p->>'area', '') = '' or coalesce(p->>'provincia', '') = '' then
    raise exception 'faltan_datos';
  end if;
  -- Operativos: 5, 10 o 20 personas. Profesionales: 3 o 5.
  v_cant := case when v_tipo = 'profesional' then least(greatest(v_cant, 3), 5) else least(greatest(v_cant, 5), 20) end;
  select count(*) into recientes from ternas where created_at > now() - interval '10 minutes';
  if recientes > 20 then raise exception 'intenta_luego'; end if;
  select count(*) into previas from ternas
   where estado <> 'descartada' and ((v_correo is not null and lower(contacto_correo) = v_correo) or (v_wa is not null and contacto_whatsapp = v_wa));
  insert into ternas (pedido_por, empresa, rnc, contacto_nombre, contacto_correo, contacto_whatsapp, puesto, area, provincia, nivel,
    salario, modalidad, horario, requisitos, cantidad, tipo, confidencial, gratis, origen)
  values (auth.uid(), left(trim(p->>'empresa'), 140), nullif(left(regexp_replace(coalesce(p->>'rnc', ''), '[^0-9-]', '', 'g'), 20), ''),
    left(trim(p->>'contacto'), 120), v_correo, v_wa, left(trim(p->>'puesto'), 120), left(p->>'area', 60), left(p->>'provincia', 60),
    nullif(left(p->>'nivel', 40), ''), nullif(left(trim(p->>'salario'), 80), ''), nullif(left(p->>'modalidad', 40), ''),
    nullif(left(trim(p->>'horario'), 120), ''), nullif(left(trim(p->>'requisitos'), 800), ''),
    v_cant, v_tipo, coalesce((p->>'confidencial')::boolean, false), previas = 0, nullif(left(p->>'origen', 60), ''))
  returning token into v_token;
  return v_token;
end $f$;

create or replace function public.terna_ver(p_token text)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select case when t.id is null then null else jsonb_build_object(
    'empresa', t.empresa, 'puesto', t.puesto, 'area', t.area, 'provincia', t.provincia, 'cantidad', t.cantidad,
    'tipo', t.tipo, 'gratis', t.gratis, 'estado', t.estado, 'creada', t.created_at, 'enviada', t.enviada_at, 'reclutador', t.reclutador,
    'invitados', (select count(*) from terna_invitaciones i where i.terna_id = t.id and i.invitado_at is not null),
    'interesados', (select count(*) from terna_invitaciones i where i.terna_id = t.id and i.estado = 'si'),
    'verificados', (select count(*) from terna_invitaciones i where i.terna_id = t.id and i.estado = 'si' and i.verificado),
    'candidatos', case when t.estado in ('enviada', 'cerrada') then coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'nombre', b.nombre, 'puesto', b.puesto, 'area', b.area, 'provincia', b.provincia, 'nivel', b.nivel,
        'experiencia', b.experiencia, 'estudios', b.estudios, 'habilidades', b.habilidades, 'disponibilidad', b.disponibilidad,
        'modalidad', b.modalidad, 'movilidad', b.movilidad, 'resumen', b.resumen, 'linkedin', b.linkedin,
        'whatsapp', b.whatsapp, 'correo', b.correo, 'nota', i.nota, 'resultado', i.resultado, 'respondio', i.respondio_at,
        'verificado', i.verificado, 'expectativa', i.expectativa, 'disponible_desde', i.disponible_desde
      ) order by i.verificado desc, i.puntaje desc nulls last, i.respondio_at)
      from terna_invitaciones i join banco_elegibles b on b.id = i.banco_id
      where i.terna_id = t.id and i.en_terna and i.estado = 'si'), '[]'::jsonb) else '[]'::jsonb end
  ) end
  from (select 1) x left join ternas t on t.token = p_token
$f$;

-- Agentes de reclutamiento (12 dic 2026, noche). Migración talento_listo_agentes (aplicada):
alter table public.ternas add column if not exists agente text;            -- ambar | teo | marco | lia | nova (src/lib/agentes.ts)
alter table public.ternas add column if not exists bitacora jsonb not null default '[]'::jsonb;   -- [{at, quien, texto}]
alter table public.ternas add column if not exists seguimientos jsonb not null default '{}'::jsonb; -- {d1, d3, d7, d15: fecha}
-- terna_ver ahora también devuelve 'agente' (misma definición de arriba + 'agente', t.agente).

-- Conexión empresa ↔ Centro ↔ candidato (12 dic 2026, noche). Migración talento_listo_conectado (aplicada):
--  · terna_invitaciones: reemplazo_at, reemplazo_motivo, reemplaza_a · ternas: calificacion, comentario, repite_de
--  · terna_evento (admin) y terna_evento_interno: línea de tiempo en ternas.bitacora con {at, texto, publico, quien}
--  · terna_reemplazo, terna_calificar, terna_repetir (empresa, por token) · banco_mis_ternas (candidato, por token)
--  · oportunidad_responder deja un evento público («una persona más dijo me interesa», sin nombre)
--  · terna_ver devuelve eventos públicos, calificación, comentario, y por candidato reemplazo / nuevo.
