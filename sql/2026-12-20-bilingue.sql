-- Enlace Bilingüe (20 dic 2026): la colección «bilingues» usa la misma regla que src/lib/bilingue.ts
-- (título, empresa, descripción y requisitos; ya no mira el enlace de aplicar ni la URL de la fuente).
do $d$
declare d text;
begin
  d := pg_get_functiondef('public.vacante_colecciones(public.vacantes)'::regprocedure);
  if position('src/lib/bilingue.ts' in d) > 0 then return; end if;
  d := replace(d, $o$    case when txt ~ '\y(bilingue|ingles (avanzado|intermedio|fluido|conversacional|b2|c1)|dominio del ingles|nivel de ingles|english|bilingual)\y' then 'bilingues' end,$o$,
    $n$    -- Enlace Bilingüe (misma regla que src/lib/bilingue.ts, 20 dic 2026)
    case when translate(lower(concat_ws(' ', v.titulo, emp, v.descripcion, array_to_string(v.requisitos, ' '))), 'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou')
              ~ $rx$\y(bilingue|bilingual|trilingue|english|requiere ingles|evaluacion de ingles|ingles (avanzado|intermedio|fluido|conversacional|nativo|oral|hablado|requerido|indispensable|obligatorio|medio|b1|b2|c1|c2)|ingles nivel (medio|alto|avanzado|intermedio)|ingles \(requerido|dominio (del|de) ingles|nivel de ingles|manejo (del|de) ingles|frances (avanzado|intermedio|fluido|conversacional)|dominio del frances|portugues (avanzado|intermedio|fluido)|aleman (avanzado|intermedio|fluido)|italiano (avanzado|intermedio|fluido))\y$rx$ then 'bilingues' end,$n$);
  if position('src/lib/bilingue.ts' in d) = 0 then raise exception 'no se encontró la regla de bilingues'; end if;
  execute d;
end $d$;

do $d$
declare d text;
begin
  d := pg_get_functiondef('privado.coleccion_nombre(text)'::regprocedure);
  d := replace(d, $o$'Bilingües'$o$, $n$'Enlace Bilingüe'$n$);
  execute d;
  d := pg_get_functiondef('privado.alertas_para_enviar_v3'::regproc);
  if position('''/bilingue''' in d) = 0 then
    d := replace(d, $o$        when p.s_col = 'sin-experiencia' and p.s_area is null and p.s_prov is null then sitio || '/primer-empleo'$o$,
      $n$        when p.s_col = 'sin-experiencia' and p.s_area is null and p.s_prov is null then sitio || '/primer-empleo'
        when p.s_col = 'bilingues' and p.s_area is null and p.s_prov is null then sitio || '/bilingue'$n$);
    if position('''/bilingue''' in d) = 0 then raise exception 'no se encontró el enlace de primer empleo'; end if;
    execute d;
  end if;
end $d$;
