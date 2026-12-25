/** La cabina de control de los tres locutores: escaleta con reloj, cronómetros para compartir en Zoom, lo que falta y los mensajes. */
import { PRUEBA, VIVO, VOCES } from "./datos.js";
import { btnTexto, escoge } from "./comun.js";
import { ICO } from "./dibujos.js";
import { $, $$, ahora, audio, avisa, compartir, equipo, esc, fecha, hora, nodo, plano, rd, simular, son, whatsapp } from "./nucleo.js";
import { cabina, callar, puedeGrabar, subir, tocador } from "./voz.js";

const K = "enlace-aula-equipo"; let M = {}; try { M = JSON.parse(localStorage.getItem(K) ?? "{}") ?? {}; } catch { /* sin almacenamiento */ }
const guarda = () => { try { localStorage.setItem(K, JSON.stringify(M)); } catch { /* dura mientras esté abierta */ } };
const de64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function abre(codigo) {
  const r = await fetch(new URL("./equipo.json", import.meta.url)); if (!r.ok) throw Object.assign(new Error(), { red: 1 }); const x = await r.json();
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(plano(codigo)), "PBKDF2", false, ["deriveKey"]);
  const llave = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: de64(x.sal), iterations: x.n }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: de64(x.iv) }, llave, de64(x.dat))));
}
/** Si ya entró en esta pestaña, no pide el código otra vez. */
export async function recuerda() { if (equipo.datos) return true; let c = ""; try { c = sessionStorage.getItem(K) ?? ""; } catch { /* sin memoria */ } if (!c) return false; try { equipo.datos = await abre(c); return true; } catch { return false; } }
/** Las bienvenidas que ya están en este equipo, para oírlas en el radio antes de publicarlas. */
export const grabadas = () => (equipo.datos ? (M.bv ?? {}) : {});
const V = Object.fromEntries(VOCES.map((v) => [v.id, v])), nombre = (q) => V[q].nombre || { kim: "Kim", loc: "Locutora", psi: "Psicólogo" }[q];
const quienes = (q) => (q.length === 3 ? "Los tres" : q.length ? q.map((x, i) => (i && !V[x].nombre && x !== "kim" ? nombre(x).toLowerCase() : nombre(x))).join(" y ") : "Descanso");
const reloj = (s) => { const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };

/* ---------- Cronómetro a pantalla completa ---------- */
function crono(t, seg) {
  const d = nodo(`<dialog class="crono" aria-label="${esc(t)}"><button type="button" class="cab-x" aria-label="Cerrar">${ICO.equis}</button><p class="cr-t">${esc(t)}</p><p class="cr-n" role="timer">${reloj(seg)}</p><div class="onda">${Array.from({ length: 48 }, (_, i) => `<i class="v" style="--h:${(0.3 + 0.62 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.53))).toFixed(2)}"></i>`).join("")}</div><div class="fila"><button type="button" class="btn" data-ya>${ICO.toca}<span>Empezar</span></button><button type="button" class="btn claro" data-mas>Un minuto más</button><button type="button" class="btn claro" data-cero>Desde cero</button></div></dialog>`);
  document.body.append(d); d.showModal(); void d.requestFullscreen?.().catch(() => {});
  let queda = seg, total = seg, fin = 0, id = 0; const n = $(".cr-n", d), b = $("[data-ya]", d), l = $$(".onda i", d);
  const pinta = () => { const q = fin ? (fin - performance.now()) / 1000 : queda; n.textContent = reloj(q); d.dataset.poco = q <= 10 && q > 0 ? "1" : ""; l.forEach((x, i) => x.classList.toggle("v", i / 48 < q / total)); if (fin && q <= 0) { fin = 0; queda = 0; clearInterval(id); d.dataset.fin = "1"; b.innerHTML = "Se acabó el tiempo"; b.disabled = true; [0, 260, 520].forEach((x) => setTimeout(() => son.pito(true), x)); } };
  const para = () => { queda = Math.max(0, (fin - performance.now()) / 1000); fin = 0; clearInterval(id); b.innerHTML = `${ICO.toca}<span>Seguir</span>`; };
  b.addEventListener("click", () => { if (fin) { para(); return; } fin = performance.now() + queda * 1000; b.innerHTML = `${ICO.pausa}<span>Pausar</span>`; id = setInterval(pinta, 200); });
  $("[data-mas]", d).addEventListener("click", () => { if (fin) fin += 6e4; else queda += 60; total += 60; d.dataset.fin = ""; b.disabled = false; if (!fin) b.innerHTML = `${ICO.toca}<span>Seguir</span>`; pinta(); });
  $("[data-cero]", d).addEventListener("click", () => { clearInterval(id); fin = 0; queda = total = seg; d.dataset.fin = ""; b.disabled = false; b.innerHTML = `${ICO.toca}<span>Empezar</span>`; pinta(); });
  const sal = () => { clearInterval(id); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); d.close(); d.remove(); }; $(".cab-x", d).addEventListener("click", sal); d.addEventListener("cancel", (e) => { e.preventDefault(); sal(); }); b.focus();
}

/* ---------- Al aire ---------- */
function aire(el, id0) {
  const D = equipo.datos; let id = id0, t = 0; const v = () => VIVO.find((x) => x.id === id), bl = () => D.aire[id], largo = () => bl()[bl().length - 1].b;
  const hoy = () => fecha.hoy() === v().dia, arranque = () => M.reloj?.[id] ?? (hoy() ? rd(v().dia, v().ini) : 0);
  const minuto = () => { const a = arranque(); return a ? (ahora() - a) / 6e4 : -1; };
  const pinta = () => {
    const B = bl(), L = largo(), hr = (m) => { const [h, x] = v().ini.split(":").map(Number), y = h * 60 + x + m; return hora(`${String(Math.floor(y / 60)).padStart(2, "0")}:${String(y % 60).padStart(2, "0")}`); };
    el.innerHTML = `<div class="ahora" aria-live="polite"></div>
      <div class="carriles" style="--L:${L}" role="img" aria-label="Quién habla en cada minuto">${VOCES.map((x) => `<div class="carril"><b>${nombre(x.id)}</b><div>${B.filter((z) => z.q.includes(x.id)).map((z) => `<i style="--a:${z.a};--w:${z.b - z.a};--c:var(--${x.c === "lila" ? "cuerpo-luz" : x.c})"></i>`).join("")}</div></div>`).join("")}<span class="cursor" hidden></span></div>
      <div class="fila mandos"><button type="button" class="btn chico" data-r="ya">${arranque() ? "Empezar de nuevo" : "Empezar el reloj"}</button><button type="button" class="btn chico claro" data-r="-1">Un minuto atrás</button><button type="button" class="btn chico claro" data-r="1">Un minuto adelante</button><button type="button" class="liga" data-r="0">Parar</button></div>
      <ol class="bloques">${B.map((z, i) => `<li data-i="${i}"><div class="bh"><b>${z.a}</b><span>${hr(z.a)}</span></div><div class="bt"><p class="bq">${z.q.length ? z.q.map((q) => `<i style="--c:var(--${V[q].c === "lila" ? "cuerpo-luz" : V[q].c})"></i>`).join("") : ""}${quienes(z.q)}, ${z.b - z.a} min</p><h3>${esc(z.t)}</h3><p>${esc(z.n)}</p><p class="bp">En pantalla, ${esc(z.p[0] === "«" || z.p[0] === "¿" ? z.p : z.p[0].toLowerCase() + z.p.slice(1))}${/[?]$/.test(z.p) ? "" : "."}</p>${z.r ? `<div class="fila">${z.r.map(([a, s]) => `<button type="button" class="btn chico suave" data-cr="${s}" data-ct="${esc(a)}">${esc(a)}, ${s % 60 ? `${s} s` : `${s / 60} min`}</button>`).join("")}</div>` : ""}</div></li>`).join("")}</ol>
      <div class="lista-dia"><h3>Antes de abrir la sala</h3>${D.lista[id].map((x, i) => `<div class="marca"><label><input type="checkbox" data-li="${id}.${i}"${M.li?.[`${id}.${i}`] ? " checked" : ""}><i>${ICO.bien}</i><span><b>${esc(x)}</b></span></label></div>`).join("")}</div>`;
    $$("[data-cr]", el).forEach((b) => b.addEventListener("click", () => crono(b.dataset.ct, +b.dataset.cr))); $$("[data-li]", el).forEach((c) => c.addEventListener("change", () => { (M.li ??= {})[c.dataset.li] = c.checked; guarda(); }));
    $$("[data-r]", el).forEach((b) => b.addEventListener("click", () => { M.reloj ??= {}; const q = b.dataset.r; if (q === "ya") M.reloj[id] = ahora(); else if (q === "0") delete M.reloj[id]; else if (arranque()) M.reloj[id] = arranque() - +q * 6e4; guarda(); son.tecla(); pinta(); }));
    late();
  };
  const late = () => {
    const m = minuto(), B = bl(), L = largo(), i = m >= 0 && m < L ? B.findIndex((z) => m < z.b) : -1, a = $(".ahora", el), c = $(".cursor", el); if (!a) return; c.hidden = i < 0; if (i >= 0) c.style.setProperty("--m", m);
    $$(".bloques li", el).forEach((l, k) => { l.dataset.va = k === i ? "1" : ""; l.dataset.ya = i > k || m >= L ? "1" : ""; });
    if (i < 0) { a.innerHTML = `<div><p class="ah-q">${esc(v().tipo)}, ${fecha.larga(v().dia)} a las ${hora(v().ini)}</p><h2>${m >= L ? "Terminaron. Bien hecho." : esc(v().t)}</h2></div>`; a.dataset.poco = ""; return; }
    const z = B[i], q = (z.b - m) * 60, s = B[i + 1]; a.dataset.poco = q < 60 ? "1" : ""; a.innerHTML = `<div><p class="ah-q">${quienes(z.q)}</p><h2>${esc(z.t)}</h2><p>${s ? `Después ${s.q.length ? `va ${quienes(s.q) === "Los tres" ? "para los tres" : quienes(s.q)} con «${esc(s.t)}»` : "viene la pausa"}.` : "Es el cierre."}</p></div><p class="ah-n">${reloj(q)}</p>`;
  };
  pinta(); t = setInterval(late, 1000);
  return { cambia: (x) => { id = x; pinta(); }, cierra: () => clearInterval(t) };
}

/* ---------- La página ---------- */
export function equipoHTML() {
  if (!equipo.datos) return `<form class="puerta-eq"><h1>Cabina de control</h1><p>Es para los tres locutores.</p><label class="campo"><span>Código del equipo</span><input type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40"></label><button class="btn">Entrar</button><p class="error" role="alert"></p></form>`;
  return `<div class="cabe-eq"><h1>Cabina de control</h1><div class="pest" role="group" aria-label="Partes de la cabina">${[["aire", "Al aire"], ["faltan", "Lo que falta"], ["mensajes", "Mensajes"], ["ver", "Ver el aula"]].map(([k, t], i) => `<button type="button" data-v="${k}" aria-pressed="${i === 0}">${t}</button>`).join("")}</div></div><div class="eq-cuerpo"></div>`;
}
export function vidaEquipo(root, { entro, verComo }) {
  const f = $(".puerta-eq", root);
  if (f) { f.addEventListener("submit", async (e) => { e.preventDefault(); const i = $("input", f), b = $("button", f), er = $(".error", f); if (!plano(i.value)) return; b.disabled = true; b.textContent = "Abriendo"; try { equipo.datos = await abre(i.value); try { sessionStorage.setItem(K, i.value); } catch { /* sin memoria */ } equipo.abierto = true; son.aire(); entro(); } catch (x) { er.textContent = x?.red ? "No hay conexión. Prueba otra vez." : "Ese no es el código del equipo."; b.disabled = false; b.textContent = "Entrar"; } }); setTimeout(() => $("input", f).focus(), 50); return () => {}; }
  const D = equipo.datos, c = $(".eq-cuerpo", root); let limpia = () => {};
  const vistas = {
    aire() { const prox = VIVO.find((v) => ahora() < rd(v.dia, v.fin) + 36e5) ?? VIVO[2]; c.innerHTML = `<div class="rondas">${VIVO.map((v) => `<button type="button" class="btn chico claro" data-v="${v.id}" aria-pressed="${v.id === prox.id}">${v.tipo.startsWith("Clase") ? "Clase abierta" : v.tipo}</button>`).join("")}</div><div class="al-aire"></div>`; const a = aire($(".al-aire", c), prox.id); escoge($(".rondas", c), a.cambia); limpia = a.cierra; },
    faltan() {
      c.innerHTML = `<div class="tres-voces">${VOCES.map((v) => `<section class="falta" style="--c:var(--${v.c === "lila" ? "cuerpo-luz" : v.c})"><h2>${nombre(v.id)}</h2>${D.faltan[v.id].map((t, i) => `<div class="marca"><label><input type="checkbox" data-fa="${v.id}.${i}"${M.fa?.[`${v.id}.${i}`] ? " checked" : ""}><i>${ICO.bien}</i><span><b>${esc(t)}</b></span></label></div>`).join("")}<div class="bienv"><h3>Tu bienvenida, 20 segundos</h3><p>${esc(D.bienvenida[v.id])}</p><div class="fila"><button type="button" class="btn chico aire" data-gr="${v.id}">${ICO.micro}<span>Grabarla</span></button><button type="button" class="liga" data-su="${v.id}">${ICO.sube}<span>Subir un audio</span></button>${btnTexto(D.bienvenida[v.id], "Copiar")}</div><div class="oir" data-oir="${v.id}"></div></div></section>`).join("")}</div><div class="cita probar" hidden><div><h2>Óyelas en el radio</h2><p>Así van a sonar cuando alguien entre al aula por primera vez.</p></div><button type="button" class="btn" data-probar>${ICO.toca}<span>Probarlo</span></button></div><p class="nota">Lo que marcas se guarda en este equipo. Las grabaciones también, así que mándaselas a Kim por WhatsApp.</p>`;
      const oir = async (q) => { const m = M.bv?.[q], el = $(`[data-oir=${q}]`, c); if (!m || !(await audio.lee(`bienvenida-${q}`))) { el.innerHTML = ""; return; } $(".probar", c).hidden = false; el.innerHTML = `<div class="tocador"></div><button type="button" class="liga">${ICO.manda}<span>Mandarla</span></button>`; tocador($(".tocador", el), { clave: `bienvenida-${q}`, onda: m.onda, dur: m.dur }); $(".liga", el).addEventListener("click", async () => { const b = await audio.lee(`bienvenida-${q}`); if (b) void compartir(b, `bienvenida-${q}.${/wav/.test(b.type) ? "wav" : /ogg|opus/.test(b.type) ? "ogg" : /mpeg/.test(b.type) ? "mp3" : "m4a"}`, ""); }); };
      const pon = async (q, r) => { if (!r) return; const f = r.original; await audio.guarda(`bienvenida-${q}`, f && new Audio().canPlayType(f.type) ? f : r.blob); (M.bv ??= {})[q] = { onda: r.medida.onda, dur: r.medida.dur }; guarda(); void oir(q); };
      $$("[data-su]", c).forEach((b) => b.addEventListener("click", async () => pon(b.dataset.su, await subir()))); $("[data-probar]", c).addEventListener("click", () => { equipo.abierto = false; simular(rd("2027-01-15", "14:00")); verComo("Así lo ve quien acaba de inscribirse. Toca «Óyenos» en el radio."); });
      $$("[data-fa]", c).forEach((x) => x.addEventListener("change", () => { (M.fa ??= {})[x.dataset.fa] = x.checked; guarda(); }));
      $$("[data-gr]", c).forEach((b) => b.addEventListener("click", async () => { if (!puedeGrabar()) { avisa("Este navegador no deja grabar. Usa Chrome o Safari."); return; } const q = b.dataset.gr, r = await cabina({ titulo: "Tu bienvenida", partes: [{ t: "Tu bienvenida", s: 20, x: D.bienvenida[q] }], meta: 20 }); void pon(q, r); }));
      VOCES.forEach((v) => void oir(v.id)); limpia = callar;
    },
    mensajes() { c.innerHTML = `<p class="nota">Se envían a mano, uno por uno o por lista de difusión. Cambia lo que está entre corchetes.</p><div class="mensajes">${D.mensajes.map((m) => `<article><h2>${esc(m.t)}</h2><p class="burb">${esc(m.x)}</p><div class="fila">${btnTexto(m.x)}<a class="liga" href="${esc(whatsapp(m.x))}" target="_blank" rel="noopener">Abrir en WhatsApp</a></div></article>`).join("")}</div>`; limpia = () => {}; },
    ver() {
      const F = [["2027-01-15", "Recién inscrito"], [VIVO[0].dia, "Día de la clase"], [PRUEBA.dia, "Un día antes"], [VIVO[1].dia, "Primer sábado"], ["2027-02-01", "Lunes siguiente"], ["2027-02-05", "Víspera del segundo"], [VIVO[2].dia, "Segundo sábado"], ["2027-02-09", "Constancias"], ["2027-03-16", "Ya cerrada"]];
      c.innerHTML = `<div class="doble"><div class="papel amarillo"><h2>Con todo abierto</h2><p>Recorre las 17 pistas sin esperar las fechas. Lo que escribas se guarda en este equipo.</p><button type="button" class="btn oscuro" id="todo">Abrir el aula completa</button></div><div class="papel lilita"><h2>Como la ve un participante</h2><p>Escoge el día y mira qué tiene abierto.</p><div class="chips">${F.map(([d, t]) => `<button type="button" data-d="${d}"><b>${fecha.corta(d)}</b> ${t}</button>`).join("")}</div></div></div>
        <div class="doble"><div class="corta"><h3>Palabras al aire</h3><p>Primer sábado, <b>${esc(D.palabras.s1)}</b>. Segundo sábado, <b>${esc(D.palabras.s2)}</b>. Díganlas dos veces en los últimos cinco minutos.</p></div><div class="corta"><h3>Código de los participantes</h3><p><b>${esc(D.codigo)}</b>. También pueden entrar directo con este enlace.</p><div class="fila">${btnTexto(`https://enlacelaboralrd.com/aula#entrar-${D.codigo}`, "Copiar el enlace directo")}</div></div></div>`;
      $("#todo", c).addEventListener("click", () => { equipo.abierto = true; simular(null); verComo("Lo estás viendo con todo abierto."); }); $$("[data-d]", c).forEach((b) => b.addEventListener("click", () => { equipo.abierto = false; simular(rd(b.dataset.d, "14:00")); verComo(`Así lo ve un participante el ${fecha.corta(b.dataset.d)}.`); })); limpia = () => {};
    },
  };
  let cual = "aire"; const pon = (k) => { limpia(); cual = k; vistas[k](); }; escoge($(".pest", root), pon); pon(cual);
  return () => limpia();
}
