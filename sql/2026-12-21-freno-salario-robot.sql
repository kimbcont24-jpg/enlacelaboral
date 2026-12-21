-- Aplicada en Supabase enlace-laboral como migración freno_salario_robot_21dic.
-- Solo cargas del robot (m:hoja:manual), solo al entrar: si el salario pasa de 1.5 veces el mayor monto RD$ escrito en la
-- misma vacante, y no es pago quincenal/semanal, se usa el monto del texto (si es uno solo) o se deja sin salario.
create or replace function privado.salario_cuadra() returns trigger language plpgsql set search_path to '' as $f$
declare v_tx text; v_m bigint[];
begin
  if coalesce(new.salario_min,0) <= 0 or not exists (select 1 from unnest(new.etiquetas) t where t like 'm:hoja:manual:%') then return new; end if;
  v_tx := coalesce(new.descripcion,'') || ' ' || coalesce(array_to_string(new.requisitos,' '),'');
  if v_tx ~* '[0-9]\s*(pesos\s*)?[(/]?\s*(quincenal|semanal|(por|cada|a la)\s+(quincena|semana))' or v_tx ~* '(salario|sueldo|pago|paga)\s+(quincenal|semanal)\s*(de)?\s*:?\s*(RD)?\$?\s*[0-9]' then return new; end if;
  select array_agg(distinct regexp_replace(x[1],'[^0-9]','','g')::bigint) into v_m
    from regexp_matches(v_tx, 'RD\s*\$\s*([0-9]{1,3}(?:[,.][0-9]{3})+|[0-9]{4,6})(?![0-9])', 'gi') x;
  select array_agg(m) into v_m from unnest(v_m) m where m >= 10000;
  if v_m is null or new.salario_min = any(v_m) then return new; end if;
  if new.salario_min > 1.5 * (select max(m) from unnest(v_m) m) then
    new.salario_min := case when array_length(v_m,1) = 1 then v_m[1]::int else 0 end;
    new.salario_max := null;
  end if;
  return new;
end $f$;
revoke all on function privado.salario_cuadra() from public;
drop trigger if exists tr_salario_cuadra on public.vacantes;
create trigger tr_salario_cuadra before insert on public.vacantes for each row execute function privado.salario_cuadra();
