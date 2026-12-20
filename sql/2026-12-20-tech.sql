-- Enlace Tech (20 dic 2026): colección «tech» con la misma regla que src/lib/tech.ts (por el título).
do $d$
declare d text;
begin
  d := pg_get_functiondef('public.vacante_colecciones(public.vacantes)'::regprocedure);
  if position('src/lib/tech.ts' in d) > 0 then return; end if;
  d := replace(d, $o$ then 'salud' end
  ], null) from b, r;$o$, $n$ then 'salud' end,
    -- Enlace Tech (misma regla que src/lib/tech.ts, 20 dic 2026)
    case when ti !~ $rx$contab|contador|utility|audio|iluminacion|\yav\y|limpieza|conserj|servicios generales|redes sociales|community|contenido|\yseo\y|marketing|mercadeo|data entry|procesador|digitador|ventas|vendedor|ejecutiv[oa](\(a\))? (de )?(ventas|cuentas|negocios)|celulares|auxiliar de servicios|recursos humanos|\yhr\y|gestion humana|medios digitales|reportes regulatorios$rx$
          and ti ~ $rx$desarrollador|developer|programador|programacion|software|full ?stack|front ?end|back ?end|devops|devsecops|\yqa\y|quality assurance|tester|ciberseguridad|cybersecurity|seguridad (de la )?informacion|\ydata\y|\ydatos\y|cientific[oa] de datos|\ybi\y|business intelligence|inteligencia de negocios?|power bi|machine learning|inteligencia artificial|\yia\y|\yllm\y|\ycloud\y|\yredes\y|network|infraestructura|\ysistemas\y|\yti\y|\yit\y|tecnolog|help ?desk|tecnico\(?a?\)? de soporte|soporte (tecnico|ti|it|de tecnologia)|oficial de soporte|\yux\y|\yui\y|product (owner|manager|design)|scrum|\ysap\y|\yerp\y|enterprise resource|dynamics|consultor\(?a?\)? funcional|base de datos|\ydba\y|\yweb\y|\ymovil\y|android|\yios\y|telecomunicaciones|fibra optica|cableado|automatizacion|transformacion digital|engineer\y$rx$ then 'tech' end
  ], null) from b, r;$n$);
  if position('src/lib/tech.ts' in d) = 0 then raise exception 'no se encontró el final de vacante_colecciones'; end if;
  execute d;
end $d$;

do $d$
declare d text;
begin
  d := pg_get_functiondef('public.suscribir_alerta(text,text,text,text)'::regprocedure);
  if position('''tech''' in d) = 0 then
    d := replace(d, $o$'mandos-medios','directivos')$o$, $n$'mandos-medios','directivos','tech')$n$);
    if position('''tech''' in d) = 0 then raise exception 'no se encontró la lista de suscribir_alerta'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('privado.coleccion_nombre(text)'::regprocedure);
  if position('''tech''' in d) = 0 then
    d := replace(d, $o$when 'salud' then 'Enlace Salud' end$o$, $n$when 'salud' then 'Enlace Salud' when 'tech' then 'Enlace Tech' end$n$);
    if position('''tech''' in d) = 0 then raise exception 'no se encontró coleccion_nombre'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('privado.alertas_para_enviar_v3'::regproc);
  if position('''/tech''' in d) = 0 then
    d := replace(d, $o$        when p.s_col = 'bilingues' and p.s_area is null and p.s_prov is null then sitio || '/bilingue'$o$,
      $n$        when p.s_col = 'bilingues' and p.s_area is null and p.s_prov is null then sitio || '/bilingue'
        when p.s_col = 'tech' and p.s_area is null and p.s_prov is null then sitio || '/tech'$n$);
    if position('''/tech''' in d) = 0 then raise exception 'no se encontró el enlace de bilingüe'; end if;
    execute d;
  end if;
end $d$;
