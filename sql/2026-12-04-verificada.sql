-- Vencimiento y verificación visibles (4 dic 2026). Aplicada en Supabase «enlace-laboral».
-- verificada_at = última vez que alguien comprobó que la vacante sigue abierta:
--   · al publicarse; · al renovarla (cambia created_at); · cuando Kim marca «Sigue abierta» en el admin.
alter table public.vacantes add column if not exists verificada_at timestamptz;
update public.vacantes set verificada_at = created_at where verificada_at is null;
alter table public.vacantes alter column verificada_at set default now();

create or replace function privado.vacante_verificada() returns trigger
language plpgsql set search_path to 'public' as $f$
begin
  if tg_op = 'INSERT' then
    new.verificada_at := coalesce(new.verificada_at, new.created_at, now());
  elsif new.created_at > old.created_at then
    new.verificada_at := greatest(coalesce(new.verificada_at, new.created_at), new.created_at);
  end if;
  return new;
end $f$;
drop trigger if exists vacante_verificada on public.vacantes;
create trigger vacante_verificada before insert or update of created_at on public.vacantes
  for each row execute function privado.vacante_verificada();

create or replace function public.confirmar_vacante_abierta(p_ids uuid[])
returns integer language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  update vacantes set verificada_at = now() where id = any(p_ids) and estado = 'publicada';
  get diagnostics n = row_count; return n;
end $f$;
revoke all on function public.confirmar_vacante_abierta(uuid[]) from public, anon;
grant execute on function public.confirmar_vacante_abierta(uuid[]) to authenticated;
