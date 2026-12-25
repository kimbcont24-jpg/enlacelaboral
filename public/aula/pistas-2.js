/** Las pistas de «Dila» y «Envíala». */
import { BLANCO, CALIENTA, CALIENTA_AUDIO, CONTROLES, CORREO, DIAS, ENCUESTA, PERFIL, RARAS, TROPIEZOS, VIVO } from "./datos.js";
import { unLogro, unMensaje, unaFrase } from "./arma.js";
import { btnCopiar, btnTexto, campo, ejemplo, escoge, marca, vibra } from "./comun.js";
import { BOCA, ICO } from "./dibujos.js";
import { $, $$, E, ahora, audio, avisa, bajar, codigoBueno, compartir, copiar, esc, fecha, guardar, hora, juntar, palabraBuena, plano, quieto, rd, son, sonido, txt, whatsapp } from "./nucleo.js";
import { constancia as dibujaConstancia, postal as dibujaPostal, aImagen } from "./papel.js";
import { aCalendario, enSitio, partesMias } from "./pistas-1.js";
import { cabina, callar, consolaHTML, dice, flojo, lectura, mueveConsola, puedeGrabar, queCambio, subir, tocador } from "./voz.js";

const lista = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} y ${l[l.length - 1]}` : l[0] ?? "");
const repinta = (root) => root.dispatchEvent(new Event("onda"));

/* ---------- Calienta la voz ---------- */
const calienta = {
  intro: "Toma tres minutos y se hace antes de una entrevista o de una llamada. Si algo te duele, para.",
  onda: () => (E.hecho.calienta ? Array(48).fill("calentando").join(" ") : ""),
  cuerpo: () => `${CALIENTA_AUDIO ? `<div class="cita"><div><h2>El audio de los tres locutores</h2><p>Es tuyo. Bájalo y guárdalo en tu celular.</p></div><audio controls preload="none" src="${CALIENTA_AUDIO}"></audio></div>` : ""}
    <div class="calor"><div class="boca" data-f="nada" aria-hidden="true">${BOCA}<i class="sordo"></i></div>
    <div class="guia"><p class="paso"></p><h2>Son cuatro ejercicios</h2><p class="que">Ponte de pie si puedes y ten agua cerca. El aula te va llevando y te avisa cuándo cambiar.</p><p class="seg" role="timer"></p><div class="fila"><button type="button" class="btn oscuro" id="ya">${ICO.toca}<span>Empezar</span></button><label class="liga"><input type="checkbox" id="tono" checked><span>Con un tono para seguirlo</span></label></div></div></div>
    <ol class="orden">${CALIENTA.map((x, i) => `<li data-i="${i}"><b>${x.t}</b><span>${x.d}</span><small>${x.s} segundos</small></li>`).join("")}</ol>`,
  vida(root) {
    let i = -1, q = 0, corre = false, id = 0, osc = null, g = null; const b = $("#ya", root), boca = $(".boca", root), h = $(".guia h2", root), p = $(".que", root), s = $(".seg", root), paso = $(".paso", root), sordo = $(".sordo", root);
    const calla = () => { if (g) { const c = sonido(); g.gain.setTargetAtTime(0, c.currentTime, 0.08); osc.stop(c.currentTime + 0.5); g = osc = null; } };
    const canta = () => { calla(); if (!$("#tono", root).checked || i < 1 || i > 2 || !corre) return; const c = sonido(); if (!c) return; osc = c.createOscillator(); g = c.createGain(); osc.type = i === 1 ? "triangle" : "sine"; g.gain.value = 0; g.gain.setTargetAtTime(0.055, c.currentTime, 0.2); const t = c.currentTime, d = i === 1 ? 4 : 5; for (let k = 0; k < 14; k++) { osc.frequency.setValueAtTime(150, t + k * d); osc.frequency.linearRampToValueAtTime(i === 1 ? 260 : 210, t + (k + 0.5) * d); osc.frequency.linearRampToValueAtTime(150, t + (k + 1) * d); } osc.connect(g).connect(c.destination); osc.start(); };
    const pon = (n) => { i = n; const x = CALIENTA[n]; q = x.s; h.textContent = x.t; p.textContent = x.d; paso.textContent = `${n + 1} de ${CALIENTA.length}`; boca.dataset.f = x.f; $$(".orden li", root).forEach((l, k) => { l.dataset.va = k === n ? "1" : ""; l.dataset.ya = k < n ? "1" : ""; }); son.listo(); vibra(20); canta(); };
    const tic = () => { if (!corre) return; q--; s.textContent = q > 0 ? q : ""; if (CALIENTA[i].f === "dias") sordo.textContent = DIAS[Math.floor((CALIENTA[i].s - q) / 1.4) % 7]; else sordo.textContent = ""; if (q <= 0) { if (i + 1 < CALIENTA.length) pon(i + 1); else { fin(); return; } } id = setTimeout(tic, 1000); };
    const fin = () => { corre = false; calla(); E.hecho.calienta = 1; guardar(); boca.dataset.f = "nada"; sordo.textContent = ""; paso.textContent = ""; h.textContent = "Ya estás en calor"; p.textContent = "Toma un poco de agua y di tu primera frase en voz alta."; s.textContent = ""; $("span", b).textContent = "Repetir"; i = -1; repinta(root); son.aire(); $$(".orden li", root).forEach((l) => { l.dataset.va = ""; l.dataset.ya = "1"; }); };
    b.addEventListener("click", () => { if (corre) { corre = false; clearTimeout(id); calla(); boca.dataset.pausa = "1"; b.innerHTML = `${ICO.toca}<span>Seguir</span>`; return; } corre = true; delete boca.dataset.pausa; b.innerHTML = `${ICO.pausa}<span>Pausar</span>`; if (i < 0) pon(0); else canta(); s.textContent = q; id = setTimeout(tic, 1000); });
    $("#tono", root).addEventListener("change", canta);
    root.addEventListener("fuera", () => { corre = false; clearTimeout(id); calla(); });
  },
};

/* ---------- Tu voz, antes y después ---------- */
const TOMAS = [["antes", "Primera toma", "Grábala antes de aprender nada. No la repitas ni la borres."], ["despues", "Segunda toma", "La misma respuesta, después de mover un control."]];
const voz = {
  intro: "Nadie te va a cambiar la voz ni a quitarte el acento. Hablar dominicano no es hablar mal. Aquí mueves cinco controles, como en una consola.",
  onda: () => null,
  cuerpo: () => `<div class="tomas-dos">${TOMAS.map(([k, t]) => `<section class="tomada" data-t="${k}"><h2>${t}</h2><div class="den"></div></section>`).join("")}</div>
    <div class="mesa-consola">${consolaHTML(E.voz.practico ?? "volumen")}<div class="lee" aria-live="polite"></div></div>
    <p class="nota centro">Es una medida aproximada que hace tu propio equipo. Oye fuerza, silencios, rapidez y tono; no entiende palabras ni pone notas. Si tu oído dice otra cosa, tu oído manda.</p>
    <div class="cambio" hidden><h2>Lo que se movió</h2><p class="mov"></p></div>
    <div class="doble">${campo("v.dif", "Una diferencia que oíste", { ph: "Al final ya no se me iba la voz" })}<div class="campo"><span>El control que vas a practicar esta semana</span><div class="chips" id="practico">${CONTROLES.map((c) => `<button type="button" data-v="${c.id}" aria-pressed="${E.voz.practico === c.id}">${c.t}</button>`).join("")}</div></div></div>`,
  vida(root) {
    const V = E.voz; let sel = V.practico ?? flojo(lectura(V.despues ?? V.antes)) ?? "volumen";
    const cons = $(".consola", root), lee = $(".lee", root);
    const panel = () => {
      const c = CONTROLES.find((x) => x.id === sel), a = lectura(V.antes), d = lectura(V.despues), m = V.despues ?? V.antes, r = d ?? a, no = (V.notas ??= {}); $$(".canal", cons).forEach((k) => k.setAttribute("aria-pressed", String(k.dataset.c === sel)));
      const cual = V.despues ? "despues" : "antes", peor = flojo(r);
      lee.innerHTML = `<h2>${c.t}</h2><p class="oigo">${m ? dice(sel, m, r?.[sel], m.mul) : c.falla}</p>${m ? "" : `<p class="nota">Eso se oye cuando falla. Graba tu primera toma y las perillas se mueven solas.</p>`}
        <div class="ejer"><b>Cómo moverlo</b><p>${c.ej}</p></div>
        ${m ? `<div class="tunota"><span>¿Cómo te oíste tú${V.despues ? " en la segunda" : ""}? Del 1 al 5</span><div>${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-nota="${n}" aria-pressed="${no[cual]?.[sel] === n}">${n}</button>`).join("")}</div></div>` : ""}
        ${m && peor && peor !== sel ? `<button type="button" class="liga" id="peor">${ICO.sigue}<span>Yo empezaría por ${{ volumen: "el volumen", ritmo: "el ritmo", pausa: "la pausa", melodia: "la melodía", muletillas: "las muletillas" }[peor]}</span></button>` : ""}`;
      $$("[data-nota]", lee).forEach((b) => b.addEventListener("click", () => { (no[cual] ??= {})[sel] = +b.dataset.nota; guardar(); $$("[data-nota]", lee).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); son.clic(); }));
      $("#peor", lee)?.addEventListener("click", () => { sel = peor; panel(); });
    };
    const graba = async (k) => { callar(); if (!puedeGrabar()) { avisa("Este navegador no deja grabar. Sube una nota de voz."); return; } if (k === "antes" && V.antes && !confirma(k)) return; const r = await cabina({ titulo: TOMAS.find((x) => x[0] === k)[1], partes: partesMias() }); if (r) await pon(k, r); };
    let seguro = ""; const confirma = (k) => { if (seguro === k) { seguro = ""; return true; } seguro = k; avisa("Vas a cambiar tu primera toma. Si es lo que quieres, toca otra vez."); setTimeout(() => { seguro = ""; }, 4000); return false; };
    const pon = async (k, r) => { await audio.guarda(k, r.blob); V[k] = { ...r.medida, dia: fecha.hoy() }; guardar(); const f = flojo(lectura(V[k])); if (f && k === "antes") sel = f; pinta(true); repinta(root); };
    const tomada = (k, t, d) => {
      const el = $(`[data-t=${k}] .den`, root), m = V[k], libre = k === "antes" || V.antes;
      if (!m) { el.innerHTML = `<p>${libre ? d : "Se abre cuando tengas la primera."}</p>${libre ? `<div class="fila"><button type="button" class="btn aire" data-g>${ICO.micro}<span>Grabar</span></button><button type="button" class="liga" data-s>${ICO.sube}<span>Subir una nota de voz</span></button></div>${k === "antes" && !juntar("p0", "p1", "p2") ? `<p class="nota">Todavía no has escrito tus 60 segundos. Puedes hablar de memoria o <a href="#sesenta">escribirlos primero</a>.</p>` : ""}` : ""}`; }
      else {
        el.innerHTML = `<div class="tocador"></div><div class="muletas"><button type="button" class="btn chico" data-m>Me oí una</button><p>${m.mul === undefined ? "Ponte a oírla y toca este botón cada vez que digas «este», «o sea» o «y nada»." : `Llevas <b>${m.mul}</b>.`}</p><button type="button" class="liga" data-cero>${m.mul === undefined ? "No tengo ninguna" : "Contar de nuevo"}</button></div><div class="fila"><button type="button" class="liga" data-g>${ICO.otra}<span>Grabar otra vez</span></button><button type="button" class="liga" data-b>${ICO.baja}<span>Bajar</span></button></div>`;
        const tk = tocador($(".tocador", el), { clave: k, onda: m.onda, dur: m.dur }), cu = $(".muletas p", el);
        $("[data-m]", el).addEventListener("click", () => { m.mul = (m.mul ?? 0) + 1; guardar(); cu.innerHTML = `Llevas <b>${m.mul}</b>.`; $("[data-cero]", el).textContent = "Contar de nuevo"; son.tecla(); vibra(); if (!tk.suena() && m.mul === 1) avisa("Dale a oír y toca cada vez que te oigas una."); mide(); });
        $("[data-cero]", el).addEventListener("click", () => { if (m.mul === undefined) { m.mul = 0; cu.innerHTML = "Llevas <b>0</b>."; } else { delete m.mul; cu.textContent = "Ponte a oírla y toca el botón cada vez que te oigas una."; } $("[data-cero]", el).textContent = m.mul === undefined ? "No tengo ninguna" : "Contar de nuevo"; guardar(); mide(); });
        $("[data-b]", el).addEventListener("click", async () => { const b = await audio.lee(k); if (b) void bajar(b, `mi-voz-${k}.wav`); });
      }
      $("[data-g]", el)?.addEventListener("click", () => graba(k));
      $("[data-s]", el)?.addEventListener("click", async () => { const r = await subir(); if (r) await pon(k, r); });
    };
    const mide = () => { mueveConsola(cons, lectura(V.antes), lectura(V.despues)); panel(); const c = $(".cambio", root); c.hidden = !(V.antes && V.despues); if (!c.hidden) $(".mov", c).textContent = queCambio(V.antes, V.despues); };
    const pinta = () => { TOMAS.forEach((x) => tomada(...x)); mide(); };
    $$(".canal", cons).forEach((b) => b.addEventListener("click", () => { sel = b.dataset.c; son.clic(); panel(); }));
    escoge($("#practico", root), (v) => { V.practico = v; guardar(); son.clic(); });
    root.addEventListener("fuera", callar); pinta();
  },
};

/* ---------- Si te quedas en blanco ---------- */
const blanco = {
  intro: "Los nervios no significan que no sirves para el puesto. Tu cuerpo le está poniendo energía a algo que te importa.",
  onda: () => Array((E.lista.blanco?.n ?? 0) * 8).fill("respira").join(" "),
  cuerpo: () => `<ol class="tres">${BLANCO.map((b, i) => `<li><i>${i + 1}</i><h2>${b.t}</h2><p>${b.d}</p>${b.copia ? btnTexto(b.copia, "Copiar la frase") : ""}</li>`).join("")}</ol>
    <div class="doble">
      <div class="papel amarillo silencio"><h2>Ensaya el silencio</h2><p class="rara">Te hago una pregunta rara, te quedas tres segundos en silencio y después contestas.</p><div class="aro" aria-hidden="true"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52"/><circle class="corre" cx="60" cy="60" r="52" pathLength="1"/></svg><b></b></div><p class="consejo" role="status"></p><button type="button" class="btn oscuro" id="rara">Hazme una pregunta</button></div>
      <div class="papel marino respira"><h2>Respira antes de entrar</h2><p>Inhalas en 4, sostienes en 4 y sueltas en 6. Son cuatro vueltas.</p><div class="pulmon" data-f=""><i></i><b aria-live="polite"></b></div><button type="button" class="btn" id="aire">Empezar</button><p class="nota">Si te mareas o tienes una condición respiratoria, respira normal.</p></div>
    </div>`,
  vida(root) {
    let ult = -1, t = 0; const rara = $(".rara", root), aro = $(".aro", root), num = $("b", aro), c = $(".silencio .consejo", root), b = $("#rara", root);
    b.addEventListener("click", () => { let n; do n = Math.floor(Math.random() * RARAS.length); while (n === ult); ult = n; rara.textContent = RARAS[n]; rara.classList.add("grande"); c.textContent = "Suelta el aire."; b.disabled = true; aro.classList.remove("va"); void aro.offsetWidth; aro.classList.add("va"); [3, 2, 1].forEach((x, i) => setTimeout(() => { num.textContent = x; }, i * 1000)); setTimeout(() => { num.textContent = ""; c.textContent = "Eso fueron tres segundos. Del otro lado casi no se nota. Contesta ahora, en voz alta."; b.disabled = false; b.textContent = "Otra pregunta"; (E.lista.blanco ??= {}).n = Math.min(6, (E.lista.blanco.n ?? 0) + 1); E.hecho.blanco = 1; guardar(); son.listo(); repinta(root); }, 3000); });
    const pul = $(".pulmon", root), dic = $("b", pul), a = $("#aire", root); const F = [["Inhala", 4], ["Sostén", 4], ["Suelta", 6]];
    const para = (txt2) => { clearTimeout(t); t = 0; pul.dataset.f = ""; dic.textContent = txt2 ?? ""; a.textContent = "Empezar"; };
    const vuelta = (v, k, s) => { if (k === 3) { if (v === 4) { para("Listo"); a.textContent = "Otra vez"; son.listo(); E.hecho.blanco = 1; (E.lista.blanco ??= {}).n = 6; guardar(); repinta(root); return; } vuelta(v + 1, 0, F[0][1]); return; } if (s === F[k][1]) { pul.dataset.f = k; pul.style.setProperty("--s", `${F[k][1]}s`); vibra(15); } dic.textContent = `${F[k][0]} ${s}`; t = setTimeout(() => (s > 1 ? vuelta(v, k, s - 1) : vuelta(v, k + 1, F[k + 1]?.[1])), 1000); };
    a.addEventListener("click", () => { if (t) { para(); return; } a.textContent = "Parar"; vuelta(1, 0, 4); });
    root.addEventListener("fuera", () => para());
  },
};

/* ---------- Cuando te digan que no ---------- */
const no = {
  intro: "Que te digan que no duele, y el silencio a veces duele más. El lío empieza cuando el «no» de una empresa se convierte en una opinión sobre todo lo que eres.",
  onda: () => juntar("n.0.0", "n.0.1", "n.0.2", "n.1.0", "n.1.1", "n.1.2", "n.si", "n.ent"),
  cuerpo: () => `<p class="privada">${ICO.candado}<span>Esta hoja es tuya. Nadie te la va a pedir, ni en el taller ni después.</span></p>
    <div class="columnas"><div class="col cab"><b>Lo que pasó</b><b>Lo que me dije</b><b>Lo que puedo hacer</b></div>
      <div class="col raf"><p>Fui a dos entrevistas y no me llamaron.</p><p>«A mi edad ya nadie me quiere».</p><p>Escribirle a la reclutadora para dar seguimiento y practicar la pregunta de los nueve meses.</p><small>La de Rafael</small></div>
      ${[0, 1].map((f) => `<div class="col mia">${["Lo que pasó", "Lo que me dije", "Lo que puedo hacer"].map((t, c) => `<label><span>${t}</span><textarea data-k="n.${f}.${c}" rows="3" maxlength="400">${esc(E.txt[`n.${f}.${c}`] ?? "")}</textarea></label>`).join("")}</div>`).join("")}
      <p class="amigo">Si esto le pasara a un amigo, ¿qué le dirías? Escribe eso en la tercera.</p></div>
    <div class="papel amarillo ancho-todo si"><div><h2>Tu plan para el tropiezo</h2><p>Se escribe hoy, antes de que pase.</p><div class="chips" id="sis">${TROPIEZOS.map((x, i) => `<button type="button" data-v="${i}">Si ${x.si}</button>`).join("")}</div></div><div class="duo">${campo("n.si", "Si…", { ph: "no me responden en siete días" })}${campo("n.ent", "entonces…", { ph: "escribo un mensaje de seguimiento" })}</div></div>
    <div class="doble">${campo("n.quien", "La persona a la que puedo llamar", { uno: 1, ph: "Su nombre y su número" })}
      <div class="corta"><h3>Cuándo buscar ayuda</h3><p>Si llevas dos semanas o más sin dormir bien, sin ganas de nada o sintiendo que no vales, habla con un profesional de salud mental. Buscar empleo cansa a cualquiera y pedir ayuda no te quita puntos.</p><p>La Línea de Salud Mental del Ministerio de Salud Pública es gratis. Marca <a href="tel:711">711</a> o <a href="tel:+18092001400">809-200-1400</a>. En una emergencia, <a href="tel:911">911</a>.</p></div></div>
    <button type="button" class="liga" id="limpia">${ICO.equis}<span>Borrar esta hoja</span></button>`,
  vida(root) {
    $$("#sis button", root).forEach((b) => b.addEventListener("click", () => { const x = TROPIEZOS[+b.dataset.v]; ["si", "ent"].forEach((k) => { E.txt[`n.${k}`] = $(`[data-k="n.${k}"]`, root).value = x[k]; }); guardar(); son.clic(); repinta(root); }));
    let s = 0; $("#limpia", root).addEventListener("click", (e) => { const t = $("span", e.currentTarget); if (!s) { s = 1; t.textContent = "¿Seguro? Toca otra vez y se borra"; setTimeout(() => { s = 0; t.textContent = "Borrar esta hoja"; }, 4000); return; } Object.keys(E.txt).filter((k) => k.startsWith("n.")).forEach((k) => delete E.txt[k]); guardar(); $$("[data-k]", root).forEach((x) => { x.value = ""; }); avisa("Se borró de este equipo"); repinta(root); });
  },
};

/* ---------- Que te encuentren bien ---------- */
const miFrase = () => unaFrase(txt("f1"), txt("f2"), txt("f3"));
const perfil = {
  intro: "Son seis arreglos. El perfil de muestra se va completando a medida que los marcas.",
  onda: () => PERFIL.map((x, i) => (E.lista.perfil?.[i] ? "este arreglo ya quedó hecho hoy mismo con calma" : "")).join(" "),
  cuerpo: () => `<div class="doble"><div class="toma marcas">${PERFIL.map((p, i) => marca("perfil", i, p.t, p.d, i === 0 && miFrase() ? btnTexto(miFrase(), "Copiar mi frase") : i === 2 && txt("logro") ? btnTexto(txt("logro"), "Copiar mi logro") : i === 4 ? btnTexto(`Hola. Estoy buscando empleo${txt("f1") ? ` como ${txt("f1").toLowerCase()}` : ""} y quiero pedirte una recomendación en LinkedIn. ¿Podrías contar en dos líneas cómo era trabajar conmigo? Con eso me ayudas mucho. Gracias.`, "Copiar cómo pedirla") : "")).join("")}</div>
    <div class="pegado"><div class="maqueta m-perfil"><i class="tapa-in"></i><i class="cara"></i><b class="nom">${esc(E.nombre || "Tu nombre")}</b><p class="fr">${esc(miFrase() || "Tu frase profesional")}</p><p class="lugar">Tu ciudad y tu contacto</p><div class="exp"><b>Tu último trabajo</b><p>${esc(txt("logro") || "Tu logro va aquí")}</p></div><div class="rec"><b>Una recomendación</b><p></p><p></p></div><div class="wa"><i class="cara"></i><span>Tu WhatsApp</span></div></div><p class="nota centro cuantos" role="status"></p></div></div>`,
  vida(root) { const m = $(".m-perfil", root), pinta = () => { PERFIL.forEach((_, i) => m.classList.toggle(`p${i}`, !!E.lista.perfil?.[i])); const n = PERFIL.filter((_, i) => E.lista.perfil?.[i]).length; $(".cuantos", root).textContent = n === 6 ? "Tu perfil ya está listo para que te busquen." : n ? `Llevas ${n} de 6.` : ""; }; pinta(); return pinta; },
};

/* ---------- Tu mensaje ---------- */
const mensaje = {
  intro: "Corto y con lo tuyo. Escríbele a la persona que lleva la vacante a la que ya te postulaste.",
  onda: () => (E.hecho.mensaje ? Array(48).fill("enviado").join(" ") : juntar("m.quien", "m.puesto", "m.parecido", "m.tiempo")),
  cuerpo: () => `<div class="doble"><div class="toma">
      ${campo("m.quien", "¿Cómo se llama?", { uno: 1, ph: "Si no lo sabes, déjalo en blanco" })}${campo("m.puesto", "¿A qué puesto te postulaste?", { uno: 1, ph: "Servicio al cliente" })}
      ${marca("m", "primero", "Sería mi primer empleo formal")}
      <div class="duo con-exp">${campo("m.tiempo", "Tu experiencia", { uno: 1, ph: "Dos años" })}${campo("m.parecido", "En algo parecido", { uno: 1, ph: "Reclamos de clientes" })}</div>
      <p class="nota">¿No tienes a quién escribirle? Puedes inscribirte en el <a href="${enSitio("/banco-de-talento")}" target="_blank" rel="noopener">Banco de Talento</a> de Enlace Laboral, si quieres. Es gratis.</p></div>
    <div class="telefono"><div class="tel-alto"><i></i><b></b></div><div class="tel-chat"><textarea class="burbuja" data-k="m.final" rows="8" aria-label="Tu mensaje" maxlength="700"></textarea></div>
      <p class="consejo" role="status"></p><div class="fila">${btnCopiar(".burbuja", "Copiar", "btn chico")}<a class="btn chico claro" id="wa" target="_blank" rel="noopener">WhatsApp</a><a class="btn chico claro" id="co">Correo</a><button type="button" class="liga" id="rehaz" hidden>${ICO.otra}<span>Volver a armarlo</span></button></div></div></div>
    <div class="cita"><div><h2>¿Ya lo enviaste?</h2><p>Si prefieres esperar, prográmalo para el martes a las 9 de la mañana y que tu calendario te avise.</p></div><div class="fila"><button type="button" class="btn chico" id="env">${ICO.manda}<span>Ya lo envié</span></button><button type="button" class="btn chico claro" id="mar">${ICO.calendario}<span>Avísame el martes</span></button></div></div>`,
  vida(root) {
    const t = $(".burbuja", root), c = $(".consejo", root), env = $("#env", root);
    const arma = () => unMensaje({ quien: txt("m.quien"), puesto: txt("m.puesto"), tiempo: txt("m.tiempo"), parecido: txt("m.parecido"), primero: E.lista.m?.primero, logro: txt("l1") ? unLogro(txt("l1"), txt("l2"), "") : txt("logro"), hora: Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "America/Santo_Domingo" }).format(ahora())) });
    const pinta = () => { if (!E.lista.mensMano) E.txt["m.final"] = arma(); if (t.value !== E.txt["m.final"]) t.value = E.txt["m.final"]; $(".con-exp", root).hidden = !!E.lista.m?.primero; const f = (t.value.match(/\[[^\]]+\]/g) ?? []); $(".tel-alto b", root).textContent = txt("m.quien") || "Quien lleva la vacante"; c.textContent = f.length ? `Falta ${lista(f.map((x) => ({ "[puesto]": "el puesto", "[tiempo]": "tu tiempo de experiencia", "[algo parecido]": "en qué la tienes" })[x] ?? x))}.` : t.value.length > 420 ? "Está largo para un mensaje. Quítale lo que ya dice tu CV." : "Léelo una vez en voz alta antes de enviarlo."; $("#wa", root).href = whatsapp(t.value); $("#co", root).href = `mailto:?subject=${encodeURIComponent(`Vacante de ${txt("m.puesto") || "[puesto]"}`)}&body=${encodeURIComponent(t.value)}`; $("#rehaz", root).hidden = !E.lista.mensMano; env.classList.toggle("oscuro", !!E.hecho.mensaje); $("span", env).textContent = E.hecho.mensaje ? "Enviado" : "Ya lo envié"; };
    $("#rehaz", root).addEventListener("click", () => { delete E.lista.mensMano; guardar(); pinta(); });
    env.addEventListener("click", () => { if (E.hecho.mensaje) delete E.hecho.mensaje; else { E.hecho.mensaje = 1; son.aire(); avisa("Bien hecho. Ahora te toca seguir con la próxima."); } guardar(); pinta(); repinta(root); });
    $("#mar", root).addEventListener("click", () => { const hoy = fecha.hoy(), d = new Date(rd(hoy, "12:00")); do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() !== 2); const dia = d.toISOString().slice(0, 10); void aCalendario([{ id: "mensaje", dia, ini: "09:00", fin: "09:15", t: "Enviar mi mensaje a la vacante", d: t.value, avisos: ["-PT10M", "PT0M"] }], "enviar-mi-mensaje.ics"); });
    pinta(); return (k) => { if (k === "m.final") { E.lista.mensMano = 1; guardar(); } pinta(); };
  },
};

/* ---------- Tu semana ---------- */
const IDEAS = ["Postularme a dos vacantes", "Practicar en voz alta con Nexa", "Corregir mi LinkedIn", "Dar seguimiento a una vacante", "Enviar mi mensaje"];
const semana = {
  intro: "Arma tu programación como la de una emisora, con el día y la hora de cada cosa. Escribirlo así ayuda más que decir «esta semana busco».",
  onda: () => E.plan.map((x) => [x.que, x.dia !== "" && x.dia !== undefined ? DIAS[x.dia] : "", x.hora, x.donde].filter(Boolean).join(" ")).join(" "),
  cuerpo: () => `<div class="chips" id="ideas">${IDEAS.map((x) => `<button type="button" data-v="${x}">${ICO.mas}${x}</button>`).join("")}</div>
    <ol class="programa">${[0, 1, 2, 3, 4].map((i) => { const x = E.plan[i] ?? {}; return `<li data-f="${i}"><label class="que"><span class="solo-oido">Qué voy a hacer</span><input type="text" data-p="que" placeholder="${i ? "Otra cosa" : "Postularme a dos vacantes de servicio al cliente"}" maxlength="120" value="${esc(x.que ?? "")}"></label><label class="dia"><span>Día</span><select data-p="dia"><option value="">Escoge</option>${DIAS.map((d, k) => `<option value="${k}"${String(x.dia ?? "") === String(k) ? " selected" : ""}>${d}</option>`).join("")}</select></label><label class="hor"><span>Hora</span><input type="time" data-p="hora" value="${esc(x.hora ?? "")}"></label><label class="don"><span>Desde dónde</span><input type="text" data-p="donde" placeholder="La mesa de mi casa" maxlength="80" value="${esc(x.donde ?? "")}"></label><label class="ya"><input type="checkbox" data-p="ya"${x.ya ? " checked" : ""}><i>${ICO.bien}</i><span>Hecho</span></label></li>`; }).join("")}</ol>
    <div class="cita"><div><h2>Que el teléfono te lo recuerde</h2><p class="cu"></p></div><div class="fila"><button type="button" class="btn chico" id="cal">${ICO.calendario}<span>Ponerlo en mi calendario</span></button><button type="button" class="btn chico claro" id="cop">${ICO.copiar}<span>Copiar mi semana</span></button></div></div>`,
  vida(root) {
    const prox = (n) => { const d = new Date(rd(fecha.hoy(), "12:00")), q = (n + 1) % 7; for (let i = 0; i < 7; i++) { if (d.getUTCDay() === q) break; d.setUTCDate(d.getUTCDate() + 1); } return d.toISOString().slice(0, 10); };
    const buenas = () => E.plan.map((x, i) => ({ ...x, i })).filter((x) => x?.que && x.dia !== "" && x.dia !== undefined && x.hora);
    const mas = (h, m) => { const [a, b] = h.split(":").map(Number), t = Math.min(a * 60 + b + m, 1439); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
    const pinta = () => { const n = buenas().length; $(".cu", root).textContent = n ? `${n === 1 ? "Hay una cosa lista" : `Hay ${n} cosas listas`} con día y hora. Te avisa 30 minutos antes y otra vez al empezar.` : "Ponle día y hora a una cosa por lo menos."; $("#cal", root).disabled = $("#cop", root).disabled = !n; $$(".programa li", root).forEach((l, i) => { l.dataset.ya = E.plan[i]?.ya ? "1" : ""; l.dataset.on = E.plan[i]?.que ? "1" : ""; }); };
    const poner = (f, k, v) => { while (E.plan.length <= f) E.plan.push({ que: "", dia: "", hora: "", donde: "" }); E.plan[f][k] = v; guardar(); pinta(); repinta(root); };
    $(".programa", root).addEventListener("input", (e) => { const k = e.target.dataset.p; if (k) poner(+e.target.closest("li").dataset.f, k, k === "ya" ? e.target.checked : e.target.value); if (k === "ya" && e.target.checked) son.listo(); });
    $$("#ideas button", root).forEach((b) => b.addEventListener("click", () => { const f = [0, 1, 2, 3, 4].find((i) => !E.plan[i]?.que); if (f === undefined) { avisa("Ya tienes cinco cosas. Con eso basta para una semana."); return; } poner(f, "que", b.dataset.v); const i = $(`[data-f="${f}"] [data-p=que]`, root); i.value = b.dataset.v; $(`[data-f="${f}"] select`, root).focus(); son.clic(); }));
    $("#cal", root).addEventListener("click", () => aCalendario(buenas().map((x) => ({ id: `plan${x.i}`, dia: prox(+x.dia), ini: x.hora, fin: mas(x.hora, 45), t: x.que, d: x.donde ? `Desde ${x.donde}` : "", avisos: ["-PT30M", "PT0M"] })), "mi-semana.ics"));
    $("#cop", root).addEventListener("click", () => copiar(buenas().sort((a, b) => a.dia - b.dia || a.hora.localeCompare(b.hora)).map((x) => `${DIAS[x.dia]}, ${hora(x.hora)}. ${x.que}${x.donde ? `, desde ${x.donde[0].toLowerCase() + x.donde.slice(1)}` : ""}.`).join("\n")));
    pinta();
  },
};

/* ---------- Tu constancia ---------- */
const constancia = {
  intro: "Cada sábado, al final, los locutores dicen una palabra al aire. Con ella se abre tu constancia, y lleva dibujada la forma de tu voz.",
  onda: () => (E.pal.s1 || E.pal.s2 ? null : ""),
  cuerpo: () => `<div class="duo palabras">${VIVO.filter((v) => v.id !== "clase").map((v) => `<form class="palabra-aire" data-s="${v.id}"><label class="campo"><span>La palabra del ${fecha.larga(v.dia)}</span><input type="text" autocomplete="off" autocapitalize="off" maxlength="30"></label><button class="btn chico">Abrir</button><p class="error" role="alert"></p></form>`).join("")}</div>
    <div class="certifica" hidden><label class="campo nomc"><span>Tu nombre, como quieres que salga</span><input type="text" data-k="c.nombre" maxlength="60" value="${esc(E.txt["c.nombre"] ?? E.nombre)}"></label>
      <figure><canvas id="c1" width="1600" height="1130" role="img" aria-label="Tu constancia de participación"></canvas><figcaption class="fila"><button type="button" class="btn chico" id="b1">${ICO.baja}<span>Bajar mi constancia</span></button></figcaption></figure>
      <figure class="chica"><canvas id="c2" width="1080" height="1350" role="img" aria-label="Postal con la forma de tu voz"></canvas><figcaption><h2>Una postal para compartir</h2><p>Lleva la forma de tu voz y la frase que quieras. No dice que buscas empleo.</p><label class="campo"><span>Tu frase</span><input type="text" data-k="c.frase" maxlength="70" value="${esc(E.txt["c.frase"] ?? "")}" placeholder="Ya sé qué decir"></label><button type="button" class="btn chico oscuro" id="b2">${ICO.manda}<span>Compartir</span></button></figcaption></figure></div>
    <form class="papel amarillo ancho-todo encuesta"><div><h2>Cuatro preguntas para nosotros</h2><p>Dinos la verdad. Con esto se arregla el próximo taller. En los números, 0 es nada y 10 es muchísimo.</p>${escala("enc0a", "Tus nervios al empezar")}${escala("enc0b", "Tus nervios ahora")}${escala("enc3", ENCUESTA[3])}</div><div class="toma">
      ${campo("enc1", ENCUESTA[1], { f: 3 })}${campo("enc2", ENCUESTA[2], { f: 3 })}
      <div class="fila"><button type="button" class="btn chico oscuro" id="ecop">${ICO.copiar}<span>Copiar mis respuestas</span></button><a class="btn chico claro" id="ecor">Enviarlas por correo</a></div><p class="nota">El aula no las manda sola. Llegan cuando tú las envías.</p></div></form>
    ${ejemplo("¿Qué dice la constancia?", `<p>Dice tu nombre, los sábados en que participaste, las horas y quiénes lo dieron. Es una constancia de Enlace Laboral. No es un título ni un certificado de INFOTEP, y no garantiza empleo.</p>`)}`,
  vida(root) {
    const c1 = $("#c1", root), c2 = $("#c2", root), cert = $(".certifica", root);
    const nom = () => txt("c.nombre") || E.nombre; const pinta = () => { cert.hidden = !(E.pal.s1 || E.pal.s2); if (!cert.hidden) { void dibujaConstancia(c1, nom()); void dibujaPostal(c2, txt("c.frase") || "Ya sé qué decir"); } $$(".palabra-aire", root).forEach((f) => { const ok = !!E.pal[f.dataset.s]; f.dataset.ok = ok ? "1" : ""; $("input", f).disabled = ok; $("button", f).textContent = ok ? "Abierta" : "Abrir"; $("button", f).disabled = ok; if (ok) $("input", f).value = "••••••"; }); };
    $$(".palabra-aire", root).forEach((f) => f.addEventListener("submit", async (e) => { e.preventDefault(); const s = f.dataset.s, p = $("input", f).value, er = $(".error", f); if (!plano(p)) return; if (await palabraBuena(s, p)) { E.pal[s] = 1; guardar(); er.textContent = ""; son.aire(); pinta(); repinta(root); cert.scrollIntoView({ behavior: quieto() ? "auto" : "smooth", block: "start" }); } else { er.textContent = (await codigoBueno(p)) ? "Ese es el código de entrada. Aquí va la palabra que dijeron al final del sábado." : "Esa no es. Revisa cómo la escribiste o pregúntanos por WhatsApp."; son.tecla(); } }));
    $("#b1", root).addEventListener("click", async () => bajar(await aImagen(c1), "constancia-enlace-laboral.png"));
    $("#b2", root).addEventListener("click", async () => compartir(await aImagen(c2), "mi-voz.png", ""));
    const texto = () => [`${ENCUESTA[0]} Al empezar ${E.enc.enc0a ?? "-"} y ahora ${E.enc.enc0b ?? "-"}, del 0 al 10.`, `${ENCUESTA[1]} ${txt("enc1") || "-"}`, `${ENCUESTA[2]} ${txt("enc2") || "-"}`, `${ENCUESTA[3]} ${E.enc.enc3 ?? "-"}, del 0 al 10.`].join("\n\n");
    const correo = () => { $("#ecor", root).href = `mailto:${CORREO}?subject=${encodeURIComponent("Encuesta del taller Háblame de ti")}&body=${encodeURIComponent(texto())}`; };
    $$(".diez", root).forEach((x) => escoge(x, (v) => { E.enc[x.dataset.e] = +v; guardar(); son.clic(); correo(); })); $("#ecop", root).addEventListener("click", () => copiar(texto(), "Copiadas. Pégalas en el WhatsApp del taller."));
    pinta(); correo(); return (k) => { if (k.startsWith("c.")) pinta(); correo(); };
  },
};
function escala(k, t) { return `<div class="campo"><span>${t}</span><div class="diez" data-e="${k}">${Array.from({ length: 11 }, (_, n) => `<button type="button" data-v="${n}" aria-pressed="${E.enc[k] === n}">${n}</button>`).join("")}</div></div>`; }

export const DOS = { calienta, voz, blanco, no, perfil, mensaje, semana, constancia };
export { miFrase };
