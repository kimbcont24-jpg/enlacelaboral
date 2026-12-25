/** Piezas que se repiten en las pistas: casillas, marcas, botones de copiar y la hoja donde sale lo escrito. */
import { ICO } from "./dibujos.js";
import { $, $$, E, copiar, esc, guardar } from "./nucleo.js";

export const campo = (k, t, o = {}) => `<label class="campo"><span>${t}</span>${o.d ? `<small>${o.d}</small>` : ""}${o.uno ? `<input type="text" data-k="${k}" placeholder="${esc(o.ph ?? "")}" maxlength="${o.max ?? 120}" value="${esc(E.txt[k] ?? "")}" autocomplete="off">` : `<textarea data-k="${k}" rows="${o.f ?? 2}" placeholder="${esc(o.ph ?? "")}" maxlength="${o.max ?? 700}">${esc(E.txt[k] ?? "")}</textarea>`}</label>`;
export const marca = (l, i, t, d = "", mas = "") => `<div class="marca"><label><input type="checkbox" data-l="${l}" data-i="${i}"${E.lista[l]?.[i] ? " checked" : ""}><i>${ICO.bien}</i><span><b>${t}</b>${d ? `<small>${d}</small>` : ""}</span></label>${mas}</div>`;
/** Botón que copia un texto fijo (data-copia) o el de otro elemento (data-de). */
export const btnCopiar = (de, t = "Copiar", clase = "btn chico suave") => `<button type="button" class="${clase}" data-de="${de}">${ICO.copiar}<span>${t}</span></button>`;
export const btnTexto = (texto, t = "Copiar", clase = "btn chico suave") => `<button type="button" class="${clase}" data-copia="${esc(texto)}">${ICO.copiar}<span>${t}</span></button>`;
export const ejemplo = (t, cuerpo) => `<details class="ejemplo"><summary>${t}</summary><div>${cuerpo}</div></details>`;
export const lee = (el) => (el ? ("value" in el ? el.value : el.innerText).trim() : "");

/** Un solo oído para toda la pista: guarda lo que se escribe o se marca y avisa a quien haga falta. */
export function enlaza(root, cambio) {
  root.addEventListener("input", (e) => { const k = e.target.dataset?.k; if (!k) return; E.txt[k] = e.target.value; guardar(); cambio(k, e.target); });
  root.addEventListener("change", (e) => { const { l, i } = e.target.dataset ?? {}; if (!l || e.target.type !== "checkbox") return; (E.lista[l] ??= {})[i] = e.target.checked; guardar(); cambio(`${l}#${i}`, e.target); });
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-de],[data-copia]"); if (!b || !root.contains(b)) return; const t = b.dataset.copia ?? lee($(b.dataset.de, root)); if (t) void copiar(t); });
}
/** Grupo de botones donde solo uno queda escogido. */
export function escoge(el, al) { $$("button[data-v]", el).forEach((b) => b.addEventListener("click", () => { $$("button[data-v]", el).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); al(b.dataset.v, b); })); }
export const vibra = (n = 12) => { try { navigator.vibrate?.(n); } catch { /* sin vibración */ } };
