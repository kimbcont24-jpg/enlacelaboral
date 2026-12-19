
-- Enlace Turismo e Industria (19 dic 2026): alertas por sector. Las reglas son las mismas de src/lib/turismo.ts e industria.ts.
create or replace function privado.coleccion_nombre(c text) returns text language sql immutable as $f$
  select case c when 'sector-publico' then 'Sector público' when 'zonas-francas' then 'Zonas francas' when 'remoto' then 'Desde casa'
    when 'sin-experiencia' then 'Sin experiencia' when 'con-salario' then 'Con salario visible' when 'bilingues' then 'Bilingües'
    when 'turismo' then 'Enlace Turismo' when 'industria' then 'Enlace Industria' end
$f$;

create or replace function public.suscribir_alerta(p_email text, p_area text default null, p_provincia text default null, p_coleccion text default null)
 returns text language plpgsql security definer set search_path to '' as $f$
declare v_col text := nullif(trim(p_coleccion), '');
begin
  if p_email is null or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(p_email) > 200 then raise exception 'correo no válido'; end if;
  if v_col is not null and v_col not in ('sector-publico','zonas-francas','remoto','sin-experiencia','con-salario','bilingues','turismo','industria') then raise exception 'tipo no válido'; end if;
  if exists (select 1 from public.alertas where lower(email) = lower(trim(p_email)) and coalesce(area,'') = coalesce(nullif(trim(p_area),''),'')
             and coalesce(provincia,'') = coalesce(nullif(trim(p_provincia),''),'') and coalesce(coleccion,'') = coalesce(v_col,'') and activa) then
    return 'ok';
  end if;
  if (select count(*) from public.alertas where lower(email) = lower(trim(p_email)) and activa) >= 5 then return 'limite'; end if;
  insert into public.alertas (email, area, provincia, coleccion) values (lower(trim(p_email)), nullif(trim(p_area),''), nullif(trim(p_provincia),''), v_col)
  on conflict (lower(email), coalesce(area,''), coalesce(provincia,''), coalesce(coleccion,'')) do update set activa = true;
  return 'ok';
end $f$;

CREATE OR REPLACE FUNCTION public.vacante_colecciones(v vacantes)
 RETURNS text[]
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  with b as (
    select
      coalesce(v.etiquetas, '{}') as tags,
      translate(lower(coalesce((select substr(e, 11) from unnest(v.etiquetas) e where e like 'm:empresa:%' limit 1), '')),
        'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou') as emp,
      translate(lower(concat_ws(' ', v.titulo,
        (select substr(e, 11) from unnest(v.etiquetas) e where e like 'm:empresa:%' limit 1),
        v.descripcion, array_to_string(v.requisitos, ' '),
        (select substr(e, 11) from unnest(v.etiquetas) e where e like 'm:aplicar:%' limit 1),
        (select substr(e, 14) from unnest(v.etiquetas) e where e like 'm:fuente_url:%' limit 1))),
        'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou') as txt,
      translate(lower(coalesce(v.titulo, '')), 'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou') as ti
  )
  select array_remove(array[
    case when 'sector:publico' = any(tags) then 'sector-publico'
         when 'sector:privado' = any(tags) then null
         when emp ~ ('^ministerio|^viceministerio|^ayuntamiento|^alcaldia|^junta (de )?distrito|^gobernacion|^direccion general|^direccion nacional|^instituto nacional|^instituto dominicano|^consejo nacional|^oficina nacional|^oficina presidencial|^servicio nacional|^superintendencia|^tesoreria|^procuraduria|^contraloria|^camara de cuentas|^camara de diputados|^senado de la republica|^poder judicial|^tribunal (constitucional|superior)|^suprema corte|^junta central electoral|^defensor del pueblo|^policia nacional|^ejercito|^armada de republica|^fuerza aerea|\ygob(ierno)?\.do\y|\ygobierno (de|dominicano)\y|presidencia de la republica'
              || '|\y(map|mescyt|minerd|minpre|mopc|mivhed|mitur|miderec|mepyd|mimarena|indotel|infotep|inapa|caasd|coraasan|coraavega|edesur|edenorte|edeeste|etedel?|egehid|cdeee|dgii|dga|dgcp|digecog|tss|sisalril|senasa|sns|idoppril|conadis|conani|inabie|inespre|inabima|inaipi|isfodosu|uasd|itla|optic|ogtic|propeep|adess|onapi|onamet|oms[ae]|opret|intrant|digesett|indrhi|iad|bagricola|proindustria|banreservas|banco central)\y'
              || '|instituto superior de formacion docente salome urena')
           or txt ~ '\y(concurso (publico|externo|interno)|portal concursa|map\.gob\.do/concursa|ley 41-08|funcion publica|servidora? publico)\y|@[a-z0-9_.-]+\.gob\.do\y|\ygob\.do/'
         then 'sector-publico' end,
    case when 'sector:zona-franca' = any(tags)
           or emp ~ '\y(eaton|baxter|medtronic|fenwal|fresenius|becton|cardinal health|edwards lifesciences|jabil|hanesbrands|b\. braun|abbott|smurfit|schad|production automation|zona franca)\y'
           or txt ~ '\yzona franca\y|\yparque industrial\y'
         then 'zonas-francas' end,
    case when v.modalidad = 'Remoto' or v.provincia = 'Remoto desde RD' then 'remoto' end,
    case when v.experiencia = 'Sin experiencia' or 'incl:primer-empleo' = any(tags) then 'sin-experiencia' end,
    case when coalesce(v.salario_min, 0) > 0 or txt ~ 'rd\$ ?[0-9]{1,3}[,.]?[0-9]{3}' then 'con-salario' end,
    case when txt ~ '\y(bilingue|ingles (avanzado|intermedio|fluido|conversacional|b2|c1)|dominio del ingles|nivel de ingles|english|bilingual)\y' then 'bilingues' end,
    -- Enlace Turismo e Industria (19 dic 2026)
    case when (b.emp ~ $rx$hotel|resort|hyatt|meli[aa]|barcel[oo]|iberostar|\yriu\y|majestic|paradisus|palladium|excellence|secrets|dreams|zo[eë]try|club med|sanctuary|cap ?cana|marina|dominicus|catalonia|lopesan|nickelodeon|eden roc|hard rock|four seasons|aloft|hilton|marriott|sheraton|embassy suites|courtyard|doubletree|w punta|moon palace|occidental|serenade|royalton|be live|whala|impressive|princess|sunscape|breathless|santo domingo bay|holiday inn|intercontinental|renaissance|zem[ii]|casa de campo|amresorts|playa|beach|aeropuerto|arajet|aerol[ii]nea|\ytui\y|amstar|hotelbeds|excursi|\ytours?\y|turis|vacation club|cruceros?|tain[oo] bay|amber cove$rx$ or b.ti ~ $rx$camarist|ama de llaves|gobernant|housekeep|houseman|pasiller|front ?desk|front office|concierge|botones|bell ?boy|maletero|guest|hu[ee]sped|animador|animaci[oo]n tur|entertainment|salvavidas|socorrista|resort|hotel|turis|excursi|\ytour|\yspa\y|buceo|tripulant|azafat|aerol[ii]nea$rx$) then 'turismo' end,
    case when (not (b.emp ~ $rx$hotel|resort|hyatt|meli[aa]|barcel[oo]|iberostar|\yriu\y|majestic|paradisus|palladium|excellence|secrets|dreams|zo[eë]try|club med|sanctuary|cap ?cana|marina|dominicus|catalonia|lopesan|nickelodeon|eden roc|hard rock|four seasons|aloft|hilton|marriott|sheraton|embassy suites|courtyard|doubletree|w punta|moon palace|occidental|serenade|royalton|be live|whala|impressive|princess|sunscape|breathless|santo domingo bay|holiday inn|intercontinental|renaissance|zem[ii]|casa de campo|amresorts|playa|beach|aeropuerto|arajet|aerol[ii]nea|\ytui\y|amstar|hotelbeds|excursi|\ytours?\y|turis|vacation club|cruceros?|tain[oo] bay|amber cove$rx$ or b.ti ~ $rx$camarist|ama de llaves|gobernant|housekeep|houseman|pasiller|front ?desk|front office|concierge|botones|bell ?boy|maletero|guest|hu[ee]sped|animador|animaci[oo]n tur|entertainment|salvavidas|socorrista|resort|hotel|turis|excursi|\ytour|\yspa\y|buceo|tripulant|azafat|aerol[ii]nea$rx$) and not b.ti ~ $rx$vend|ventas|mercaderist|promotor|cajer|\yti\y|software|datos|sistemas|desarroll|psic[oo]log|m[ee]dic|enfermer|farmac[ee]utic[oa] (regente|de mostrador)|pista|estaci[oo]n de servicio|combustible|call center|servicio al cliente$rx$ and not b.emp ~ $rx$medicina|cirug|est[ee]tic|odontol|dental|cl[ii]nica|hospital|centro m[ee]dico|impuestos|ministerio|direcci[oo]n general|banco|seguros$rx$ and (b.emp ~ $rx$industri|zona franca|free zone|manufactur|f[aa]brica|\yplanta\y|textil|pl[aa]stic|envase|packag|cart[oo]n|corrugad|metal|acero|alumin|cement|baxter|medtronic|b\. ?braun|eaton|hanes|gildan|fresenius|edwards|biomerics|medline|cardinal health|rockwell|cervecer|induveca|grupo rica|molinos|argos|domicem|termo envases|skyplast|bisono|cano industrial|claudette|invema|nestl[ee]|unilever|colgate|procter|helados bon|mercasid|la famosa|baldom|mabe|tabacalera|tabaco|cigar|davidoff|vitarte|pasteurizadora|agroindustr|ferquido|cerveza|refrescos|bepensa|coca.?cola|pepsi|pinturas|popular de pinturas|lanco|farmac[ee]utic|dispositivos m[ee]dicos|hospira|b braun|amphenol|\ylear\y|ge healthcare|smith ?& ?nephew|tecnoplast|plasticos|ensambl|electromec|siderurg|metaldom|gerdau|fundici|imprenta|litograf|empaque|inyecci|extrusi|caribbean packaging|atlantic caribbean|zona industrial|velvety|higi[ee]nic|papel tissue|detergent|jab[oo]n|cosm[ee]tic$rx$ or v.area = 'Producción' or b.ti ~ $rx$operari|producci[oo]n|ensambl|montacarg|calidad|inspector|planificador|supervisor de (producci|planta|l[ii]nea|turno)|l[ii]der de l[ii]nea|t[ee]cnico (de |en )?(mantenimiento|electromec|industrial|instrumentaci|refrigeraci|el[ee]ctric|electr[oo]nic|mec[aa]nic|automatizaci)|electromec|soldad|tornero|\ytorno\y|maquinista|operador(a)? de (m[aa]quina|montacarg|equipo|planta|extrus|inyec|caldera)|empaque|empacador|manufactura|ingenier[oa] (industrial|de procesos|de calidad|de manufactura|de producci|mec[aa]nic)|seguridad industrial|\ysso\y|\yhse\y|\yehs\y|\yplanta\y|almac[ee]n|almacenista|guardaalmac|despacho|bodega|caldera|metrolog|\ylean\y|kaizen|mantenimiento industrial$rx$)) then 'industria' end
  ], null) from b;
$function$;

CREATE OR REPLACE FUNCTION privado.alertas_para_enviar_v3(p_max integer DEFAULT 90, p_correos text[] DEFAULT NULL::text[])
 RETURNS TABLE(email text, alerta_ids uuid[], asunto text, html text, total integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  sitio constant text := 'https://enlacelaboralrd.com';
  f constant text := 'font-family:''Segoe UI'',Roboto,Helvetica,Arial,sans-serif;';
  hora int := extract(hour from now() at time zone 'America/Santo_Domingo')::int;
  saludo text := case when hora < 12 then 'Buenos días' when hora < 19 then 'Buenas tardes' else 'Buenas noches' end;
  fecha text := (array['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'])[extract(dow from now() at time zone 'America/Santo_Domingo')::int + 1]
    || ' ' || extract(day from now() at time zone 'America/Santo_Domingo')::int || ' de '
    || (array['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'])[extract(month from now() at time zone 'America/Santo_Domingo')::int];
  wa text := 'https://wa.me/?text=' || replace(replace(replace(replace(replace('Mira las vacantes nuevas de hoy en Enlace Laboral RD. Puedes activar alertas gratis y te llegan al correo: https://enlacelaboralrd.com/vacantes?utm_source=alerta_compartida', ' ', '%20'), ':', '%3A'), '/', '%2F'), '?', '%3F'), '=', '%3D');
  utm constant text := 'utm_source=alerta&amp;utm_medium=email&amp;utm_campaign=alerta_diaria';
begin
  return query
  with subs as materialized (
    select a.*, greatest(coalesce(a.ultimo_envio, a.created_at - interval '1 day'), now() - interval '7 days') as desde
    from public.alertas a where a.activa and (p_correos is null or lower(a.email) = any(p_correos))
  ), nuevas as materialized (
    select v.id, v.titulo, v.provincia, v.area, v.modalidad, v.tipo, v.experiencia, v.salario_min, v.salario_max, v.created_at,
      public.vacante_colecciones(v) as cols,
      coalesce(nullif((select substr(e, 11) from unnest(v.etiquetas) e where e like 'm:empresa:%' limit 1), ''), 'Empresa no indicada') as empresa
    from public.vacantes v where v.estado = 'publicada' and v.created_at > now() - interval '7 days'
  ), pares as (
    select s.id as sid, s.email as correo, s.token, s.area as s_area, s.provincia as s_prov, s.coleccion as s_col, n.*,
      row_number() over (partition by s.id order by (coalesce(n.salario_min,0) > 0) desc, n.created_at desc) as rn,
      count(*) over (partition by s.id) as cuantas
    from subs s join nuevas n on n.created_at > s.desde
      and (s.area is null or s.area = n.area)
      and (s.provincia is null or s.provincia = n.provincia)
      and (s.coleccion is null or s.coleccion = any(n.cols))
  ), top_correo as (
    select distinct on (p.correo) p.correo, p.sid as top_sid, p.id as top_id, p.titulo as top_titulo, p.empresa as top_empresa, p.salario_min as top_smin
    from pares p order by p.correo, p.cuantas desc, p.sid, p.rn
  ), por_alerta as (
    select p.sid, p.correo, p.token, p.s_area, p.s_prov, p.s_col, max(p.cuantas)::int as cuantas,
      concat_ws(' · ', privado.coleccion_nombre(p.s_col), coalesce(p.s_area, case when p.s_col is null then 'Todas las áreas' end), coalesce(p.s_prov, 'Todo el país')) as filtro,
      case
        when p.s_col in ('turismo', 'industria') and p.s_area is null and p.s_prov is null then sitio || '/' || p.s_col
        when p.s_col is not null and p.s_area is null and p.s_prov is null then sitio || '/empleos/' ||
          case p.s_col when 'con-salario' then 'con-salario-visible' when 'bilingues' then 'empleos-bilingues' else p.s_col end
        else sitio || '/vacantes' || coalesce('?' || nullif(concat_ws('&amp;',
          case when p.s_area is not null then 'area=' || replace(p.s_area, ' ', '%20') end,
          case when p.s_prov is not null then 'provincia=' || replace(p.s_prov, ' ', '%20') end), ''), '')
      end as ver_todas,
      string_agg(privado.alerta_v2_tarjeta(p.id, p.titulo, p.empresa, p.provincia, p.area, p.modalidad, p.tipo, p.experiencia,
                   p.salario_min, p.salario_max, p.created_at, (p.id = t.top_id and p.sid = t.top_sid), p.rn::int), '' order by p.rn)
        filter (where p.rn <= 10 and (p.id <> t.top_id or p.sid = t.top_sid)) as filas
    from pares p join top_correo t on t.correo = p.correo
    group by p.sid, p.correo, p.token, p.s_area, p.s_prov, p.s_col
  ), por_correo as (
    select a.correo, array_agg(a.sid) as ids, count(*)::int as n_alertas,
      (select count(distinct x.id)::int from pares x where x.correo = a.correo) as tot,
      (select count(distinct x.id)::int from pares x where x.correo = a.correo and coalesce(x.salario_min,0) > 0) as con_sal,
      (select count(distinct x.empresa)::int from pares x where x.correo = a.correo and x.empresa <> 'Empresa no indicada') as n_emp,
      (select count(distinct x.provincia)::int from pares x where x.correo = a.correo) as n_prov,
      bool_or(a.s_col = 'sector-publico') as estado,
      string_agg(
        '<tr><td style="padding:' || case when a.n = 1 then '34px' else '26px' end || ' 24px 6px 24px;' || f || '">'
        || '<p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#1d6ff2;">' || case when a.n_total > 1 then 'Alerta ' || a.n || ' de ' || a.n_total || ' &nbsp;·&nbsp; ' else 'Tu alerta &nbsp;·&nbsp; ' end || privado.html(a.filtro) || '</p>'
        || '<p style="margin:0 0 16px 0;font-size:20px;line-height:27px;font-weight:700;color:#0f172a;">' || a.cuantas || case when a.cuantas = 1 then ' vacante nueva' else ' vacantes nuevas' end || '</p>'
        || case when a.s_col = 'sector-publico' then '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px 0;border-left:3px solid #1d6ff2;"><tr><td style="padding:2px 0 2px 14px;' || f || 'font-size:14px;line-height:21px;color:#475569;">Las plazas del Estado tienen plazos cortos. Entra hoy, revisa la fecha de cierre y prepara tus documentos antes de aplicar.</td></tr></table>' else '' end
        || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' || coalesce(a.filas, '') || '</table>'
        || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:4px;"><tr><td align="center" style="padding:6px 0 4px 0;">'
        ||   '<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:10px;border:1px solid #0a2f5c;"><a href="' || a.ver_todas || case when a.ver_todas like '%?%' then '&amp;' else '?' end || utm || '&amp;utm_content=ver_todas" style="display:inline-block;padding:11px 22px;' || f || 'font-size:14px;font-weight:600;color:#0a2f5c;text-decoration:none;">'
        ||   case when a.cuantas > 10 then 'Ver las ' || a.cuantas || ' vacantes de esta alerta' else 'Ver más empleos como estos' end || '</a></td></tr></table>'
        || '</td></tr><tr><td align="center" style="padding:10px 0 0 0;' || f || 'font-size:12px;"><a href="' || sitio || '/baja?t=' || a.token || '" style="color:#94a3b8;">Dejar de recibir esta alerta</a></td></tr></table>'
        || '</td></tr>',
        '' order by a.n) as bloques
    from (select pa.*, row_number() over (partition by pa.correo order by pa.cuantas desc, pa.sid) as n, count(*) over (partition by pa.correo) as n_total from por_alerta pa) a
    group by a.correo
  ), listo as (
    select c.*, t.top_titulo, t.top_empresa, t.top_smin,
      case when char_length(t.top_titulo) > 42 then rtrim(left(t.top_titulo, 40)) || '…' else t.top_titulo end as top_corto
    from por_correo c join top_correo t on t.correo = c.correo
  )
  select l.correo, l.ids,
    case
      when l.tot = 1 and l.estado then 'Nueva plaza del Estado: ' || l.top_corto
      when l.tot = 1 then 'Nueva vacante para ti: ' || l.top_corto
      when l.estado then l.tot || ' vacantes nuevas para ti, con plazas del Estado'
      else l.tot || ' vacantes nuevas coinciden con tu alerta'
    end,
    '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>Tu alerta de empleo · Enlace Laboral RD</title></head>'
    || '<body style="margin:0;padding:0;background:#eef2f7;">'
    || '<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">'
    || privado.html(l.top_titulo) || ' en ' || privado.html(l.top_empresa)
    || case when coalesce(l.top_smin,0) > 0 then ', desde RD$' || to_char(l.top_smin, 'FM999,999,999') else '' end
    || case when l.tot > 1 then ', y ' || (l.tot - 1) || case when l.tot = 2 then ' vacante más' else ' vacantes más' end || ' que coinciden con tu alerta.' else '. Coincide con tu alerta.' end
    || '&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f7;"><tr><td align="center" style="padding:24px 10px;">'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#061a35;border-radius:20px;overflow:hidden;">'
    || '<tr><td style="padding:26px 30px 0 30px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
    ||   '<td valign="middle"><a href="' || sitio || '/?' || utm || '&amp;utm_content=logo"><img src="' || sitio || '/email/logo-blanco-440.png" width="140" alt="Enlace Laboral RD" style="display:block;border:0;width:140px;height:auto;"></a></td>'
    ||   '<td valign="middle" align="right" style="' || f || 'font-size:12px;font-weight:600;color:#8EC1FF;">' || fecha || '</td>'
    || '</tr></table></td></tr>'
    || '<tr><td style="padding:34px 30px 8px 30px;' || f || '">'
    ||   '<p style="margin:0 0 12px 0;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#8EC1FF;">Tu alerta de empleo</p>'
    ||   '<h1 style="margin:0 0 14px 0;font-size:29px;line-height:37px;font-weight:700;letter-spacing:-.3px;color:#ffffff;">' || saludo || '. '
    ||   case when l.tot = 1 then 'Salió <span style="color:#8EC1FF;">una vacante nueva</span> que coincide contigo.' else 'Hay <span style="color:#8EC1FF;">' || l.tot || ' vacantes nuevas</span> que coinciden contigo.' end || '</h1>'
    ||   '<p style="margin:0;font-size:16px;line-height:26px;color:#b8c7dd;">'
    ||   case when l.tot = 1 then 'La revisamos antes de enviártela. ' else 'Las revisamos y ordenamos por ti: primero las que muestran el salario. ' end
    ||   'Aplicar en los primeros días te ayuda a que revisen tu CV con más calma.</p>'
    || '</td></tr>'
    || '<tr><td style="padding:22px 24px 34px 24px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
    ||   '<td width="33%" align="center" style="padding:16px 4px;border:1px solid #1f3a60;border-radius:14px;' || f || '"><div style="font-size:28px;line-height:32px;font-weight:700;color:#ffffff;">' || l.tot || '</div><div style="margin-top:4px;font-size:12px;color:#8EC1FF;">' || case when l.tot = 1 then 'vacante nueva' else 'vacantes nuevas' end || '</div></td>'
    ||   '<td width="8"></td>'
    ||   '<td width="33%" align="center" style="padding:16px 4px;border:1px solid #1f3a60;border-radius:14px;' || f || '"><div style="font-size:28px;line-height:32px;font-weight:700;color:#ffffff;">' || greatest(l.n_emp, 1) || '</div><div style="margin-top:4px;font-size:12px;color:#8EC1FF;">' || case when greatest(l.n_emp,1) = 1 then 'empresa contratando' else 'empresas contratando' end || '</div></td>'
    ||   '<td width="8"></td>'
    ||   case when l.con_sal > 0 then
           '<td width="33%" align="center" style="padding:16px 4px;border:1px solid #1f3a60;border-radius:14px;' || f || '"><div style="font-size:28px;line-height:32px;font-weight:700;color:#ffffff;">' || l.con_sal || '</div><div style="margin-top:4px;font-size:12px;color:#8EC1FF;">con salario visible</div></td>'
         else
           '<td width="33%" align="center" style="padding:16px 4px;border:1px solid #1f3a60;border-radius:14px;' || f || '"><div style="font-size:28px;line-height:32px;font-weight:700;color:#ffffff;">' || greatest(l.n_prov, 1) || '</div><div style="margin-top:4px;font-size:12px;color:#8EC1FF;">' || case when greatest(l.n_prov,1) = 1 then 'provincia' else 'provincias' end || '</div></td>'
         end
    || '</tr></table></td></tr>'
    || '<tr><td style="background:#f6f8fb;padding:0 0 22px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' || l.bloques || '</table></td></tr>'
    || '<tr><td style="padding:34px 30px 10px 30px;' || f || '">'
    ||   '<p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#8EC1FF;">Antes de aplicar</p>'
    ||   '<p style="margin:0 0 20px 0;font-size:20px;line-height:28px;font-weight:700;color:#ffffff;">Tres pasos que marcan la diferencia</p>'
    ||   '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">'
    ||   (select string_agg(
           '<tr><td width="44" valign="top" style="padding:0 0 18px 0;"><div style="width:30px;height:30px;line-height:30px;border-radius:999px;background:#8EC1FF;color:#061a35;' || f || 'font-size:13px;font-weight:700;text-align:center;">' || k || '</div></td>'
           || '<td valign="top" style="padding:3px 0 18px 0;' || f || '"><p style="margin:0 0 3px 0;font-size:15px;font-weight:700;color:#ffffff;">' || t1 || '</p><p style="margin:0;font-size:14px;line-height:22px;color:#b8c7dd;">' || t2 || '</p></td></tr>', '' order by k)
         from (values
           (1, 'Lee la vacante completa', 'Fíjate en los requisitos, el horario y cómo piden que apliques. Seguir esas indicaciones ya te pone delante de muchos.'),
           (2, 'Llega con un CV claro', 'Si todavía no lo tienes al día, <a href="' || sitio || '/cv?' || utm || '&amp;utm_content=cv" style="color:#8EC1FF;font-weight:600;">créalo gratis en Enlace</a> y descárgalo en PDF en pocos minutos.'),
           (3, 'Nadie serio te cobra', 'Si te piden dinero por una entrevista, un curso o un uniforme, es estafa. <a href="' || sitio || '/herramientas/verificar-oferta?' || utm || '&amp;utm_content=verificar" style="color:#8EC1FF;font-weight:600;">Verifica una oferta aquí</a>.')
         ) as pasos(k, t1, t2))
    ||   '</table>'
    || '</td></tr>'
    || '<tr><td style="padding:6px 30px 14px 30px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a2f5c;background-image:linear-gradient(135deg,#0a2f5c 0%,#0f3f86 100%);border-radius:16px;"><tr><td align="center" style="padding:28px 26px;' || f || '">'
    ||   '<p style="margin:0 0 6px 0;font-size:19px;line-height:27px;font-weight:700;color:#ffffff;">¿Conoces a alguien que esté buscando empleo?</p>'
    ||   '<p style="margin:0 auto 18px auto;max-width:420px;font-size:14px;line-height:22px;color:#c9d8ee;">Reenvíale este correo o compártele Enlace Laboral. Una vacante que llega a tiempo puede cambiarle el mes a alguien.</p>'
    ||   '<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td style="border-radius:10px;background:#ffffff;"><a href="' || wa || '" style="display:inline-block;padding:12px 22px;' || f || 'font-size:14px;font-weight:600;color:#061a35;text-decoration:none;">Compartir por WhatsApp</a></td></tr></table>'
    || '</td></tr></table></td></tr>'
    || '<tr><td align="center" style="padding:26px 30px 6px 30px;' || f || '">'
    ||   '<p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#8EC1FF;">Síguenos</p>'
    ||   '<p style="margin:0 0 14px 0;font-size:14px;line-height:22px;color:#b8c7dd;">Publicamos vacantes nuevas todos los días también en nuestras redes y canales.</p>'
    ||   '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
    ||   (select string_agg('<td style="padding:4px;"><a href="' || u || '" style="display:block;padding:10px 4px;border:1px solid #2a4a75;border-radius:10px;' || f || 'font-size:12px;font-weight:600;color:#ffffff;text-decoration:none;text-align:center;">' || r || '</a></td>', '' order by o)
          from (values (1,'WhatsApp','https://whatsapp.com/channel/0029Vb7GW0UKLaHf3idEm62D'), (2,'Instagram','https://www.instagram.com/enlacelaboralrd'),
                       (3,'Telegram','https://t.me/enlacelaboral'), (4,'LinkedIn','https://www.linkedin.com/company/enlacelaboralrd'),
                       (5,'Facebook','https://www.facebook.com/109048674048597')) as redes(o, r, u))
    ||   '</tr></table>'
    || '</td></tr>'
    || '<tr><td style="padding:22px 30px 28px 30px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #1f3a60;"><tr>'
    ||   '<td width="56" valign="top" style="padding-top:22px;"><img src="' || sitio || '/icon-192.png" width="42" height="42" alt="" style="display:block;border:0;border-radius:10px;"></td>'
    ||   '<td valign="top" style="padding-top:22px;' || f || '">'
    ||     '<p style="margin:0;font-size:14px;color:#b8c7dd;">Mucho éxito en tu búsqueda,</p>'
    ||     '<p style="margin:2px 0 0 0;font-size:15px;font-weight:700;color:#ffffff;">Equipo de Empleo · Enlace Laboral RD</p>'
    ||     '<p style="margin:2px 0 8px 0;font-size:13px;color:#8EC1FF;">Conectamos talento con oportunidades reales</p>'
    ||     '<p style="margin:0;font-size:13px;color:#8fa3bf;"><a href="' || sitio || '/?' || utm || '&amp;utm_content=firma" style="color:#ffffff;text-decoration:none;">enlacelaboralrd.com</a> &nbsp;·&nbsp; <a href="mailto:info@enlacelaboralrd.com" style="color:#8fa3bf;text-decoration:none;">info@enlacelaboralrd.com</a></p>'
    ||   '</td></tr></table></td></tr>'
    || '</table>'
    || '<p style="margin:18px auto 0 auto;max-width:520px;' || f || 'font-size:11px;line-height:17px;color:#8494ad;text-align:center;">Recibes este correo porque activaste '
    || case when l.n_alertas > 1 then l.n_alertas || ' alertas gratis' else 'una alerta gratis' end
    || ' en Enlace Laboral RD con ' || privado.html(l.correo) || '. Puedes darte de baja con el enlace que aparece debajo de cada alerta.<br>Enlace Laboral RD · Santo Domingo, República Dominicana</p>'
    || '</td></tr></table></body></html>',
    l.tot
  from listo l order by l.correo limit greatest(p_max, 1);
end $function$;
