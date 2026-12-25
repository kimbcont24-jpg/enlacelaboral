/** El radio: es el menú del aula. Se sintoniza con las teclas, tocando un nombre o arrastrando la aguja. */
import { ESTACIONES } from "./datos.js";
import { ICO } from "./dibujos.js";
import { $, $$, entre, esc, miOnda, ondaHTML, pintaOnda, quieto, son } from "./nucleo.js";

/** Dónde queda cada estación en el cristal, en % */
export const PUNTOS = [14, 38, 62, 86];
const rayas = Array.from({ length: 61 }, (_, i) => `M${i * 10 + 1} 0V${i % 5 ? 12 : 25}`).join("");

/** Las señales que salen de la antena. Van sueltas, detrás de la palabra. */
const ANILLOS = `<svg class="anillos" viewBox="-700 -700 1400 1400" aria-hidden="true">${[90, 190, 290, 390, 490, 590, 690].map((r, i) => `<circle r="${r}" style="--i:${i}"/>`).join("")}</svg>`;

export const radioHTML = (o = {}) => `
<div class="radio" data-on="${o.on ? 1 : 0}" style="--x:${PUNTOS[o.est ?? 0]}">
  <i class="asa"></i><i class="antena"></i>
  <div class="cuerpo">
    <div class="bocina"><p class="rotulo"><i class="foco"></i><span>${esc(o.rotulo ?? "")}</span></p>${o.oye ? `<button type="button" class="oye" aria-label="Óyenos, la bienvenida de los tres"${o.nueva ? " data-nueva" : ""}>${ICO.toca}<span>Óyenos</span></button>` : ""}${ondaHTML(o.onda ?? miOnda())}<p class="plana">Cada palabra que escribas levanta una barra.</p></div>
    <div class="panel">
      <div class="cristal">
        <svg class="escala" viewBox="0 0 602 26" preserveAspectRatio="none" aria-hidden="true"><path d="${rayas}"/></svg>
        ${ESTACIONES.map((x, i) => `<span class="nombre" data-i="${i}" style="--p:${PUNTOS[i]}">${x.n}</span>`).join("")}
        <i class="reflejo"></i><i class="aguja"></i>
      </div>
      <div class="teclas" role="tablist" aria-label="Los cuatro pasos">
        ${ESTACIONES.map((x, i) => `<button type="button" class="tecla" role="tab" id="tecla-${i}" aria-controls="cinta" aria-selected="${o.on && i === (o.est ?? 0)}" tabindex="${i === (o.est ?? 0) ? 0 : -1}" aria-label="${i + 1}. ${x.n}" style="--p:${PUNTOS[i]}"><span>${i + 1}</span></button>`).join("")}
      </div>
    </div>
  </div>
  <div class="patas"><i></i><i></i></div>
</div>`;

/** Le da vida al radio. alSintonizar(i) se llama cada vez que cambia de estación. */
export function conectar(el, { est = 0, alSintonizar }) {
  const cristal = $(".cristal", el), teclas = $$(".tecla", el), nombres = $$(".nombre", el);
  let actual = est, arrastra = false, movio = false;
  const marca = (i) => { teclas.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; }); nombres.forEach((n, k) => n.classList.toggle("en", k === i)); };
  const pon = (x) => el.style.setProperty("--x", x.toFixed(2));
  const cerca = (x) => PUNTOS.reduce((m, p, i) => (Math.abs(p - x) < Math.abs(PUNTOS[m] - x) ? i : m), 0);
  const ir = (i, avisar = true) => { const cambia = i !== actual; actual = i; pon(PUNTOS[i]); marca(i); if (cambia && avisar) alSintonizar?.(i); };
  /** Al tocar una tecla suena la estática mientras viaja la aguja. */
  const viajar = (i) => { if (i === actual) return; son.tecla(); son.estatica(0.9); setTimeout(() => son.estatica(0), quieto() ? 60 : 380); ir(i); };
  teclas.forEach((t, i) => {
    t.addEventListener("click", () => viajar(i));
    t.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (i + d + 4) % 4; teclas[n].focus(); viajar(n); });
  });
  const donde = (e) => { const r = cristal.getBoundingClientRect(); return entre(4, ((e.clientX - r.left) / r.width) * 100, 96); };
  cristal.addEventListener("pointerdown", (e) => { if (el.dataset.on !== "1" || (e.button ?? 0) !== 0) return; arrastra = true; movio = false; cristal.setPointerCapture(e.pointerId); });
  cristal.addEventListener("pointermove", (e) => {
    if (!arrastra) return; const x = donde(e);
    if (!movio) { movio = true; el.dataset.mano = "1"; }
    pon(x); const i = cerca(x); son.estatica(entre(0, Math.abs(PUNTOS[i] - x) / 12, 1));
    if (i !== actual) { actual = i; marca(i); son.clic(); alSintonizar?.(i); }
  });
  const suelta = (e) => { if (!arrastra) return; arrastra = false; delete el.dataset.mano; son.estatica(0); if (movio) ir(actual, false); else viajar(cerca(donde(e))); };
  cristal.addEventListener("pointerup", suelta);
  cristal.addEventListener("pointercancel", () => { arrastra = false; delete el.dataset.mano; son.estatica(0); ir(actual, false); });
  marca(el.dataset.on === "1" ? est : -1);
  const escena = el.closest(".escena"), antena = $(".antena", el); escena.insertAdjacentHTML("afterbegin", ANILLOS); const señal = $(".anillos", escena);
  const ubica = () => { if (!escena.isConnected) { mira.disconnect(); return; } const a = antena.getBoundingClientRect(), e = escena.getBoundingClientRect(); señal.style.left = `${a.right - e.left}px`; señal.style.top = `${a.top - e.top}px`; };
  const mira = new ResizeObserver(ubica); mira.observe(escena); antena.addEventListener("transitionend", ubica); ubica(); señal.dataset.on = el.dataset.on;
  $(".bocina", el).classList.toggle("vacia", !miOnda().some((b) => b.h));
  return {
    ir, viajar,
    onda: () => pintaOnda($(".onda", el), miOnda()),
    rotulo: (t) => { $(".rotulo span", el).textContent = t; },
    /** Una de las tres voces pasa por la bocina: se ve su forma y se va encendiendo mientras habla. */
    habla: (onda, color) => { const o = $(".onda", el); o.style.setProperty("--voz", color); el.dataset.habla = "1"; pintaOnda(o, onda.map((h) => ({ h }))); },
    avanza: (p) => $$(".bocina .onda i", el).forEach((x, i, t) => x.classList.toggle("ya", i / t.length < p)),
    calla: () => { delete el.dataset.habla; $$(".bocina .onda i", el).forEach((x) => x.classList.remove("ya")); pintaOnda($(".onda", el), miOnda()); },
    /** Encender: parpadea el cristal, sale la antena y la aguja recorre el dial hasta su estación. */
    async encender(i) {
      const r = quieto(); el.dataset.on = "1"; actual = i; setTimeout(() => { ubica(); señal.dataset.on = "1"; }, r ? 0 : 760); if (r) { pon(PUNTOS[i]); marca(i); return; }
      el.dataset.prende = "1"; pon(4); son.estatica(1);
      await new Promise((ok) => setTimeout(ok, 520)); pon(96);
      await new Promise((ok) => setTimeout(ok, 620)); pon(PUNTOS[i]);
      await new Promise((ok) => setTimeout(ok, 480)); son.estatica(0); son.aire(); marca(i); delete el.dataset.prende;
    },
    pulso: () => { if (quieto()) return; señal.classList.remove("emite"); void señal.getBoundingClientRect(); señal.classList.add("emite"); },
  };
}
