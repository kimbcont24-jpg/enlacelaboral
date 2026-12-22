-- Flyer original de los borradores (21 dic 2026). PENDIENTE DE APLICAR hasta que Kim lo confirme.
-- Copia privada de la imagen que la empresa sube en /empresas, para comparar lo leído con el original.
create table if not exists public.borradores_flyers (
  borrador_id uuid primary key references public.borradores(id) on delete cascade,
  imagen text not null check (char_length(imagen) between 1000 and 1500000),
  created_at timestamptz not null default now()
);
alter table public.borradores_flyers enable row level security;
revoke all on public.borradores_flyers from anon, authenticated;
grant select on public.borradores_flyers to authenticated;
drop policy if exists borradores_flyers_admin on public.borradores_flyers;
create policy borradores_flyers_admin on public.borradores_flyers for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));

create or replace function public.guardar_flyer_borrador(p_id uuid, p_imagen text)
returns boolean language plpgsql security definer set search_path to '' as $$
begin
  -- Solo JPEG en base64, solo para un borrador recién enviado y una sola vez.
  if p_imagen is null or left(p_imagen, 4) <> '/9j/' or char_length(p_imagen) > 1500000 or p_imagen !~ '^[A-Za-z0-9+/]+={0,2}$' then return false; end if;
  if not exists (select 1 from public.borradores b where b.id = p_id and b.origen = 'empresa' and b.estado = 'pendiente' and b.created_at > now() - interval '10 minutes') then return false; end if;
  if (select count(*) from public.borradores_flyers f where f.created_at > now() - interval '1 hour') >= 60 then return false; end if;
  insert into public.borradores_flyers (borrador_id, imagen) values (p_id, p_imagen) on conflict (borrador_id) do nothing;
  return found;
end $$;
revoke all on function public.guardar_flyer_borrador(uuid, text) from public;
grant execute on function public.guardar_flyer_borrador(uuid, text) to anon, authenticated;

-- Se borra solo: 15 días después de resuelto el borrador, o a los 60 días.
select cron.schedule('limpiar-flyers-borradores', '35 9 * * *', $c$
  delete from public.borradores_flyers f using public.borradores b
  where b.id = f.borrador_id and ((b.estado <> 'pendiente' and f.created_at < now() - interval '15 days') or f.created_at < now() - interval '60 days')
$c$);
