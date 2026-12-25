/** Las pistas de «Escríbela» y «Cuéntala». Cada una dice qué pinta (cuerpo), qué hace (vida) y qué palabras alimentan su onda. */
import { ASUSTAN, HISTORIAS, LINEAS, OBSERVAR, PARTES, PREGUNTAR, PRUEBA, RAFAEL, RECUERDOS, RESPUESTAS, SITIO, TRADUCELA, YAMILET } from "./datos.js";
import { consejoFrase, consejoLogro, pesos, segundos, unLogro, unaFrase } from "./arma.js";
import { btnCopiar, campo, ejemplo, escoge, marca, vibra } from "./comun.js";
import { ICO } from "./dibujos.js";
import { $, $$, E, EN_ENLACE, EN_VISTA, audio, avisa, calendario, bajar, copiar, enGoogle, esc, guardaYa, guardar, historiaLista, hora, juntar, ondaHTML, son, txt } from "./nucleo.js";
import { cabina, pruebaMicro, puedeGrabar, tocador } from "./voz.js";

const enSitio = (r) => (EN_VISTA || !EN_ENLACE ? SITIO + r : r);
const fuera = 'target="_blank" rel="noopener"';

/* ---------- Tu logro ---------- */
const logro = {
  intro: "Piensa en algo que hiciste bien, aunque nadie te felicitara. Contesta las tres preguntas y mira cómo se va armando.",
  onda: () => juntar("l1", "l2", "l3"),
  cuerpo: () => `<div class="doble">
    <div class="toma">
      ${campo("l1", "¿Qué hiciste bien?", { d: "Empieza por un verbo, como cobré, organicé, vendí o enseñé.", ph: "Entrené a dos compañeras nuevas" })}
      <div><button type="button" class="liga" id="idea">${ICO.baraja}<span>No se me ocurre nada</span></button><p class="idea" hidden></p></div>
      ${campo("l2", "¿Para quién o para qué?", { ph: "Para la temporada de diciembre" })}
      ${campo("l3", "¿Qué cambió después?", { ph: "A la semana ya cobraban solas" })}
    </div>
    <div class="papel amarillo">
      <h2>Tu logro en una línea</h2>
      <textarea class="grande" data-k="logro" rows="3" maxlength="400" aria-label="Tu logro en una línea" placeholder="Aquí se va armando solo. También puedes escribirlo tú.">${esc(E.txt.logro ?? "")}</textarea>
      <p class="consejo" role="status"></p>
      <div class="fila">${btnCopiar("[data-k=logro]", "Copiar", "btn chico oscuro")}<button type="button" class="liga" id="rejunta" hidden>${ICO.otra}<span>Volver a armarlo</span></button></div>
    </div></div>
    <div class="caso"><p class="antes">${YAMILET.antes}</p><p class="despues">${YAMILET.logro}</p><p class="quien">Es la misma Yamilet, y es el mismo trabajo.</p></div>`,
  vida(root) {
    const t = $("[data-k=logro]", root), c = $(".consejo", root), re = $("#rejunta", root), idea = $(".idea", root), arma = () => unLogro(txt("l1"), txt("l2"), txt("l3"));
    const pinta = () => { c.textContent = consejoLogro(txt("logro"), !!txt("l3")); re.hidden = !E.lista.logroMano || !arma(); };
    let n = Math.floor(Math.random() * RECUERDOS.length);
    $("#idea", root).addEventListener("click", () => { idea.hidden = false; idea.textContent = RECUERDOS[n++ % RECUERDOS.length]; idea.classList.remove("sale"); void idea.offsetWidth; idea.classList.add("sale"); $("#idea span", root).textContent = "Dame otra pista"; son.clic(); });
    re.addEventListener("click", () => { delete E.lista.logroMano; E.txt.logro = t.value = arma(); guardar(); pinta(); });
    pinta();
    return (k) => { if (k === "logro") E.lista.logroMano = !!txt("logro"); else if (!E.lista.logroMano) E.txt.logro = t.value = arma(); pinta(); };
  },
};

/* ---------- Tu frase ---------- */
const frase = {
  intro: "Lo que eres, tu experiencia y lo que haces bien. Se escribe una vez y se pone en tres sitios.",
  onda: () => juntar("f1", "f2", "f3"),
  cuerpo: () => `<div class="trio">${campo("f1", "Lo que eres", { uno: 1, ph: "Cajera" })}${campo("f2", "Tu experiencia", { uno: 1, ph: "Con dos años" })}${campo("f3", "Lo que haces bien", { uno: 1, ph: "Resolviendo reclamos de clientes" })}</div>
    <p class="consejo centro" role="status"></p>
    <div class="sitios">
      <figure><div class="maqueta m-cv"><b class="nom"></b><p class="fr"></p><i></i><i></i><i></i><i></i></div><figcaption><b>En tu CV</b><span>Debajo del nombre.</span><div class="fila">${btnCopiar("#fr")}${marca("puse", "cv", "Ya la puse")}</div></figcaption></figure>
      <figure><div class="maqueta m-in"><i class="tapa-in"></i><i class="cara"></i><b class="nom"></b><p class="fr"></p></div><figcaption><b>En LinkedIn</b><span>Es el titular. Caben 220 letras y llevas <em class="n"></em>.</span><div class="fila">${btnCopiar("#fr")}${marca("puse", "in", "Ya la puse")}</div></figcaption></figure>
      <figure><div class="maqueta m-wa"><i class="cara"></i><b class="nom"></b><small>Info.</small><p class="fr"></p></div><figcaption><b>En tu WhatsApp</b><span>En «Info.» caben 139 letras. Revisa cuánto dura, porque ahora se borra en un día si no lo cambias.</span><div class="fila">${btnCopiar("#fr")}${marca("puse", "wa", "Ya la puse")}</div></figcaption></figure>
    </div><p id="fr" class="solo-oido"></p>
    ${ejemplo("Mira la de Rafael y la de Yamilet", `<p><s>${RAFAEL.antes}</s></p><p><b>${RAFAEL.frase}</b></p><p><s>Estudiante</s></p><p><b>${YAMILET.frase}</b></p><p>Si es tu primer empleo, puede ser «Estudiante de contabilidad con práctica en Excel y atención al público».</p>`)}`,
  vida(root) {
    const pinta = () => { const f = unaFrase(txt("f1"), txt("f2"), txt("f3")); $$(".nom", root).forEach((x) => { x.textContent = E.nombre || "Tu nombre"; }); $$(".fr", root).forEach((x) => { x.textContent = f || "Cajera con dos años resolviendo reclamos de clientes"; x.classList.toggle("vacia", !f); }); $("#fr", root).textContent = f; $(".n", root).textContent = f.length; $(".consejo", root).textContent = f.length > 139 ? `Tiene ${f.length} letras y en WhatsApp caben 139. Recórtala un poco.` : consejoFrase(f); $$("[data-de]", root).forEach((b) => { b.disabled = !f; }); };
    pinta(); return pinta;
  },
};

/* ---------- Zoom listo ---------- */
const zoom = {
  intro: "Son cinco minutos hoy para no pasar un susto el sábado a las nueve y media.",
  onda: () => Object.values(E.lista.zoom ?? {}).filter(Boolean).map(() => "listo el aparato preparado para el sábado con tiempo de sobra").join(" "),
  cuerpo: () => `<div class="doble">
    <div class="toma marcas">
      ${marca("zoom", 0, "Instala Zoom", "Es gratis y está en la tienda de tu celular. En computadora se baja de zoom.us.", `<a class="liga" href="https://zoom.us/download" ${fuera}>Ir a Zoom</a>`)}
      ${marca("zoom", 1, "Ponte tu nombre", "El que quieres que te digamos. Así aparece en la pantalla de todos.")}
      ${marca("zoom", 2, "Separa un sitio y unos audífonos", "Los que vinieron con el teléfono sirven.")}
      ${marca("zoom", 3, "Revisa tus datos", "Cada sábado gasta unos 2 GB. Con WiFi no tienes que pensarlo.")}
    </div>
    <div class="papel marino"><h2>Prueba tu micrófono</h2><div class="medidor">${ondaHTML(Array.from({ length: 24 }, () => ({ h: 0 })))}</div><p class="consejo" role="status">Aquí ves si se te oye. No se graba nada.</p><button type="button" class="btn" id="probar">${ICO.micro}<span>Probar</span></button></div></div>
    <div class="cita"><div><h2>Sala de prueba, viernes 29 de enero</h2><p>De ${hora(PRUEBA.ini)} a ${hora(PRUEBA.fin)} entras un minuto, nos saludas y sales. El enlace te llega por WhatsApp.</p></div><div class="fila"><button type="button" class="btn chico claro" id="ics">${ICO.calendario}<span>Ponerlo en mi calendario</span></button></div></div>`,
  vida(root) {
    const b = $("#probar", root); b.addEventListener("click", async () => { b.disabled = true; await pruebaMicro($(".medidor .onda", root), (t, ok) => { const c = $(".consejo", root); c.textContent = t; c.dataset.ok = ok ? "1" : ""; }); b.disabled = false; $("span", b).textContent = "Probar otra vez"; });
    $("#ics", root).addEventListener("click", () => aCalendario([{ ...PRUEBA, d: "Entra un minuto para probar tu micrófono. El enlace te llega por WhatsApp.", avisos: ["-PT2H", "-PT10M"] }], "sala-de-prueba.ics"));
  },
};
/** Un archivo con alarma sirve para cualquier calendario. En la vista previa se abre el de Google. */
export async function aCalendario(evs, nombre) { if (EN_VISTA) { window.open(enGoogle(evs[0]), "_blank", "noopener"); return; } if (await bajar(new Blob([calendario(evs)], { type: "text/calendar" }), nombre)) avisa("Ábrelo y tu calendario te va a avisar."); }

/* ---------- Tus 60 segundos ---------- */
const TOPES = PARTES.reduce((a, p) => [...a, (a[a.length - 1] ?? 0) + p.s], []);
const partesMias = () => PARTES.map((p, i) => ({ t: p.t, s: p.s, x: txt(`p${i}`) }));
const sesenta = {
  intro: "Qué haces, qué lograste y por qué estás aquí. La última parte la cambias según la vacante.",
  onda: () => juntar("p0", "p1", "p2"),
  cuerpo: () => `<div class="linea60" aria-hidden="true"><div class="clips">${PARTES.map((p, i) => `<i class="clip c${i}"><b></b></i>`).join("")}</div><div class="regla">${[0, 15, 30, 45, 60].map((s) => `<span style="left:${(s / 75) * 100}%">${s}</span>`).join("")}</div></div>
    <p class="consejo centro" role="status"></p>
    <div class="trio partes">${PARTES.map((p, i) => `<div class="parte c${i}">${campo(`p${i}`, p.t, { d: `${p.p} Unos ${p.s} segundos.`, f: 6, ph: YAMILET.sesenta[i] })}${i === 1 ? `<button type="button" class="liga" id="trae">${ICO.baja}<span>Traer mi logro</span></button>` : ""}</div>`).join("")}</div>
    <div class="papel marino ancho-todo"><div><h2>Ahora dila sin leer</h2><p>La cabina te enseña el texto completo, solo unas claves o nada. Empieza con el que te dé confianza y ve quitando.</p></div><div class="fila"><button type="button" class="btn aire" id="grabar">${ICO.micro}<span>Entrar a la cabina</span></button></div><div class="tomas" id="toma"></div></div>
    <div class="doble">
      ${campo("eco", "¿Qué fue lo que más se le quedó a quien te oyó?", { d: "Pregúntaselo cuando la digas. Si no fue lo importante, eso va primero." })}
      <div class="corta"><h3>Esto se corta</h3><p>Dónde naciste, cuántos hijos tienes y el CV contado año por año.</p></div>
    </div>
    ${ejemplo("Lee cómo lo cuenta Yamilet", YAMILET.sesenta.map((x) => `<p>${x}</p>`).join(""))}${ejemplo("Lee cómo lo cuenta Rafael, con nueve meses sin empleo", RAFAEL.sesenta.map((x) => `<p>${x}</p>`).join(""))}`,
  vida(root) {
    const c = $(".consejo", root), clip = $$(".clip", root), trae = $("#trae", root);
    const pinta = () => {
      const s = [0, 1, 2].map((i) => segundos(txt(`p${i}`))), t = s[0] + s[1] + s[2]; clip.forEach((x, i) => { x.style.width = `${(s[i] / 75) * 100}%`; $("b", x).textContent = s[i] > 5 ? `${s[i]} s` : ""; x.classList.toggle("largo", s[i] > PARTES[i].s * 1.5); }); $(".linea60", root).classList.toggle("pasada", t > 66);
      const l = s.findIndex((x, i) => x > PARTES[i].s * 1.5); c.textContent = !t ? "Escribe como hablas, en frases cortas. La cinta te va diciendo cuánto dura." : t > 66 ? `Dicho con calma dura unos ${t} segundos. Recorta ${l >= 0 ? `en «${PARTES[l].t}»` : "lo que no tenga que ver con el puesto"}.` : t < 35 ? `Llevas unos ${t} segundos. Con eso ya contestas, y todavía te cabe un ejemplo.` : `Dura unos ${t} segundos dicho con calma. Va muy bien.`;
      trae.hidden = !txt("logro") || txt("p1").length > 3;
    };
    trae.addEventListener("click", () => { const a = $("[data-k=p1]", root); E.txt.p1 = a.value = txt("logro"); guardar(); pinta(); a.focus(); root.dispatchEvent(new Event("onda")); });
    $("#grabar", root).addEventListener("click", async () => { if (!puedeGrabar()) { avisa("Este navegador no deja grabar. Prueba con Chrome o Safari."); return; } const r = await cabina({ titulo: "Tus 60 segundos", partes: partesMias() }); if (!r) return; await audio.guarda("sesenta", r.blob); E.voz.sesenta = { ...r.medida }; guardar(); toma(); });
    const toma = () => { const m = E.voz.sesenta, el = $("#toma", root); if (!m) { el.innerHTML = ""; return; } el.innerHTML = `<div class="tocador"></div><p>${m.largo > 75 ? `Te tomó ${Math.round(m.largo)} segundos. Recorta algo y vuelve a probar.` : m.largo < 30 ? `Te tomó ${Math.round(m.largo)} segundos. Hay espacio para un ejemplo.` : `Te tomó ${Math.round(m.largo)} segundos.`} Solo tú puedes oírla, y está guardada en este equipo.</p>`; tocador($(".tocador", el), { clave: "sesenta", onda: m.onda, dur: m.dur }); };
    pinta(); toma(); return pinta;
  },
};

/* ---------- Tres historias ---------- */
const historias = {
  intro: "No hace falta memorizar cincuenta respuestas. Con tres historias bien pensadas contestas casi todo.",
  onda: () => HISTORIAS.map((h) => juntar(`h.${h.id}.0`, `h.${h.id}.1`, `h.${h.id}.2`)).join(" "),
  cuerpo: () => `<div class="casetes" role="tablist" aria-label="Tus tres historias">${HISTORIAS.map((h, i) => `<button type="button" role="tab" class="casete" data-h="${h.id}" style="--c:var(--${h.c === "lila" ? "cuerpo" : h.c})"><span class="eti"><b>${h.t}</b></span><span class="ventana"><i></i><i></i></span><small></small></button>`).join("")}</div>
    <div class="cuento"></div>
    <div class="cita" id="anexa"><div><h2>Practícalas en voz alta</h2><p>Nexa te hace las preguntas y te escucha. Es gratis y está en Enlace Laboral.</p></div><button type="button" class="btn chico" data-ir="nexa">Practicar con Nexa</button></div>`,
  vida(root) {
    const tab = $$(".casete", root), hoja = $(".cuento", root); let ver = HISTORIAS.find((h) => !historiaLista(h.id))?.id ?? HISTORIAS[0].id;
    const cintas = () => tab.forEach((b) => { const n = [0, 1, 2].filter((i) => txt(`h.${b.dataset.h}.${i}`).length > 5).length; b.style.setProperty("--n", n); $("small", b).textContent = n === 3 ? "Lista" : n ? `${n} de 3` : "En blanco"; b.setAttribute("aria-selected", String(b.dataset.h === ver)); });
    const abre = () => { const h = HISTORIAS.find((x) => x.id === ver); hoja.innerHTML = `<p class="sirve"><b>${h.pista}</b> Te sirve cuando preguntan por ${h.sirve}.</p><div class="trio">${LINEAS.map(([t, d], i) => campo(`h.${h.id}.${i}`, t, { d, f: 4 })).join("")}</div>${h.ej ? ejemplo("La de Yamilet", h.ej.map((x) => `<p>${x}</p>`).join("")) : ""}`; cintas(); };
    tab.forEach((b) => b.addEventListener("click", () => { ver = b.dataset.h; son.tecla(); abre(); }));
    abre(); return cintas;
  },
};

/* ---------- Las que asustan ---------- */
const asustan = {
  intro: "Di la verdad en una frase y vuelve a lo que sabes hacer. No inventes nada, porque una referencia o una segunda pregunta lo descubre.",
  onda: () => juntar(...ASUSTAN.map((a) => `a.${a.id}`), "d.min", "d.max"),
  cuerpo: () => `<div class="sustos">${ASUSTAN.map((a) => `<article class="susto"><h2>${a.q}</h2><div class="dos"><p class="mal"><span>No ayuda</span>«${a.mal}»</p><p class="bien"><span>Funciona mejor</span>«${a.bien}»</p></div>${campo(`a.${a.id}`, "La tuya", { ph: "Una frase y vuelves a lo que sabes hacer" })}</article>`).join("")}</div>
    <div class="papel amarillo ancho-todo dinero"><div><h2>¿Cuánto aspiras a ganar?</h2><p>Decide tu mínimo antes de ir, pensando en lo que te llega después de los descuentos.</p>
      <div class="duo">${campo("d.min", "Desde", { uno: 1, ph: "30,000", max: 9 })}${campo("d.max", "Hasta", { uno: 1, ph: "36,000", max: 9 })}</div>
      <p class="nota"><a href="${enSitio("/herramientas/salario-neto")}" ${fuera}>Calcula tu salario neto</a> o mira <a href="${enSitio("/salarios")}" ${fuera}>lo que se está pagando</a> en Enlace Laboral.</p></div>
      <div><p class="globo" id="rango"></p><div class="fila">${btnCopiar("#rango", "Copiar", "btn chico oscuro")}</div><p class="nota">Si insisten en cuánto ganabas, puedes decir «Prefiero hablar de lo que vale este puesto. ¿Qué rango manejan?».</p></div></div>
    <div class="doble">
      <div class="toma marcas"><h2>Lo que vas a preguntar tú</h2>${PREGUNTAR.map((p, i) => marca("preg", i, p)).join("")}${campo("preg", "Otra que quieras hacer", { uno: 1 })}</div>
      <div class="corta"><h3>Lo que no tiene que ver con el trabajo</h3><p>Embarazo, religión, pareja o partido político. Puedes responder con calma «No afecta mi trabajo. ¿Le cuento cómo manejo el horario?».</p><h3>Una alerta</h3><p>Si te piden dinero para contratarte, no es un empleo.</p></div>
    </div>`,
  vida(root) {
    const num = (k) => Number((E.txt[k] ?? "").replace(/\D/g, "")) || 0;
    const pinta = () => { const a = num("d.min"), b = num("d.max"), g = $("#rango", root); g.textContent = `Por lo que sé del puesto y mi experiencia, estoy entre ${a ? pesos(Math.min(a, b || a)).slice(3) : "[mínimo]"} y ${b ? pesos(Math.max(a, b)).slice(3) : "[máximo]"} pesos al mes. ¿Ese rango va con lo que tienen pensado?`; };
    pinta(); return (k, el) => { if (k === "d.min" || k === "d.max") { const n = el.value.replace(/\D/g, "").slice(0, 7); el.value = E.txt[k] = n ? pesos(+n).slice(3) : ""; guardar(); } pinta(); };
  },
};

/* ---------- Tradúcela ---------- */
const traducela = {
  intro: "Detrás de casi todas las preguntas de una entrevista hay tres. Descubre cuál te están haciendo.",
  onda: () => (E.lista.tradu?.oidas ? Array(E.lista.tradu.oidas * 5).fill("pregunta").join(" ") : ""),
  cuerpo: () => `<div class="juego"><p class="vas" aria-live="polite"></p><p class="pregunta" aria-live="polite"></p><div class="opciones">${RESPUESTAS.map((r, i) => `<button type="button" class="btn suave" data-r="${i}">${r}</button>`).join("")}</div><p class="tras" role="status"></p><button type="button" class="btn" id="otra" hidden>Siguiente</button></div>`,
  vida(root) {
    let i = 0, bien = 0; const q = $(".pregunta", root), t = $(".tras", root), ops = $$("[data-r]", root), otra = $("#otra", root), vas = $(".vas", root);
    const pon = () => { const x = TRADUCELA[i]; vas.textContent = `${i + 1} de ${TRADUCELA.length}`; q.textContent = `«${x.q}»`; q.classList.remove("sintoniza"); void q.offsetWidth; q.classList.add("sintoniza"); t.textContent = ""; ops.forEach((b) => { b.disabled = false; b.className = "btn suave"; }); otra.hidden = true; };
    ops.forEach((b) => b.addEventListener("click", () => { const x = TRADUCELA[i], r = +b.dataset.r, ok = x.r === 3 || x.r === r; if (ok) bien++; ops.forEach((o) => { o.disabled = true; if (x.r === 3 || +o.dataset.r === x.r) o.classList.add("es"); }); ok ? son.listo() : son.tecla(); vibra(ok ? 12 : 30); t.textContent = `${x.r === 3 ? "" : ok ? "Eso mismo. " : `Aquí va «${RESPUESTAS[x.r]}». `}${x.d}`; E.lista.tradu = { oidas: Math.max(E.lista.tradu?.oidas ?? 0, i + 1) }; guardar(); root.dispatchEvent(new Event("onda")); otra.hidden = false; otra.textContent = i + 1 < TRADUCELA.length ? "Siguiente" : "Ver cómo me fue"; otra.focus({ preventScroll: true }); }));
    otra.addEventListener("click", () => { i++; if (i < TRADUCELA.length) { pon(); return; } E.hecho.traducela = 1; guardar(); $(".juego", root).innerHTML = `<p class="pregunta">${bien} de ${TRADUCELA.length}</p><p class="tras">${bien >= 7 ? "Tienes el oído afinado. Haz lo mismo el día de la entrevista antes de contestar." : "Cuando te pregunten algo, hazte la traducción en silencio antes de contestar. Con la práctica sale sola."}</p><div class="fila centro"><button type="button" class="btn" id="denuevo">Jugar otra vez</button><button type="button" class="btn suave" data-ir="historias">Ir a mis historias</button></div>`; $("#denuevo", root).addEventListener("click", () => dispatchEvent(new CustomEvent("aula:recarga"))); });
    pon();
  },
};

/* ---------- Cuando te toque observar ---------- */
const observar = {
  intro: "En la sala de tres uno pregunta, uno contesta y tú miras. Marca lo que notes y di primero lo que funcionó.",
  onda: () => [0, 1, 2].map((r) => juntar(`o.${r}.si`, `o.${r}.una`) + " " + OBSERVAR.map((_, i) => (E.lista[`o${r}`]?.[i] ? "lo noté claro" : "")).join(" ")).join(" "),
  cuerpo: () => `<div class="rondas" role="group" aria-label="Rondas">${[0, 1, 2].map((r) => `<button type="button" class="btn chico suave" data-v="${r}" aria-pressed="${r === 0}">Ronda ${r + 1}</button>`).join("")}</div><div class="obs"></div>`,
  vida(root) {
    let r = 0; const o = $(".obs", root);
    const pinta = () => { const L = (E.lista[`o${r}`] ??= {}); o.innerHTML = `<div class="doble"><div class="toma">${campo(`o.${r}.quien`, "¿A quién estás mirando?", { uno: 1, ph: "Su nombre" })}<ul class="notas">${OBSERVAR.map((t, i) => `<li><span>${t}</span><span class="par">${["Sí", "Casi"].map((v) => `<button type="button" data-n="${i}" data-w="${v}" aria-pressed="${L[i] === v}">${v}</button>`).join("")}</span></li>`).join("")}</ul></div><div class="toma">${campo(`o.${r}.si`, "Lo que funcionó", { f: 3, d: "Esto se dice primero." })}${campo(`o.${r}.una`, "Una sola cosa por mejorar", { f: 3, d: "Una, aunque hayas visto cuatro." })}<button type="button" class="btn chico oscuro" id="pasa">${ICO.copiar}<span>Copiar para el chat</span></button><p class="nota">Lo que se cuenta en la sala se queda en la sala.</p></div></div>`;
      $$("[data-n]", o).forEach((b) => b.addEventListener("click", () => { const i = b.dataset.n; L[i] = L[i] === b.dataset.w ? "" : b.dataset.w; guardar(); $$(`[data-n="${i}"]`, o).forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.w === L[i]))); son.clic(); root.dispatchEvent(new Event("onda")); }));
      $("#pasa", o).addEventListener("click", () => { const q = txt(`o.${r}.quien`), si = OBSERVAR.filter((_, i) => L[i] === "Sí"); const punto = (x) => (/[.!?]$/.test(x) ? x : `${x}.`), nota = (x) => x[0].toLowerCase() + x.slice(1).replace(" él o ella", ""); copiar([q && `${q}.`, txt(`o.${r}.si`) && `Lo que funcionó: ${punto(txt(`o.${r}.si`))}`, si.length && `Se notó que ${si.map(nota).join(", que ")}.`, txt(`o.${r}.una`) && `Para la próxima: ${punto(txt(`o.${r}.una`))}`].filter(Boolean).join(" ")); }); };
    escoge($(".rondas", root), (v) => { r = +v; pinta(); }); pinta();
  },
};

/* ---------- Practica con Nexa ---------- */
const nexa = {
  intro: "Es la entrevistadora de Enlace Laboral. Te pregunta en voz alta, te escucha y al final te dice cómo te fue.",
  onda: () => HISTORIAS.map((h) => juntar(`h.${h.id}.0`, `h.${h.id}.1`, `h.${h.id}.2`)).join(" "),
  cuerpo: () => { const n = HISTORIAS.filter((h) => historiaLista(h.id)).length, s = !!juntar("p0", "p1", "p2"); return `<div class="papel marino ancho-todo nexa"><img src="${enSitio("/nexa.svg")}" alt="Nexa, la entrevistadora de Enlace Laboral" width="180" height="180"><div><h2>Que te encuentre con la tarea hecha</h2><p>${n || s ? `Puedes entrar con ${[s && "tus 60 segundos", n && (n === 1 ? "una historia lista" : `${n} historias listas`)].filter(Boolean).join(" y ")}. Se pasan dentro de este mismo equipo y nadie más las ve.` : "Todavía no has escrito tus 60 segundos ni tus historias. Puedes practicar igual, pero con eso escrito te va a rendir más."}</p><div class="fila">${n || s ? `<button type="button" class="btn" id="lleva">Entrar con lo que escribí</button>` : `<button type="button" class="btn" data-ir="sesenta">Escribir mis 60 segundos</button>`}<a class="btn claro" href="${enSitio("/entrevista")}" ${fuera} id="solo">Entrar sin pasar nada</a></div></div></div>
    <div class="doble">${campo("nx.cuando", "¿Qué día y a qué hora vas a practicar?", { uno: 1, ph: "El miércoles a las 8 de la noche" })}${campo("nx.quien", "¿Con quién más puedes practicar?", { uno: 1, ph: "Con mi hermana, por videollamada" })}</div>`; },
  vida(root) {
    const ya = () => { E.hecho.nexa = 1; guardaYa(); }; $("#solo", root).addEventListener("click", ya);
    $("#lleva", root)?.addEventListener("click", () => { if (!EN_ENLACE || EN_VISTA) { avisa("En la vista previa se abre sin pasar nada. En enlacelaboralrd.com sí lo pasa."); ya(); window.open(`${SITIO}/entrevista`, "_blank", "noopener"); return; }
      try { const K = "enlace-entrevista-prep", p = JSON.parse(localStorage.getItem(K) ?? "null") ?? {}, h = { ...(p.historias ?? {}) }; HISTORIAS.forEach((x) => { if (historiaLista(x.id)) h[x.nexa] = [txt(`h.${x.id}.0`), "", txt(`h.${x.id}.1`), txt(`h.${x.id}.2`)]; }); const d = { ...(p.dichas ?? {}) }, t = juntar("p0", "p1", "p2"); if (t) d.g1 = { p: "Háblame de ti.", t, ok: true }; localStorage.setItem(K, JSON.stringify({ preguntas: [], ...p, historias: h, dichas: d })); } catch { /* sin almacenamiento, entra vacía */ }
      ya(); location.href = "/entrevista"; });
  },
};

export const UNO = { logro, frase, zoom, sesenta, historias, asustan, traducela, observar, nexa };
export { partesMias, enSitio };
