-- Copia de la migración salud_hidalgos_20dic: «Hidalgos» (Farmacias Los Hidalgos) cuenta como salud.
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
  ), r as (
    select
      $rx$hotel|resort|hyatt|meli[aa]|barcel[oo]|iberostar|\yriu\y|majestic|paradisus|palladium|excellence|secrets|dreams|zo[eë]try|club med|sanctuary|cap ?cana|marina|dominicus|catalonia|lopesan|nickelodeon|eden roc|hard rock|four seasons|aloft|hilton|marriott|sheraton|embassy suites|courtyard|doubletree|w punta|moon palace|occidental|serenade|royalton|be live|whala|impressive|princess|sunscape|breathless|santo domingo bay|holiday inn|intercontinental|renaissance|zem[ii]|casa de campo|amresorts|playa|beach|aeropuerto|arajet|aerol[ii]nea|\ytui\y|amstar|hotelbeds|excursi|\ytours?\y|turis|vacation club|cruceros?|tain[oo] bay|amber cove$rx$ as emp_tur,
      $rx$camarist|ama de llaves|gobernant|housekeep|houseman|pasiller|front ?desk|front office|concierge|botones|bell ?boy|maletero|guest|hu[ee]sped|animador|animaci[oo]n tur|entertainment|salvavidas|socorrista|resort|hotel|turis|excursi|\ytour|\yspa\y|buceo|tripulant|azafat|aerol[ii]nea$rx$ as pue_tur,
      $rx$vend|ventas|mercaderist|promotor|cajer|\yti\y|software|datos|sistemas|desarroll|psic[oo]log|m[ee]dic|enfermer|farmac[ee]utic[oa] (regente|de mostrador)|pista|estaci[oo]n de servicio|combustible|call center|servicio al cliente$rx$ as no_ind,
      $rx$medicina|medipath|patolog|cirug|est[ee]tic|odontol|dental|cl[ii]nica|hospital|centro m[ee]dico|impuestos|ministerio|direcci[oo]n general|banco|seguros$rx$ as salud,
      $rx$industri|zona franca|free zone|manufactur|f[aa]brica|\yplanta\y|textil|pl[aa]stic|envase|packag|cart[oo]n|corrugad|metal|acero|alumin|cement|baxter|medtronic|nissha|b\. ?braun|eaton|hanes|gildan|fresenius|edwards|biomerics|medline|cardinal health|rockwell|cervecer|induveca|grupo rica|molinos|argos|domicem|termo envases|skyplast|bisono|cano industrial|claudette|invema|nestl[ee]|unilever|colgate|procter|helados bon|mercasid|la famosa|baldom|mabe|tabacalera|tabaco|cigar|davidoff|vitarte|pasteurizadora|agroindustr|ferquido|cerveza|refrescos|bepensa|coca.?cola|pepsi|pinturas|popular de pinturas|lanco|farmac[ee]utic|dispositivos m[ee]dicos|hospira|b braun|amphenol|\ylear\y|ge healthcare|smith ?& ?nephew|tecnoplast|plasticos|ensambl|electromec|siderurg|metaldom|gerdau|fundici|imprenta|litograf|empaque|inyecci|extrusi|caribbean packaging|atlantic caribbean|zona industrial|velvety|higi[ee]nic|papel tissue|detergent|jab[oo]n|cosm[ee]tic$rx$ as emp_ind,
      $rx$operari|producci[oo]n|ensambl|montacarg|calidad|inspector|planificador|supervisor de (producci|planta|l[ii]nea|turno)|l[ii]der de l[ii]nea|t[ee]cnico (de |en )?(mantenimiento|electromec|industrial|instrumentaci|refrigeraci|el[ee]ctric|electr[oo]nic|mec[aa]nic|automatizaci)|electromec|soldad|tornero|\ytorno\y|maquinista|operador(a)? de (m[aa]quina|montacarg|equipo|planta|extrus|inyec|caldera)|empaque|empacador|manufactura|ingenier[oa] (industrial|de procesos|de calidad|de manufactura|de producci|mec[aa]nic)|seguridad industrial|\ysso\y|\yhse\y|\yehs\y|\yplanta\y|almac[ee]n|almacenista|guardaalmac|despacho|bodega|caldera|metrolog|\ylean\y|kaizen|mantenimiento industrial$rx$ as pue_ind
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
           or emp ~ '\y(eaton|baxter|medtronic|nissha|fenwal|fresenius|becton|cardinal health|edwards lifesciences|jabil|hanesbrands|b\. braun|abbott|smurfit|schad|production automation|zona franca)\y'
           or txt ~ '\yzona franca\y|\yparque industrial\y'
         then 'zonas-francas' end,
    case when v.modalidad = 'Remoto' or v.provincia = 'Remoto desde RD' then 'remoto' end,
    case when v.tipo = 'Pasantía' or ti ~ $rx$pasante|pasantia|practicante|trainee|\yintern\y|internship|aprendiz$rx$ then 'sin-experiencia'
         when ti ~ $rx$senior|\ysr\y|encargad|\ylider|supervis|gerente|jef[ea]\y|coordinador|director|manager|gobernant$rx$ then null
         when v.experiencia = 'Sin experiencia' or 'incl:primer-empleo' = any(tags) then 'sin-experiencia'
         when v.experiencia in ('1-3 años', '3+ años', '3 años') then null
         when translate(lower(concat_ws(' ', v.descripcion, array_to_string(v.requisitos, ' '))), 'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou') ~ $rx$no (se )?(requiere|necesita|exige|es necesari[ao]) experiencia|con o sin experiencia|no importa (si no tienes |la )?experiencia|no necesitas experiencia|sin experiencia previa|primer empleo|recien graduad$rx$ then 'sin-experiencia'
         when ('incl:estudiantes' = any(tags) or translate(lower(concat_ws(' ', v.descripcion, array_to_string(v.requisitos, ' '))), 'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou') ~ $rx$estudiantes? (universitari|de termino|activ|de ultimo|de la carrera)|cursando|estudiando$rx$)
              and ti ~ $rx$auxiliar|asistente|representante|cajer|recepcion|mercaderista|agente|promotor|vendedor|digitador|operari|ayudante|mensajer|soporte|atencion|servicio al cliente|call center|telemarketing|encuestador|anfitri|host|mesero|camarer|barista|dependiente$rx$ and ti !~ $rx$senior|\ysr\y|principal|encargad|lider|supervis|gerente|jef[ea]|coordinador|director|especialista|manager|analista$rx$ then 'sin-experiencia' end,
    case when coalesce(v.salario_min, 0) > 0 or txt ~ 'rd\$ ?[0-9]{1,3}[,.]?[0-9]{3}' then 'con-salario' end,
    case when txt ~ '\y(bilingue|ingles (avanzado|intermedio|fluido|conversacional|b2|c1)|dominio del ingles|nivel de ingles|english|bilingual)\y' then 'bilingues' end,
    case when emp ~ r.emp_tur or ti ~ r.pue_tur then 'turismo' end,
    case when not (emp ~ r.emp_tur or ti ~ r.pue_tur) and not ti ~ r.no_ind and not emp ~ r.salud
              and (emp ~ r.emp_ind or v.area = 'Producción' or ti ~ r.pue_ind) then 'industria' end,
    case when privado.nivel_puesto(v.titulo, v.tipo) = 'Gerencial'
           or (privado.nivel_puesto(v.titulo, v.tipo) = 'Supervisión' and ti !~ $rx$jef[ea](\/a)? de partida$rx$) then 'mandos-medios' end,
    case when privado.nivel_puesto(v.titulo, v.tipo) = 'Directivo' then 'directivos' end,
    case when not (emp ~ r.emp_tur or ti ~ r.pue_tur) and not emp ~ r.emp_ind and v.area is distinct from 'Belleza y Cuidado Personal'
              and not emp ~ $rx$school|colegio|escuela|liceo|universidad|\yuapa\y|\ypucmm\y|\yintec\y|\yunibe\y|\yunphu\y|\yapec\y|\yuasd\y|\yitla\y|educa|cuidado infantil|guarderia|daycare|kinder|veterinari|\ycoaves$rx$
              and not ti ~ 'veterinari'
              and (v.area = 'Salud' or regexp_replace(emp, ',?\s*\y(proxim[oa]s?|cerca|frente|al lado|detras|esquina)\y.*$', '') ~ $rx$hospital(?!ity)|cl[ií]nic|policl[ií]nic|centro m[eé]dico|centro de salud|centro de atenci[oó]n primaria|laboratorio cl[ií]nico|laboratorio de referencia|amadita|medipath|patolog|diagn[oó]stic|imagenes|radiolog|banco de sangre|farmacia|pharmacy|\yfarma\y|farmaprix|farmavalue|farma value|farma extra|odontol|\ydental|[oó]ptic[oa]\y|centro [oó]ptico|rehabilitaci|fisio|geri[aá]tric|envejecient|hogar de ancianos|salud mental|psiqui|hemodi[aá]lisis|renal|oncol|materno|profamilia|cimer|cedimat|hidalgos|homs\y|corazones unidos|uni[oó]n m[eé]dica|\yars\y|senasa|serena salud|ser salud|vivamax|medipaz|alma ata|cemeco|\ysalud\y|m[eé]dic[oa]s?\y|medical$rx$ or ti ~ $rx$m[eé]dic[oa]\y|m[eé]dico\/a|enfermer|bioanal|flebotom|farmac[eé]utic|auxiliar de farmacia|dependiente de farmacia|regente|odont[oó]log|dentist|higienista dental|radi[oó]log|sonograf|tecn[oó]log[oa] (m[eé]dic|de imagen|en imagen)|imagenolog|fisioterap|terapeuta|terapia (f[ií]sica|ocupacional|del lenguaje|respiratoria)|rehabilitaci|nutricion|nutri[oó]log|psic[oó]log[oa] cl[ií]nic|param[eé]dic|camiller|cuidador|envejecient|geri[aá]tr|optometr|opt[oó]metr|pediatr|ginec|cardi[oó]log|dermat[oó]log|endocrin|anestesi|cirujan|intensivist|urgenci|emergenci[oó]log|laboratorio cl[ií]nico|visita m[eé]dica|visitador m[eé]dic|neumolog|gastroenter|otorrino|ur[oó]log|internista|bionalista|histotecn|citotecn$rx$) then 'salud' end
  ], null) from b, r;
$function$
