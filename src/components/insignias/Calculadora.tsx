import { useState } from "react";
import { Delete, X } from "lucide-react";

/** Calcula una operación escrita con + − × ÷ (respeta el orden de las operaciones). Devuelve null si no está completa. */
export function calcular(txt: string): number | null {
  const partes = txt.replace(/,/g, "").match(/\d*\.?\d+|[+−×÷]/g);
  if (!partes) return null;
  const nums: number[] = [], ops: string[] = [];
  let signo = 1, esperaNumero = true;
  for (const p of partes) {
    if (/[\d.]/.test(p)) {
      if (!esperaNumero) return null;
      let n = signo * Number(p);
      signo = 1;
      const op = ops[ops.length - 1];
      if (op === "×" || op === "÷") { ops.pop(); const a = nums.pop()!; if (op === "÷" && n === 0) return null; n = op === "×" ? a * n : a / n; }
      nums.push(n);
      esperaNumero = false;
    } else if (esperaNumero) { if (p !== "−" || signo < 0) return null; signo = -1; } else { ops.push(p); esperaNumero = true; }
  }
  if (esperaNumero || !nums.length) return null;
  return nums.slice(1).reduce((t, n, i) => (ops[i] === "+" ? t + n : t - n), nums[0]!);
}
const bonito = (n: number) => String(Math.round(n * 1e6) / 1e6);
const TECLAS = ["C", "⌫", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "00", "0", ".", "="];
const NOMBRE: Record<string, string> = { C: "Borrar todo", "⌫": "Borrar el último", "%": "Por ciento", "÷": "Entre", "×": "Por", "−": "Menos", "+": "Más", "=": "Igual", ".": "Punto" };

/** Calculadora dentro de la prueba, para que nadie tenga que salir de la pantalla. */
export function Calculadora({ onCerrar }: { onCerrar: () => void }) {
  const [txt, setTxt] = useState("");
  const [lista, setLista] = useState(false);
  const parcial = calcular(txt);

  function tocar(t: string) {
    if (t === "C") { setTxt(""); setLista(false); return; }
    if (t === "=") { if (parcial !== null) { setTxt(bonito(parcial)); setLista(true); } return; }
    if (t === "⌫") { setTxt((x) => x.slice(0, -1)); setLista(false); return; }
    if (t === "%") { setTxt((x) => x.replace(/(\d*\.?\d+)$/, (n) => bonito(Number(n) / 100))); setLista(false); return; }
    const op = /[+−×÷]/.test(t);
    setTxt((x) => {
      if (op) return x === "" && t !== "−" ? x : x.replace(/[+−×÷]$/, "") + t;
      const base = lista ? "" : x;
      if (t === "." && /\.\d*$/.test(base)) return base;
      return (base + t).slice(0, 28);
    });
    setLista(false);
  }
  function teclado(e: React.KeyboardEvent) {
    const m: Record<string, string> = { "*": "×", x: "×", "/": "÷", "-": "−", Enter: "=", Backspace: "⌫", Escape: "x", Delete: "C" };
    const t = m[e.key] ?? e.key;
    e.stopPropagation();
    if (e.key === "Escape") return onCerrar();
    if (TECLAS.includes(t)) { e.preventDefault(); tocar(t); }
  }

  return (
    <div className="pru-calc" role="group" aria-label="Calculadora" onKeyDown={teclado}>
      <div className="pru-calc-cab"><b>Calculadora</b><button type="button" onClick={onCerrar} aria-label="Cerrar calculadora"><X className="size-5" /></button></div>
      <output className="pru-calc-ver" aria-live="polite"><span>{txt || "0"}</span><small>{!lista && parcial !== null && /[+−×÷]/.test(txt.slice(1)) ? `= ${bonito(parcial)}` : "\u00a0"}</small></output>
      <div className="pru-calc-teclas">
        {TECLAS.map((t) => <button key={t} type="button" aria-label={NOMBRE[t] ?? t} data-t={/[\d.]/.test(t) ? "n" : t === "=" ? "i" : "o"} onClick={() => tocar(t)}>{t === "⌫" ? <Delete className="size-5" /> : t}</button>)}
      </div>
    </div>
  );
}
