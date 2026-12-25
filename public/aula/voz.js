/** Grabar, oír y mover la consola. El audio se analiza aquí mismo y se guarda solo en este equipo. */
import { CONTROLES } from "./datos.js";
import { segundos } from "./arma.js";
import { ICO } from "./dibujos.js";
import { HZ, ZONAS, controles, medir } from "./medir.js";
import { $, $$, E, EN_VISTA, N_ONDA, audio, avisa, entre, esc, espera, guardar, nodo, ondaHTML, palabras, quieto, sonido, son } from "./nucleo.js";

/* ---------- Micrófono ---------- */
const NO_OYE = {
  NotAllowedError: EN_VISTA ? "Si acabas de dar el permiso, la página se recarga sola y ya puedes grabar. Si no, en esta vista el micrófono no está disponible." : "El navegador no dejó usar el micrófono. Tócale al candado que está al lado de la dirección, activa «Micrófono» y vuelve a intentarlo.",
  NotFoundError: "Este equipo no tiene micrófono. Conecta unos audífonos con micrófono o entra desde el celular.",
  NotReadableError: "Otra aplicación está usando el micrófono, quizás Zoom. Ciérrala o apaga su micrófono y prueba de nuevo.",
};
export const porQueNo = (e) => NO_OYE[e?.name] ?? "Este navegador no deja grabar. Usa Chrome o Safari, o sube una nota de voz.";
export const puedeGrabar = () => !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
async function abrir() {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: "NoHay" });
  // Sin arreglos automáticos: si el teléfono sube el volumen solo, no se nota cuándo se apaga la frase.
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const c = sonido(), a = c.createAnalyser(), f = c.createMediaStreamSource(flujo); a.fftSize = 1024; f.connect(a);
  const b = new Float32Array(a.fftSize);
  return { flujo, nivel: () => { a.getFloatTimeDomainData(b); let s = 0; for (const x of b) s += x * x; return Math.sqrt(s / b.length); }, cierra: () => { f.disconnect(); flujo.getTracks().forEach((t) => t.stop()); } };
}
const alto = (r) => entre(0.05, (20 * Math.log10(r + 1e-5) + 58) / 44, 1);

/* ---------- Del audio a la medida ---------- */
function llevar(y, de, a) { const r = de / a, n = Math.floor(y.length / r), o = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i * r, z = Math.max(Math.floor(p) + 1, Math.floor(p + r)); let s = 0, c = 0; for (let j = Math.floor(p); j < z && j < y.length; j++) { s += y[j]; c++; } o[i] = c ? s / c : 0; } return o; }
function wav(y, hz) { let m = 0; for (const x of y) m = Math.max(m, Math.abs(x)); const g = m > 0.002 ? Math.min(0.89 / m, 14) : 1, b = new ArrayBuffer(44 + y.length * 2), d = new DataView(b), t = (p, s) => [...s].forEach((c, i) => d.setUint8(p + i, c.charCodeAt(0))); t(0, "RIFF"); d.setUint32(4, 36 + y.length * 2, true); t(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, hz, true); d.setUint32(28, hz * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); t(36, "data"); d.setUint32(40, y.length * 2, true); for (let i = 0; i < y.length; i++) d.setInt16(44 + i * 2, entre(-1, y[i] * g, 1) * 32767, true); return new Blob([b], { type: "audio/wav" }); }
/** Convierte cualquier audio en uno que suena en todos los equipos y lo mide. */
export async function procesa(blob) {
  const c = sonido(), b = await c.decodeAudioData(await blob.arrayBuffer());
  const y = new Float32Array(b.length); for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); for (let i = 0; i < y.length; i++) y[i] += d[i] / b.numberOfChannels; }
  const corto = b.duration > 180 ? y.subarray(0, 180 * b.sampleRate) : y;
  return { blob: wav(llevar(corto, b.sampleRate, 24000), 24000), medida: medir(llevar(corto, b.sampleRate, HZ)) };
}
export const MAL = { corta: "Se oyó muy poquito. Habla por lo menos cinco segundos.", baja: "Casi no se oye. Acércate el micrófono a una cuarta de la boca y prueba otra vez.", ruido: "Hay mucho ruido alrededor y no distingo tu voz. Apaga el abanico o cambia de sitio." };

/* ---------- La cabina: apuntador, cuenta regresiva y reloj ---------- */
/** Deja solo lo que ayuda a acordarse: el arranque de cada frase, los números y las palabras largas. */
export const claves = (t) => t.split(/(?<=[.!?…])\s+/).map((f) => palabras(f).map((w, i) => { const l = w.replace(/[^\p{L}\p{N}]/gu, ""); return i < 2 || /\d/.test(l) || l.length > 8 ? `<span>${esc(w)}</span>` : `<i class="tapa" style="--n:${Math.max(2, l.length)}"></i>`; }).join(" ")).join(" ");
const MODOS = [["todo", "Todo"], ["claves", "Solo claves"], ["nada", "Nada"]];
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Abre la cabina. Devuelve { blob, medida } o null si la persona se sale. partes: [{ t, s, x }] */
export function cabina({ titulo, partes, meta = 60 }) {
  return new Promise((listo) => {
    const max = Math.max(meta + 30, 90), hay = partes.some((p) => p.x), dlg = nodo(`<dialog class="cabina" aria-label="${esc(titulo)}">
      <div class="cab-alto"><p class="letrero" data-on="0"><b>AL AIRE</b></p><p class="reloj" role="timer"><b>0:00</b><span> de ${mmss(meta)}</span></p><button type="button" class="cab-x" aria-label="Salir de la cabina">${ICO.equis}</button></div>
      <div class="apunta" data-modo="${hay ? E.lista.modo ?? "todo" : "nada"}">${partes.map((p, i) => `<section data-i="${i}"><h3>${esc(p.t)}</h3>${p.x ? `<p class="todo">${esc(p.x)}</p><p class="claves">${claves(p.x)}</p>` : ""}</section>`).join("")}</div>
      <div class="cab-bajo">
        ${hay ? `<div class="modos" role="radiogroup" aria-label="Cuánto texto quieres ver">${MODOS.map(([k, t]) => `<button type="button" role="radio" data-m="${k}" aria-checked="${(E.lista.modo ?? "todo") === k}">${t}</button>`).join("")}</div>` : ""}
        <div class="cinta60">${ondaHTML(Array.from({ length: N_ONDA }, () => ({ h: 0 })), "viva")}</div>
        <p class="cab-dice" role="status">Toca el botón cuando quieras. Hay tres segundos antes de empezar.</p>
        <button type="button" class="btn aire graba">${ICO.micro}<span>Grabar</span></button>
      </div>
      <p class="cuenta" aria-hidden="true"></p></dialog>`);
    document.body.append(dlg); dlg.showModal();
    const rel = $(".reloj b", dlg), dice = $(".cab-dice", dlg), boton = $(".graba", dlg), secs = $$(".apunta section", dlg), bar = $(".viva", dlg).children, letrero = $(".letrero", dlg);
    let mic = null, rec = null, cuadro = 0, t0 = 0, estado = "espera", vivo = true;
    // El renglón encendido avanza al paso de lo que la persona escribió. Si no escribió nada, sigue los 15, 25 y 20 segundos.
    const cortes = partes.reduce((a, p) => [...a, (a[a.length - 1] ?? 0) + (p.x ? Math.max(4, segundos(p.x)) : p.s)], []); let va = -1;
    const parte = (s) => { const k = cortes.findIndex((c) => s < c), i = k < 0 ? partes.length - 1 : k; if (i === va) return; va = i; secs.forEach((x, j) => { x.dataset.ya = j < i ? "1" : ""; x.classList.toggle("va", j === i); }); secs[i].scrollIntoView({ block: i ? "center" : "start", behavior: quieto() || !i ? "auto" : "smooth" }); };
    parte(0);
    const cierra = (r) => { vivo = false; cancelAnimationFrame(cuadro); if (rec?.state === "recording") { rec.onstop = null; rec.stop(); } mic?.cierra(); dlg.close(); dlg.remove(); listo(r); };
    $(".cab-x", dlg).addEventListener("click", () => cierra(null));
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); cierra(null); });
    $$("[data-m]", dlg).forEach((b) => b.addEventListener("click", () => { E.lista.modo = b.dataset.m; guardar(); $(".apunta", dlg).dataset.modo = b.dataset.m; $$("[data-m]", dlg).forEach((x) => x.setAttribute("aria-checked", String(x === b))); son.clic(); }));
    const pinta = () => {
      if (!vivo || estado !== "graba") return; const s = (performance.now() - t0) / 1000; rel.textContent = mmss(s); parte(s);
      const i = Math.min(N_ONDA - 1, Math.floor((s / Math.max(meta, 1)) * N_ONDA)), h = alto(mic.nivel()), v = +bar[i].style.getPropertyValue("--h") || 0; if (h > v) { bar[i].style.setProperty("--h", h.toFixed(3)); bar[i].classList.add("v"); }
      dlg.dataset.pasa = s > meta ? "1" : ""; if (s >= max) { para(); return; } cuadro = requestAnimationFrame(pinta);
    };
    const para = () => { if (estado !== "graba") return; estado = "oye"; cancelAnimationFrame(cuadro); letrero.dataset.on = "0"; boton.disabled = true; $("span", boton).textContent = "Un momento"; dice.textContent = "Estoy oyendo cómo quedó."; rec.stop(); };
    boton.addEventListener("click", async () => {
      if (estado === "graba") { para(); return; } if (estado !== "espera") return;
      estado = "abre"; boton.disabled = true; dice.textContent = "Si el navegador pregunta, dale permiso al micrófono.";
      try { mic = await abrir(); } catch (e) { estado = "espera"; boton.disabled = false; dice.textContent = porQueNo(e); return; }
      if (!vivo) { mic.cierra(); return; }
      const c = $(".cuenta", dlg); dice.textContent = "Suelta el aire."; dlg.dataset.cuenta = "1";
      for (const n of [3, 2, 1]) { c.textContent = n; c.classList.remove("late"); void c.offsetWidth; c.classList.add("late"); son.pito(false); await espera(800); if (!vivo) return; }
      c.textContent = ""; c.classList.remove("late"); dlg.dataset.cuenta = "";
      const trozos = []; try { rec = new MediaRecorder(mic.flujo); } catch (e) { estado = "espera"; boton.disabled = false; dice.textContent = porQueNo(e); mic.cierra(); return; }
      rec.ondataavailable = (e) => { if (e.data.size) trozos.push(e.data); };
      rec.onstop = async () => {
        mic.cierra(); let r = null; try { r = await procesa(new Blob(trozos, { type: rec.mimeType })); } catch { /* se avisa abajo */ } if (!vivo) return;
        if (r && !r.medida.mal) { son.listo(); cierra(r); return; }
        estado = "espera"; boton.disabled = false; $("span", boton).textContent = "Grabar otra vez"; dice.textContent = r ? MAL[r.medida.mal] : "No pude abrir la grabación. Prueba otra vez."; [...bar].forEach((b) => { b.style.setProperty("--h", 0); b.classList.remove("v"); }); rel.textContent = "0:00"; va = -1; parte(0);
      };
      rec.start(1000); t0 = performance.now(); estado = "graba"; letrero.dataset.on = "1"; boton.disabled = false; $("span", boton).textContent = "Terminé"; dice.textContent = quieto() ? "Grabando." : ""; pinta();
    });
    boton.focus();
  });
}

/** Para quien ya tiene la nota de voz en el teléfono, o tiene el micrófono ocupado con Zoom. */
export function subir() {
  return new Promise((listo) => {
    const i = nodo('<input type="file" accept="audio/*,video/mp4,.m4a,.ogg,.opus,.amr" hidden>'); document.body.append(i);
    i.addEventListener("cancel", () => { i.remove(); listo(null); });
    i.addEventListener("change", async () => { const f = i.files?.[0]; i.remove(); if (!f) { listo(null); return; } avisa("Estoy oyendo tu nota de voz."); try { const r = await procesa(f); if (r.medida.mal) { avisa(MAL[r.medida.mal]); listo(null); } else listo({ ...r, original: f }); } catch { avisa("Ese archivo no se pudo abrir. Prueba con una nota de voz en m4a, mp3 u ogg."); listo(null); } });
    i.click();
  });
}

/* ---------- Oír ---------- */
let sonando = null;
export const callar = () => { sonando?.pause(); sonando = null; };
/** Reproductor: la onda es la barra de avance. alTocar(segundo) se usa para contar muletillas. */
export function tocador(el, { clave, url, onda, dur }) {
  el.innerHTML = `<button type="button" class="toca" aria-label="Oír">${ICO.toca}</button><button type="button" class="pista-onda" aria-label="Adelantar o atrasar">${ondaHTML(onda.map((h) => ({ h })))}</button><span class="dura">${mmss(Math.round(dur))}</span>`;
  const b = $(".toca", el), w = $(".pista-onda", el), bar = $$(".onda i", el), d = $(".dura", el); let a = null, id = 0;
  const pinta = () => { const p = a ? a.currentTime / (a.duration || dur) : 0; bar.forEach((x, i) => x.classList.toggle("ya", i / bar.length < p)); if (a && !a.paused) { d.textContent = mmss(a.currentTime); id = requestAnimationFrame(pinta); } };
  const modo = (on) => { el.dataset.suena = on ? "1" : ""; b.innerHTML = on ? ICO.pausa : ICO.toca; b.setAttribute("aria-label", on ? "Pausar" : "Oír"); };
  const prepara = async () => { if (a) return a; const x = url ?? (await audio.lee(clave)); if (!x) { avisa("Esa grabación ya no está en este equipo."); return null; } a = new Audio(typeof x === "string" ? x : URL.createObjectURL(x)); a.addEventListener("pause", () => modo(false)); a.addEventListener("ended", () => { modo(false); cancelAnimationFrame(id); bar.forEach((y) => y.classList.remove("ya")); d.textContent = mmss(Math.round(dur)); }); a.addEventListener("play", () => { modo(true); pinta(); }); return a; };
  b.addEventListener("click", async () => { const x = await prepara(); if (!x) return; if (!x.paused) { x.pause(); return; } callar(); sonando = x; try { await x.play(); } catch { modo(false); } });
  w.addEventListener("click", async (e) => { const x = await prepara(); if (!x) return; const r = w.getBoundingClientRect(), p = e.detail === 0 ? 0 : entre(0, (e.clientX - r.left) / r.width, 0.99); x.currentTime = p * (Number.isFinite(x.duration) ? x.duration : dur); pinta(); if (x.paused) b.click(); });
  return { suena: () => !!a && !a.paused, segundo: () => a?.currentTime ?? 0 };
}

/** Pone al aire varias voces, una detrás de otra, en un solo reproductor (el iPhone solo deja sonar el que la persona tocó). */
export function alAire(voces, { entra, avanza, termina }) {
  callar(); const a = new Audio(); let i = -1, id = 0, vivo = true; sonando = a;
  const fin = (bien) => { if (!vivo) return; vivo = false; cancelAnimationFrame(id); if (sonando === a) sonando = null; a.pause(); termina(bien); };
  const tic = () => { if (!vivo) return; avanza(entre(0, a.currentTime / (Number.isFinite(a.duration) && a.duration ? a.duration : voces[i].dur), 1)); id = requestAnimationFrame(tic); };
  const sigue = async () => { cancelAnimationFrame(id); if (++i >= voces.length) { fin(true); return; } const u = voces[i].url ?? (await audio.lee(voces[i].clave)); if (!vivo) return; if (!u) { void sigue(); return; } a.src = typeof u === "string" ? u : URL.createObjectURL(u); entra(voces[i]); try { await a.play(); tic(); } catch { if (vivo) { avisa("No se pudo oír. Prueba otra vez."); fin(false); } } };
  a.addEventListener("ended", () => setTimeout(() => vivo && void sigue(), 420)); a.addEventListener("pause", () => { if (!a.ended) fin(false); }); void sigue();
}

/* ---------- La consola ---------- */
const n1 = (n, u, p) => `${n} ${n === 1 ? u : p}`;
export function dice(id, m, c, mul) {
  if (!c) return id === "muletillas" ? "Falta contarlas. Ponte a oír la toma y toca «Me oí una» cada vez que se te salga." : "Esta parte no se pudo medir en la grabación.";
  return {
    volumen: c.bien ? "El final de tus frases se mantiene. La última palabra se oye." : "El final de tus frases se apaga y la última palabra casi no llega.",
    ritmo: c.bien ? "Vas a un paso que se sigue bien." : c.alto ? "Vas rápido. Quien te oye por primera vez necesita un poco más de tiempo." : "Vas tan despacio que puede sonar a duda.",
    pausa: c.bien ? `Hiciste ${n1(m.pausas, "pausa", "pausas")}. Dejan entender lo que dijiste.` : c.alto ? "Tus silencios son largos. Acórtalos un poco." : m.pausas ? `Solo hiciste ${n1(m.pausas, "pausa", "pausas")}. Casi todo sale pegado.` : "No hubo ni una pausa. Todo sale pegado.",
    melodia: c.bien ? "Tu voz sube y baja, y se nota qué te importa." : "Casi todo va en el mismo tono y suena a lista.",
    muletillas: mul === 0 ? "No te oíste ninguna." : c.bien ? `Te oíste ${mul}. Casi no estorban.` : `Te oíste ${mul}. Prueba a cambiarlas por silencio.`,
  }[id];
}
export const lectura = (v) => (v ? controles(v, v.mul) : null);
/** El control que más conviene trabajar: el que quedó más lejos de su zona. */
export function flojo(c) { if (!c) return null; const f = Object.entries(c).filter(([, x]) => x && !x.bien).sort((a, b) => b[1].falta - a[1].falta)[0]; return f ? f[0] : null; }

export const consolaHTML = (sel) => `<div class="consola" role="group" aria-label="Los cinco controles de tu voz">${CONTROLES.map((c) => `<button type="button" class="canal" data-c="${c.id}" aria-pressed="${c.id === sel}" style="--z0:${ZONAS[c.id][0]};--z1:${ZONAS[c.id][1]}"><i class="luz"></i><span class="riel"><i class="zona"></i><i class="cap antes" hidden></i><i class="cap hoy"></i></span><b>${c.t}</b></button>`).join("")}</div>`;
export function mueveConsola(el, antes, despues) {
  $$(".canal", el).forEach((k, i) => {
    const a = antes?.[k.dataset.c], d = despues?.[k.dataset.c], va = $(".cap.antes", k), ah = $(".cap.hoy", k), ult = d ?? a;
    va.hidden = !(a && d); if (a && d) va.style.setProperty("--y", a.x);
    if (!ult) ah.style.setProperty("--y", 0.5); else { if (!ah.style.getPropertyValue("--y")) { ah.style.setProperty("--y", a && d ? a.x : 0.5); void ah.offsetWidth; } setTimeout(() => ah.style.setProperty("--y", ult.x), quieto() ? 0 : 140 + i * 130); }
    k.dataset.luz = ult ? (ult.bien ? "bien" : "mira") : "";
  });
}

/** En una frase, qué se movió entre una toma y la otra. */
export function queCambio(a, d) {
  const x = lectura(a), y = lectura(d); if (!x || !y) return "";
  const m = Object.keys(x).filter((k) => x[k] && y[k]).map((k) => ({ k, gana: x[k].falta - y[k].falta, mueve: Math.abs(y[k].x - x[k].x) })), en = { volumen: "el volumen", ritmo: "el ritmo", pausa: "la pausa", melodia: "la melodía", muletillas: "las muletillas" };
  const num = (k) => (k === "pausa" ? ` Pasaste de ${a.pausas} a ${n1(d.pausas, "pausa", "pausas")}.` : k === "muletillas" ? ` Pasaste de ${a.mul} a ${d.mul}.` : "");
  const g = m.filter((z) => z.gana > 0.03).sort((p, q) => q.gana - p.gana); if (g.length) return `Donde más mejoraste fue en ${en[g[0].k]}.${num(g[0].k)}${g[1] ? ` También se nota en ${en[g[1].k]}.` : ""}`;
  const f = m.sort((p, q) => q.mueve - p.mueve)[0];
  return f && f.mueve > 0.08 ? `Donde más se nota la diferencia es en ${en[f.k]}.${num(f.k)} Óyelas seguidas y decide cuál te gusta más.` : "En los controles salieron parecidas. Óyelas seguidas, que el oído nota cosas que aquí no se ven.";
}

/** Prueba corta de micrófono: barras que se mueven con la voz y una respuesta. */
export async function pruebaMicro(barras, dicen) {
  let m; try { m = await abrir(); } catch (e) { dicen(porQueNo(e), false); return; }
  dicen("Di tu nombre y cuenta hasta cinco.", null); const l = [...barras.children]; let max = 0, fondo = 1; const t0 = performance.now(), h = Array(l.length).fill(0);
  await new Promise((ok) => { const f = () => { const s = (performance.now() - t0) / 1000, r = m.nivel(); max = Math.max(max, r); if (s > 0.4) fondo = Math.min(fondo, r); h.push(alto(r)); h.shift(); l.forEach((x, i) => { x.style.setProperty("--h", h[i].toFixed(3)); x.classList.toggle("v", h[i] > 0.09); }); if (s < 6) setTimeout(f, 60); else ok(); }; f(); });
  m.cierra(); dicen(max < 0.008 ? "Casi no te oigo. Acércate el micrófono o revisa que los audífonos estén bien conectados." : max / (fondo + 1e-5) < 6 ? "Te oigo, pero hay mucho ruido alrededor. Busca un sitio más callado para el sábado." : "Te oigo bien. Ese micrófono sirve.", max >= 0.008);
}
