-- Entrevista en vivo: dos pasos más en el conteo anónimo (respondió hablando, repitió una respuesta). No toca datos.
create or replace function public.entrevista_contar(p_paso text, p_rol text default '', p_movil boolean default false) returns void
language plpgsql security definer set search_path to '' as $f$
begin
  if p_paso is null or p_paso not in ('entro','puesto','practico','respondio','termino','copio','salario','respiro','ayuda','voz','repitio') then return; end if;
  if coalesce(p_rol, '') not in ('','cliente','caja','ventas','almacen','admin','contabilidad','chofer','turismo','tecnologia','produccion','primer','rrhh','salud','educacion','marketing','mantenimiento','ingenieria','seguridad','limpieza') then return; end if;
  insert into public.entrevista_uso as u (paso, rol, movil) values (p_paso, coalesce(p_rol, ''), coalesce(p_movil, false))
  on conflict (dia, paso, rol, movil) do update set n = u.n + 1 where u.n < 20000;
end $f$;
