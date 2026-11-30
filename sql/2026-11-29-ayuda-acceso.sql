-- Pedidos de ayuda desde las páginas de acceso (/auth empresas y /cuenta candidatos).
-- Llegan a Admin → Empresas › «Mensajes de contacto y solicitudes de datos» y al aviso del Inicio.
alter table public.solicitudes_datos drop constraint if exists solicitudes_datos_tipo_check;
alter table public.solicitudes_datos add constraint solicitudes_datos_tipo_check
  check (tipo = any (array['ver','corregir','borrar','otra','contacto','denuncia','empresa','acceso','cuenta_equivocada','ayuda']));

-- De qué tipo de cuenta viene el pedido (para saber a quién se le responde).
alter table public.solicitudes_datos add column if not exists cuenta text;
alter table public.solicitudes_datos drop constraint if exists solicitudes_datos_cuenta_check;
alter table public.solicitudes_datos add constraint solicitudes_datos_cuenta_check check (cuenta is null or cuenta in ('empresa','candidato'));

-- Freno: 30 en 10 min en todo el sitio (igual que antes) + 5 por hora desde el mismo contacto.
create or replace function public.frenar_solicitudes_datos() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.solicitudes_datos where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Mucho tráfico. Intenta en unos minutos.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.solicitudes_datos where lower(btrim(contacto)) = lower(btrim(new.contacto)) and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Mucho tráfico: ya recibimos varios mensajes tuyos. Te responderemos pronto.' using errcode = 'P0001';
  end if;
  return new;
end $$;
