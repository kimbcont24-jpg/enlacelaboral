-- Enlace Remoto (20 dic 2026): la colección «remoto» se llama «Enlace Remoto» y su enlace «ver todas» va a /remoto.
-- La regla no cambia (100 % remoto: modalidad «Remoto» o provincia «Remoto desde RD»).
do $d$
declare d text;
begin
  d := pg_get_functiondef('privado.coleccion_nombre(text)'::regprocedure);
  if position('''Enlace Remoto''' in d) = 0 then
    d := replace(d, $o$when 'remoto' then 'Desde casa'$o$, $n$when 'remoto' then 'Enlace Remoto'$n$);
    if position('''Enlace Remoto''' in d) = 0 then raise exception 'no se encontró remoto en coleccion_nombre'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('privado.alertas_para_enviar_v3'::regproc);
  if position('''/remoto''' in d) = 0 then
    d := replace(d, $o$        when p.s_col = 'tech' and p.s_area is null and p.s_prov is null then sitio || '/tech'$o$,
      $n$        when p.s_col = 'tech' and p.s_area is null and p.s_prov is null then sitio || '/tech'
        when p.s_col = 'remoto' and p.s_area is null and p.s_prov is null then sitio || '/remoto'$n$);
    if position('''/remoto''' in d) = 0 then raise exception 'no se encontró el enlace de tech'; end if;
    execute d;
  end if;
end $d$;
