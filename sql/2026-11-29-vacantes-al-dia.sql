-- Vacantes al día (29 nov 2026).
-- Las vacantes que carga Enlace (no las de empresas con panel) se cierran solas:
--   · a los 45 días de publicadas (las listas ya las ocultan a los 30; el aviso de «ya cumplió 30 días» queda 15 días más);
--   · cuando 3 personas avisan en 14 días que «Ya no está disponible».
-- Las de empresas con panel no se tocan: la empresa decide (su panel ya le ofrece renovar o cerrar).

create table if not exists privado.cierres_auto (
  vacante_id uuid primary key,
  motivo text not null,
  cerrada_at timestamptz not null default now()
);
revoke all on privado.cierres_auto from public, anon, authenticated;

create or replace function privado.cerrar_vacantes_viejas() returns integer
language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  with c as (
    update vacantes v set estado = 'cerrada'
     where v.estado = 'publicada' and v.created_at < now() - interval '45 days'
       and not privado.aplicacion_gestionada(v.id)
    returning v.id
  ) insert into privado.cierres_auto (vacante_id, motivo) select id, 'mas_de_45_dias' from c
    on conflict (vacante_id) do update set motivo = excluded.motivo, cerrada_at = now();
  get diagnostics n = row_count; return n;
end $f$;

create or replace function privado.cerrar_por_reportes() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
begin
  if new.motivo <> 'Ya no está disponible' then return new; end if;
  if privado.aplicacion_gestionada(new.vacante_id) then return new; end if;
  if (select count(*) from reportes r where r.vacante_id = new.vacante_id and r.motivo = 'Ya no está disponible' and r.created_at > now() - interval '14 days') >= 3 then
    update vacantes set estado = 'cerrada' where id = new.vacante_id and estado = 'publicada';
    if found then
      insert into privado.cierres_auto (vacante_id, motivo) values (new.vacante_id, 'reportes_no_disponible')
      on conflict (vacante_id) do update set motivo = excluded.motivo, cerrada_at = now();
    end if;
  end if;
  return new;
end $f$;
drop trigger if exists cerrar_por_reportes on public.reportes;
create trigger cerrar_por_reportes after insert on public.reportes for each row execute function privado.cerrar_por_reportes();

-- Para el panel de admin: qué se cerró solo en los últimos 14 días.
create or replace function public.cierres_auto_recientes()
returns table(vacante_id uuid, titulo text, motivo text, cerrada_at timestamptz)
language sql stable security definer set search_path to 'public' as $f$
  select c.vacante_id, v.titulo, c.motivo, c.cerrada_at from privado.cierres_auto c join vacantes v on v.id = c.vacante_id
   where public.has_role(auth.uid(), 'admin'::app_role) and c.cerrada_at > now() - interval '14 days'
   order by c.cerrada_at desc limit 100
$f$;
grant execute on function public.cierres_auto_recientes() to authenticated;

-- Todos los días a las 4:10 a. m. hora RD (8:10 UTC).
select cron.unschedule(jobid) from cron.job where jobname = 'vacantes-viejas';
select cron.schedule('vacantes-viejas', '10 8 * * *', $c$ select privado.cerrar_vacantes_viejas() $c$);

-- Para la página de «vacante no disponible»: solo título, área y provincia, para sugerir parecidas abiertas.
create or replace function public.vacante_cerrada_info(p_id uuid)
returns table(titulo text, area text, provincia text)
language sql stable security definer set search_path to 'public' as $f$
  select v.titulo, v.area, v.provincia from vacantes v where v.id = p_id and v.estado in ('cerrada','publicada') limit 1
$f$;
grant execute on function public.vacante_cerrada_info(uuid) to anon, authenticated;
