/** Aula virtual del taller «Háblame de ti» · Enlace Laboral. Punto de entrada: decide qué se ve y une las piezas. */
import { BIENVENIDA, CIERRE, CORREO, ESTACIONES, NOTA_FIJA, PISTAS, VIVO, VOCES, VOCES_NOTA } from "./datos.js";
import { enlaza } from "./comun.js";
import { DIB, ICO, logoHTML } from "./dibujos.js";
import { equipoHTML, grabadas, recuerda, vidaEquipo } from "./equipo.js";
import { $, $$, E, abierta, ahora, avance, avisa, barras, borrarTodo, calendario, bajar, cerrada, codigoBueno, copiar, enGoogle, enVivo, equipo, esc, faltan, fecha, guardaYa, guardar, hecha, hora, miOnda, noGuarda, nodo, N_ONDA, EN_VISTA, ondaHTML, pintaOnda, ponEnHora, quieto, rd, siguiente, simular, son, whatsapp } from "./nucleo.js";
import { guionHTML, imprimir, repasoHTML } from "./papel.js";
import { UNO } from "./pistas-1.js";
import { DOS } from "./pistas-2.js";
import { conectar, radioHTML } from "./radio.js";
import { alAire, callar, tocador } from "./voz.js";

const HACE = { ...UNO, ...DOS }, P = Object.fromEntries(PISTAS.map((p) => [p.id, p])), raiz = $("#aula");
let radio = null, est = 0, salir = null, cinta = "", traer = null, primera = true;
const ruta = () => decodeURIComponent(location.hash.slice(1));
const ir = (r) => { if (ruta() === r) pinta(); else location.hash = r; };

/* ---------- Barra ---------- */
const barra = () => `<header class="barra">${logoHTML}<a class="boton" href="#antes">${ICO.aire}<span>Antes de entrar</span></a><a class="boton" href="#guion">${ICO.hoja}<span>Mi guion</span></a><button type="button" class="boton" data-son aria-pressed="${E.son}" aria-label="Sonidos del aula">${E.son ? ICO.sonido : ICO.mudo}</button></header>`;
const franja = () => (cinta ? `<div class="franja"><p>${esc(cinta)}</p><a href="#equipo">Volver a la cabina</a></div>` : "");

/* ---------- Entrada ---------- */
function entrada() {
  document.body.dataset.est = "0"; document.body.dataset.vista = "entrada"; const dado = ruta().match(/^entrar-(.{3,30})$/)?.[1] ?? "";
  raiz.innerHTML = `<div class="entrada"><main class="escena">${logoHTML}<div class="dicho"><div><h1 class="palabra">Háblame de ti</h1><p class="bajo">Aquí escribes tu historia, te grabas y la vas diciendo mejor. Es el aula del taller de Enlace Laboral.</p></div>
    <form class="puerta" novalidate><label class="campo"><span>¿Cómo te llamas?</span><input type="text" name="n" autocomplete="given-name" maxlength="30" value="${esc(E.nombre)}"></label><label class="campo"><span>Tu código</span><input type="text" name="c" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30" value="${esc(dado)}"></label><p class="error" role="alert" hidden></p><button class="btn">Encender</button><p class="nota">Lo que escribas y grabes se queda en este equipo.</p></form></div>${radioHTML({ on: 0, onda: Array.from({ length: N_ONDA }, () => ({ h: 0 })) })}</main></div>`;
  $("form", raiz).addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.currentTarget, n = f.n.value.trim().replace(/\s+/g, " "), er = $(".error", f), mal = (t, c) => { er.textContent = t; er.hidden = false; c.focus(); };
    if (!n) { mal("Escribe tu nombre, para saludarte.", f.n); return; } if (!f.c.value.trim()) { mal("Escribe el código que te llegó por WhatsApp.", f.c); return; }
    if (!(await codigoBueno(f.c.value))) { mal("Ese código no abre. Revisa el mensaje donde te llegó o escríbenos por WhatsApp.", f.c); return; }
    E.nombre = n[0].toUpperCase() + n.slice(1); E.entro ||= Date.now(); guardar(); guardaYa(); void navigator.storage?.persist?.().catch(() => {}); history.replaceState(null, "", location.pathname + location.search); primera = false;
    const abre = () => inicio(true); if (document.startViewTransition && !quieto()) { const t = document.startViewTransition(abre); await t.finished.catch(() => {}); } else abre(); await radio.encender(est); radio.pulso();
  });
}

/* ---------- Inicio ---------- */
const pie = (p, a) => (!abierta(p) ? `Se abre el ${fecha.larga(p.abre)}` : a >= 1 ? "Hecha" : a > 0 ? "Seguir" : `${p.min} minutos`);
const tarjeta = (p, i, toca) => { const a = avance(p.id), ab = abierta(p); return `<${ab ? `a href="#${p.id}"` : 'button type="button"'} class="pista" style="--i:${i}"${ab ? "" : ` data-cerrada="${p.id}"`}${ab && a >= 1 ? " data-lista" : ""}${toca ? " data-toca" : ""}>${DIB[p.id]}<div><h3>${p.t}</h3><p>${p.d}</p><div class="pie">${ab ? `<span class="mini">${ondaHTML(Array.from({ length: 9 }, (_, k) => ({ h: k / 9 < a ? 0.35 + ((k * 7) % 10) / 16 : 0 })))}</span>` : `<span class="cand">${ICO.candado}</span>`}<span>${pie(p, a)}</span></div></div></${ab ? "a" : "button"}>`; };
function pista0(n) { return PISTAS.filter((p) => p.e === n).find((p) => abierta(p) && !hecha(p.id)) ?? null; }
function lado(n) {
  const p = pista0(n), s = siguiente(), hay = PISTAS.filter((x) => x.e === n); let b;
  if (p) b = `<a class="btn ${n === 3 ? "" : "oscuro"}" href="#${p.id}">${p.boton}</a>`;
  else if (hay.some(abierta) && hay.filter(abierta).every((x) => hecha(x.id)) && !(s && s.e !== n)) b = `<a class="btn ${n === 3 ? "" : "oscuro"}" href="#antes">Repasar en dos minutos</a>`;
  else if (s && s.e !== n) b = `<button type="button" class="btn ${n === 3 ? "" : "oscuro"}" data-est="${s.e}">Ir a ${ESTACIONES[s.e].n}</button>`;
  else { const q = hay.find((x) => !abierta(x)); b = q ? `<p class="cuando">Se abre el ${fecha.larga(q.abre)}.</p>` : ""; }
  return `<p>${ESTACIONES[n].d}</p>${b}`;
}
const dondeToca = () => { const v = VIVO.find((x) => fecha.hoy() === x.dia); if (v?.id === "s1") return 1; if (v?.id === "s2") return 2; return siguiente()?.e ?? 3; };
const alCal = (v) => ({ id: v.id, dia: v.dia, ini: v.ini, fin: v.fin, t: v.id === "clase" ? "Clase abierta ¿Por qué no me llaman?" : `Taller ${v.t}`, d: `${v.trae}\nEl enlace de Zoom te llega por WhatsApp. Tu aula: https://enlacelaboralrd.com/aula` });
const vivoHTML = (v) => { const paso = ahora() > rd(v.dia, v.fin) + 10 * 6e4, ya = enVivo(v); return `<article class="vivo"${paso ? " data-paso" : ya ? " data-ahora" : ""}><span class="senal">${ya ? "Al aire" : paso ? "Ya pasó" : faltan(v.dia)}</span><p class="dia"><b>${fecha.dia(v.dia)}</b><span>${fecha.sem(v.dia)}<br>${fecha.mes(v.dia)}</span></p><h3>${v.t}</h3><p class="hora">${hora(v.ini)} a ${hora(v.fin)}</p><p class="trae">${v.trae}</p><div class="fila">${paso ? "" : ya || (v.zoom && fecha.hoy() === v.dia) ? (v.zoom ? `<a class="btn" href="${esc(v.zoom)}" target="_blank" rel="noopener">Entrar a Zoom</a>` : `<p>El enlace te llegó por WhatsApp.</p>`) : `<button type="button" class="btn chico claro" data-cal="${v.id}">${ICO.calendario}<span>Ponerlo en mi calendario</span></button>`}</div></article>`; };
const ondaVoz = (k) => Array.from({ length: 24 }, (_, i) => ({ h: 0.16 + 0.8 * Math.abs(Math.sin(i * (0.37 + k * 0.21) + k) * Math.cos(i * 0.19 + k * 1.3)) }));
/** Las bienvenidas que se pueden oír: las publicadas y, para el equipo, las que tiene grabadas en su equipo. */
const lasVoces = () => { const g = grabadas(); return VOCES.flatMap((v) => { const b = BIENVENIDA[v.id]; return b ? [{ ...v, ...b, url: new URL(b.src, import.meta.url).href }] : g[v.id] ? [{ ...v, ...g[v.id], clave: `bienvenida-${v.id}` }] : []; }); };
const COLOR = { lila: "#c9b3ff", amarillo: "#ffd84d", celeste: "#8ec1ff" };
let parar = false;
function bienvenida(b) {
  if (parar) { callar(); return; } const l = lasVoces(), r = radio, suyo = `Al aire con ${E.nombre}`; if (!l.length) return; parar = true; son.tecla(); delete b.dataset.nueva; b.innerHTML = `${ICO.pausa}<span>Parar</span>`; b.setAttribute("aria-label", "Parar la bienvenida");
  alAire(l, { entra: (v) => { r.rotulo(v.nombre ? `${v.nombre}, ${v.papel.toLowerCase()}` : v.papel); r.habla(v.onda, COLOR[v.c]); r.pulso(); }, avanza: r.avanza, termina: (bien) => { parar = false; r.calla(); r.rotulo(suyo); b.innerHTML = `${ICO.toca}<span>Óyenos</span>`; b.setAttribute("aria-label", "Óyenos, la bienvenida de los tres"); if (bien) { E.lista.oyo = 1; guardar(); } } });
}
const vozHTML = (v, k, l) => `<article class="vozr" style="--c:${["#7f5fd0", "#e0aa00", "#1d6ff2"][k]}">${l.some((x) => x.id === v.id) ? `<div class="tocador" data-voz="${v.id}"></div>` : ondaHTML(ondaVoz(k))}<h3>${v.nombre ? esc(v.nombre) : v.papel}</h3>${v.nombre ? `<p><b>${v.papel}</b></p>` : ""}<p>${v.que}</p></article>`;
const llevarHTML = () => (E.lista.copia && Date.now() - E.lista.copia < 6048e5) || !(E.txt.logro || E.txt.f1 || E.txt.p0) ? "" : `<div class="ancho"><div class="cita guarda"><div><h2>Guárdate lo que llevas</h2><p>Todo vive en este equipo, y un iPhone puede borrarlo si pasas una semana sin entrar. Mándate tu enlace y lo abres donde quieras.</p></div><button type="button" class="btn chico claro" data-llevar>${ICO.manda}<span>Mandarme mi enlace</span></button></div></div>`;
function mesa() { const s = siguiente(); $(".cinta", raiz).innerHTML = PISTAS.filter((p) => p.e === est).map((p, i) => tarjeta(p, i, s?.id === p.id)).join(""); $(".cinta", raiz).setAttribute("aria-labelledby", `tecla-${est}`); }
function sintoniza(n) { est = n; document.body.dataset.est = n; const w = $(".palabra", raiz), l = $(".lado", raiz); w.textContent = `${ESTACIONES[n].n}.`; l.innerHTML = lado(n); [w, l].forEach((x, i) => { const c = i ? "cambia" : "sintoniza"; x.classList.remove(c); void x.offsetWidth; x.classList.add(c); }); mesa(); radio?.pulso(); }
function inicio(apagado) {
  const oye = lasVoces();
  document.body.dataset.vista = "inicio"; if (primera || apagado) est = dondeToca(); primera = false; document.body.dataset.est = est;
  raiz.innerHTML = `${franja()}${barra()}<main><section class="escena"><div class="dicho"><h1 class="palabra" aria-live="polite">${ESTACIONES[est].n}.</h1><div class="lado">${lado(est)}</div></div>${radioHTML({ on: !apagado, est, rotulo: E.nombre ? `Al aire con ${E.nombre}` : "Al aire", oye: oye.length, nueva: !E.lista.oyo })}</section>
    <section class="mesa"><div class="ancho"><h2 class="solo-oido">Lo que hay en este paso</h2><div class="cinta" id="cinta" role="tabpanel"></div></div></section>${llevarHTML()}
    <section class="banda"><div class="ancho"><h2>En vivo</h2><p class="intro">Las horas son de República Dominicana. La cámara es opcional y puedes participar por voz o por chat.</p><div class="vivos">${VIVO.map(vivoHTML).join("")}</div></div></section>
    <section class="banda voces-b"><div class="ancho"><h2>Quiénes te acompañan</h2><p class="intro">${VOCES_NOTA}</p><div class="voces">${VOCES.map((v, k) => vozHTML(v, k, oye)).join("")}</div></div></section></main>
    <footer class="piso"><div class="ancho"><div><p>${NOTA_FIJA}</p><p>Lo que escribes y grabas se queda en este equipo y Enlace Laboral no lo recibe. El aula se cierra el ${fecha.corta(CIERRE)}, así que imprime tu guion antes de esa fecha.</p></div><div class="fila"><button type="button" data-llevar>Llevarlo a otro equipo</button><button type="button" data-borrar>Borrar todo lo mío</button><a href="#equipo">Soy del equipo</a><a href="${EN_VISTA ? "https://enlacelaboralrd.com" : ""}/privacidad" target="_blank" rel="noopener">Privacidad</a><a href="mailto:${CORREO}">${CORREO}</a></div></div></footer>`;
  mesa(); radio = conectar($(".radio", raiz), { est, alSintonizar: sintoniza }); oye.forEach((v) => tocador($(`[data-voz=${v.id}]`, raiz), { ...v, onda: v.onda.filter((_, i) => i % 2).map((h, i) => Math.max(h, v.onda[i * 2])) })); $(".oye", raiz)?.addEventListener("click", (e) => bienvenida(e.currentTarget));
}

/* ---------- Una pista ---------- */
function hoja(id) {
  const p = P[id], h = HACE[id], ord = PISTAS.filter(abierta), sig = ord[ord.findIndex((x) => x.id === id) + 1]; est = p.e; document.body.dataset.est = p.e; document.body.dataset.vista = "pista";
  const onda = () => { const t = h.onda(); if (t !== null) return barras(t, N_ONDA).map((x) => ({ h: x })); const v = (E.voz.despues ?? (id === "voz" ? E.voz.antes : null))?.onda; return v ? v.map((x) => ({ h: x })) : id === "voz" ? Array.from({ length: N_ONDA }, () => ({ h: 0 })) : miOnda(); };
  raiz.innerHTML = `${franja()}${barra()}<main class="hoja" data-id="${id}"><header class="cabe"><div class="ancho"><a class="volver" href="#">${ICO.volver}<span>${ESTACIONES[p.e].n}</span></a><div class="cabe-in"><div><h1 tabindex="-1">${p.t}</h1><p>${h.intro}</p></div>${DIB[id]}</div></div><div class="ancho">${ondaHTML(onda(), "gran")}</div></header>
    <div class="trabajo"><div class="ancho cuerpo-p">${h.cuerpo()}</div></div>
    <nav class="sigue"><div class="ancho">${sig ? `<a href="#${sig.id}"><span>Sigue</span><b>${sig.t}</b>${ICO.sigue}</a>` : `<a href="#"><span>Vuelve al radio</span><b>${ESTACIONES[p.e].n}</b>${ICO.sigue}</a>`}</div></nav></main>`;
  const c = $(".cuerpo-p", raiz), g = $(".gran", raiz); let ya = hecha(id), al = null; const nota = () => { pintaOnda(g, onda()); if (!ya && hecha(id)) { ya = true; $(".hoja", raiz).dataset.hecha = "1"; son.listo(); if (!["voz", "mensaje", "constancia"].includes(id)) avisa("Quedó guardado. Puedes volver cuando quieras."); } if (noGuarda() && !hoja.dicho) { hoja.dicho = 1; avisa("Este navegador no deja guardar. Copia lo que escribas antes de salir."); } };
  al = h.vida(c) ?? null; enlaza(c, (k, el) => { al?.(k, el); nota(); }); c.addEventListener("onda", nota); salir = () => c.dispatchEvent(new Event("fuera"));
}

/* ---------- Mi guion, repaso, cierre ---------- */
function guion() {
  document.body.dataset.est = "0"; document.body.dataset.vista = "guion"; let priv = false;
  raiz.innerHTML = `${franja()}${barra()}<main class="hoja"><header class="cabe"><div class="ancho"><a class="volver" href="#">${ICO.volver}<span>Al radio</span></a><div class="cabe-in"><div><h1 tabindex="-1">Mi guion</h1><p>Todo lo que has escrito, en las hojas del taller. Imprímelo, guárdalo en PDF o llévatelo en blanco para llenarlo a mano.</p></div>${DIB.logro}</div></div><div class="ancho">${ondaHTML(miOnda(), "gran")}</div></header>
    <div class="trabajo"><div class="ancho"><div class="fila manda"><button type="button" class="btn" data-imp>${ICO.imprime}<span>Imprimir o guardar en PDF</span></button><button type="button" class="btn suave" data-bla>Las hojas en blanco</button><button type="button" class="btn suave" data-llevar>${ICO.manda}<span>Mandarme mi enlace</span></button><label class="liga"><input type="checkbox" data-priv><span>Incluir mi hoja privada</span></label></div><div class="hojas"></div></div></div></main>`;
  const p = () => { $(".hojas", raiz).innerHTML = guionHTML({ privada: priv }); }; p(); $("[data-priv]", raiz).addEventListener("change", (e) => { priv = e.target.checked; p(); }); $("[data-imp]", raiz).addEventListener("click", () => imprimir({ privada: priv })); $("[data-bla]", raiz).addEventListener("click", () => imprimir({ blanco: true }));
}
function antes() {
  document.body.dataset.est = "3"; document.body.dataset.vista = "antes"; raiz.innerHTML = `${franja()}${barra()}<main class="hoja oscura"><header class="cabe"><div class="ancho"><a class="volver" href="#">${ICO.volver}<span>Al radio</span></a><div class="cabe-in"><div><h1 tabindex="-1">Antes de entrar</h1><p>Dos minutos en el pasillo, en el carro o en la sala de espera.</p></div></div>${repasoHTML()}<div class="fila"><a class="btn" href="#blanco">Respirar con el aula</a></div></div></header></main>`;
  $("[data-ver]", raiz)?.addEventListener("click", (e) => { $(".claves", raiz).textContent = ["p0", "p1", "p2"].map((k) => E.txt[k] ?? "").join(" "); e.currentTarget.remove(); });
}
function cierre() { document.body.dataset.est = "3"; document.body.dataset.vista = "cierre"; raiz.innerHTML = `${franja()}${barra()}<main class="escena fin"><div class="dicho"><div><h1 class="palabra">Se cerró.</h1><p class="bajo">El aula estuvo abierta hasta el ${fecha.corta(CIERRE)}. Lo que escribiste sigue en este equipo y todavía puedes llevártelo.</p><div class="fila"><a class="btn" href="#guion">Bajar mi guion</a><a class="btn claro" href="${EN_VISTA ? "https://enlacelaboralrd.com" : ""}/entrevista">Seguir practicando gratis</a></div></div></div></main>`; }

/* ---------- Cabina de control ---------- */
async function cabinaEquipo() {
  document.body.dataset.est = "3"; document.body.dataset.vista = "equipo"; simular(null); await recuerda(); if (ruta() !== "equipo") return; if (equipo.datos) equipo.abierto = true; cinta = "";
  raiz.innerHTML = `<header class="barra">${logoHTML}<a class="boton" href="#">${ICO.volver}<span>Ir al aula</span></a></header><main class="equipo ancho-eq">${equipoHTML()}</main>`;
  salir = vidaEquipo($("main", raiz), { entro: pinta, verComo: (t) => { cinta = t; primera = true; ir(""); } });
}

/* ---------- Llevarse lo escrito en un enlace ---------- */
const a64 = (u) => btoa(Array.from(u, (c) => String.fromCharCode(c)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), d64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const pasa = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T("deflate-raw"))).arrayBuffer());
async function miEnlace() { const t = Object.fromEntries(Object.entries(E.txt).filter(([k, v]) => v && !k.startsWith("n."))), u = new TextEncoder().encode(JSON.stringify({ n: E.nombre, t, l: E.lista, h: E.hecho, p: E.plan, w: E.pal })); let c = `0${a64(u)}`; try { c = `1${a64(await pasa(u, CompressionStream))}`; } catch { /* navegador viejo, va sin comprimir */ } return `https://enlacelaboralrd.com/aula#traer-${c}`; }
async function llevar() {
  guardaYa(); const u = await miEnlace(), d = nodo(`<dialog class="caja"><h2>Tu enlace</h2><p>Lleva lo que has escrito. Ábrelo en otro teléfono o computadora y sigues donde te quedaste. No lleva tus grabaciones ni la hoja privada.</p><p class="nota">Mándatelo a ti. Quien tenga este enlace puede leer lo que escribiste.</p><div class="fila"><a class="btn" href="${esc(whatsapp(`Mi aula del taller Háblame de ti\n${u}`))}" target="_blank" rel="noopener">${ICO.manda}<span>Por WhatsApp</span></a><button type="button" class="btn suave" data-c>${ICO.copiar}<span>Copiar</span></button><button type="button" class="liga" data-x>Cerrar</button></div></dialog>`);
  document.body.append(d); d.showModal(); const ya = () => { E.lista.copia = Date.now(); guardar(); $(".guarda", raiz)?.closest(".ancho").remove(); }, fin = () => { d.close(); d.remove(); }; $("a", d).addEventListener("click", ya); $("[data-c]", d).addEventListener("click", async () => { if (await copiar(u, "Copiado. Pégalo donde lo encuentres.")) ya(); }); $("[data-x]", d).addEventListener("click", fin); d.addEventListener("cancel", (e) => { e.preventDefault(); fin(); });
}
async function traido(c) {
  let x; try { const u = d64(c.slice(1)); x = JSON.parse(new TextDecoder().decode(c[0] === "1" ? await pasa(u, DecompressionStream) : u)); if (!x || typeof x.t !== "object") throw 0; } catch { avisa("Ese enlace está incompleto. Cópialo entero desde el mensaje."); history.replaceState(null, "", location.pathname + location.search); pinta(); return; }
  history.replaceState(null, "", location.pathname + location.search); const hay = Object.values(E.txt).some((v) => v?.trim());
  const pon = () => { const S = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => typeof v === "string").map(([k, v]) => [k, v.slice(0, 2000)])), O = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {}); E.nombre = String(x.n ?? "").slice(0, 30) || E.nombre; E.entro ||= Date.now(); Object.assign(E.txt, S(x.t)); E.lista = { ...E.lista, ...O(x.l), copia: Date.now() }; E.hecho = { ...E.hecho, ...O(x.h) }; E.pal = { ...E.pal, ...O(x.w) }; if (Array.isArray(x.p)) E.plan = x.p.slice(0, 5).map((q) => ({ que: String(q?.que ?? ""), dia: q?.dia ?? "", hora: String(q?.hora ?? ""), donde: String(q?.donde ?? ""), ya: !!q?.ya })); guardar(); guardaYa(); primera = true; pinta(); avisa("Listo, aquí está lo tuyo."); };
  if (!hay) { pon(); return; } pinta(); const d = nodo(`<dialog class="caja"><h2>¿Traer lo del enlace?</h2><p>En este equipo ya hay algo escrito. Si lo traes, lo del enlace ocupa el lugar de lo que coincida.</p><div class="fila"><button type="button" class="btn" data-s>Traerlo</button><button type="button" class="btn suave" data-n>Dejar lo que hay</button></div></dialog>`); document.body.append(d); d.showModal(); const fin = () => { d.close(); d.remove(); }; $("[data-s]", d).addEventListener("click", () => { fin(); pon(); }); $("[data-n]", d).addEventListener("click", fin); d.addEventListener("cancel", (e) => { e.preventDefault(); fin(); });
}
function borrar() { const d = nodo(`<dialog class="caja"><h2>¿Borrar todo lo tuyo?</h2><p>Se van tus textos, tus grabaciones y tu avance de este equipo. No hay forma de recuperarlos.</p><div class="fila"><button type="button" class="btn aire" data-s>Borrar todo</button><button type="button" class="btn suave" data-n>Dejarlo como está</button></div></dialog>`); document.body.append(d); d.showModal(); const fin = () => { d.close(); d.remove(); }; $("[data-n]", d).addEventListener("click", fin); $("[data-s]", d).addEventListener("click", async () => { await borrarTodo(); fin(); primera = true; pinta(); avisa("Se borró todo de este equipo."); }); d.addEventListener("cancel", (e) => { e.preventDefault(); fin(); }); $("[data-n]", d).focus(); }

/* ---------- Qué se ve ---------- */
function pinta() {
  salir?.(); salir = null; callar(); son.estatica(0); $$("body > dialog").forEach((d) => { d.close(); d.remove(); }); const r = ruta();
  if (r.startsWith("traer-")) { if (traer !== r) { traer = r; void traido(r.slice(6)); } return; }
  if (r === "equipo") { void cabinaEquipo().then(alto); return; }
  if (!E.entro && !equipo.datos) { entrada(); return; }
  if (cerrada() && !equipo.abierto && r !== "guion") { cierre(); alto(); return; }
  if (r === "guion") guion(); else if (r === "antes") antes(); else if (P[r]) { if (!abierta(P[r])) { avisa(`«${P[r].t}» se abre el ${fecha.larga(P[r].abre)}.`); est = P[r].e; primera = false; history.replaceState(null, "", location.pathname + location.search); inicio(); } else hoja(r); } else inicio();
  alto();
}
let vez = 0; function alto() { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, 0); document.documentElement.style.scrollBehavior = ""; if (vez++) $("h1", raiz)?.focus({ preventScroll: true }); const h = $("h1", raiz)?.textContent; document.title = document.body.dataset.vista === "pista" && h ? `${h} | Aula Háblame de ti` : "Aula Háblame de ti | Enlace Laboral"; }
raiz.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ir],[data-est],[data-cerrada],[data-cal],[data-son],[data-llevar],[data-borrar],a[href='#']"); if (!b) return; const d = b.dataset;
  if (b.matches("a[href='#']")) { e.preventDefault(); history.pushState(null, "", location.pathname + location.search); pinta(); }
  else if (d.ir) ir(d.ir); else if (d.cerrada) { son.tecla(); avisa(`Se abre el ${fecha.larga(P[d.cerrada].abre)}.`); } else if (d.est !== undefined && b.matches("button")) { radio?.viajar(+d.est); scrollTo({ top: 0, behavior: quieto() ? "auto" : "smooth" }); }
  else if (d.cal) { const v = VIVO.find((x) => x.id === d.cal); if (EN_VISTA) window.open(enGoogle(alCal(v)), "_blank", "noopener"); else void bajar(new Blob([calendario([alCal(v)])], { type: "text/calendar" }), `taller-${v.id}.ics`).then(() => avisa("Ábrelo y tu calendario te va a avisar.")); }
  else if ("son" in d) { E.son = !E.son; guardar(); b.innerHTML = E.son ? ICO.sonido : ICO.mudo; b.setAttribute("aria-pressed", String(E.son)); if (E.son) son.listo(); else son.estatica(0); }
  else if ("llevar" in d) void llevar(); else if ("borrar" in d) borrar();
});
addEventListener("hashchange", pinta); addEventListener("popstate", () => { if (!location.hash) pinta(); }); addEventListener("aula:recarga", pinta); addEventListener("aula:otra", pinta);
pinta(); void ponEnHora().then((x) => { if (Math.abs(x) > 18e5 && ["inicio", "cierre"].includes(document.body.dataset.vista)) pinta(); });
