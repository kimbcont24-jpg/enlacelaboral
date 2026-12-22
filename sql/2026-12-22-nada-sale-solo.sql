-- Kim, 22 dic 2026: «Vamos a detener esto. No lo hagas por ese botoncito así.»
--
-- Mover a un candidato de paso en el panel (descartar, agendar, contratar) ya no le envía nada a la persona,
-- y tampoco se lo enseña en «Mi búsqueda» hasta que la empresa se lo comunica.
-- Las invitaciones del banco de talento (botón «Invitar») y los recordatorios del CV no cambian.

-- 1. El cambio de etapa ya no pone correos en la cola. Solo cancela lo que estuviera esperando y dejó de ser verdad.
create or replace function privado.encolar_aviso_aplicacion()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.etapa is not distinct from old.etapa and new.entrevista_at is not distinct from old.entrevista_at then return new; end if;
  if not privado.aplicacion_gestionada(new.vacante_id) then return new; end if;
  update privado.avisos_candidato set cancelado = true, motivo = 'cambio_etapa'
   where ref_id = new.id and enviado_at is null and not cancelado and tipo not in ('invitacion','cv')
     and (tipo <> coalesce(new.etapa, '') and not (tipo = 'recordatorio' and new.etapa = 'entrevista')
          or (tipo in ('entrevista','recordatorio') and firma <> coalesce(new.entrevista_at::text, '')));
  return new;
end $$;

update privado.avisos_candidato set cancelado = true, motivo = 'detenido_22dic'
 where enviado_at is null and not cancelado and tipo in ('entrevista','contratado','descartado','recordatorio');

-- 2. ¿La empresa ya le comunicó esta decisión? Por un correo de Enlace que salió, o (si es buena noticia) porque le escribió desde el panel.
--    Un «no» solo cuenta si salió el correo: abrir WhatsApp no prueba que el mensaje se envió.
create or replace function privado.decision_comunicada(a public.aplicaciones)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from privado.avisos_candidato q
                  where q.ref_id = a.id and q.tipo = a.etapa and q.enviado_at is not null
                    and (a.etapa <> 'entrevista' or q.firma = coalesce(a.entrevista_at::text, '')))
      or (a.etapa in ('entrevista','contratado')
          and (select coalesce(max(h->>'t') filter (where h->>'tipo' = 'mensaje') >= max(h->>'t') filter (where h->>'tipo' in ('entrevista','etapa')),
                               max(h->>'t') filter (where h->>'tipo' = 'mensaje') is not null)
                 from jsonb_array_elements(case when jsonb_typeof(a.historial) = 'array' then a.historial else '[]'::jsonb end) h))
$$;
revoke all on function privado.decision_comunicada(public.aplicaciones) from public, anon, authenticated;

-- 3. «Mi búsqueda» enseña la decisión cuando ya se le comunicó. Antes de eso:
--    descartado → 'vista' (la empresa la vio y no ha respondido) · entrevista o contratado → 'revision'.
create or replace function public.mis_aplicaciones()
returns table (vacante_id uuid, titulo text, empresa text, gestionada boolean, enviada_empresa boolean, creada timestamptz, etapa text, etapa_at timestamptz, entrevista_at timestamptz, entrevista_lugar text)
language sql stable security definer set search_path to 'public' as $$
  select a.vacante_id, v.titulo,
    coalesce(e.nombre, public.vacante_empresa(v.etiquetas), 'Empresa'),
    v.empresa_id is not null and v.owner_id is not null and not public.has_role(v.owner_id, 'admin'::app_role),
    a.enviada_at is not null,
    a.created_at,
    s.ve,
    case when s.ve = coalesce(a.etapa, 'nuevo') then a.etapa_at end,
    case when s.ve = 'entrevista' then a.entrevista_at end,
    case when s.ve = 'entrevista' then a.entrevista_lugar end
  from aplicaciones a
  join vacantes v on v.id = a.vacante_id
  left join empresas e on e.id = v.empresa_id
  cross join lateral (select case
      when coalesce(a.etapa, 'nuevo') not in ('entrevista','contratado','descartado') then coalesce(a.etapa, 'nuevo')
      when privado.decision_comunicada(a) then a.etapa
      when a.etapa = 'descartado' then 'vista'
      else 'revision' end as ve) s
  where auth.uid() is not null
    and (a.candidato_id = auth.uid()
         or lower(a.contacto) = lower(coalesce(auth.jwt()->>'email', '-'))
         or a.correo_aviso = lower(coalesce(auth.jwt()->>'email', '-')))
  order by a.created_at desc
  limit 200
$$;
