import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";

import { SelloMePaso } from "@/components/gestion-humana/Marca";
import { IconoWhatsApp } from "@/components/site/Redes";
import { BINGO, LINEAS_BINGO } from "@/lib/gestion-humana";
import { conCanal, SITIO } from "@/lib/vacantes";

const CASILLAS = 9;
/** Cada sello cae un poco torcido y siempre igual en su casilla. */
const GIRO = [-6, 4, -5, 5, -7, 3, -4, 6, -5];

/**
 * Bingo de Gestión Humana: nueve cosas que pasan en cualquier departamento. Se toca lo que ya pasó, cae el sello y con
 * tres en línea sale el bingo, listo para mandarlo al grupo del equipo. No guarda nada.
 */
export function BingoGH() {
  const [carton, setCarton] = useState<string[]>(() => BINGO.slice(0, CASILLAS));
  const [marcadas, setMarcadas] = useState<ReadonlySet<number>>(new Set());
  const linea = useMemo(() => LINEAS_BINGO.find((l) => l.every((i) => marcadas.has(i))), [marcadas]);
  const lleno = marcadas.size === CASILLAS;

  const marcar = (i: number) => setMarcadas((m) => { const n = new Set(m); if (!n.delete(i)) n.add(i); return n; });
  const otro = () => {
    // Que no se repita el cartón que ya tiene: primero van las que no salieron, en desorden.
    const suerte = new Map(BINGO.map((t) => [t, Math.random() + (carton.includes(t) ? 1 : 0)]));
    const nuevas = [...BINGO].sort((a, b) => suerte.get(a)! - suerte.get(b)!).slice(0, CASILLAS);
    setCarton(nuevas.sort(() => Math.random() - 0.5));
    setMarcadas(new Set());
  };
  const mensaje = linea
    ? `Hice bingo de Gestión Humana con:\n${linea.map((i) => `✔ ${carton[i]}`).join("\n")}\n\n¿Y a ti cuántas te han pasado? ${conCanal(`${SITIO}/gestion-humana`, "whatsapp", "compartir")}#bingo`
    : "";

  return (
    <section id="bingo" aria-labelledby="gh-bingo-t" className="gh-bingo-marco scroll-mt-24 lg:scroll-mt-16">
      <div className="gh-bingo">
        <div className="gh-caja gh-bingo-dos">
          <div className="gh-bingo-texto">
            <h2 id="gh-bingo-t" className="gh-t2">Bingo de Gestión Humana</h2>
            <p className="gh-bajada">Toca lo que te ha pasado este mes. Con tres en línea cantas bingo.</p>
          </div>
          <ul className="gh-carton">
            {carton.map((t, i) => {
              const si = marcadas.has(i);
              return (
                <li key={t}>
                  <button type="button" aria-pressed={si} onClick={() => marcar(i)} data-gana={linea?.includes(i) || undefined} className="gh-casilla">
                    <span>{t}</span>
                    {si && <span className="gh-cae" style={{ "--giro": `${GIRO[i]}deg` } as React.CSSProperties}><SelloMePaso className="w-full" /></span>}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="gh-bingo-canta">
            <div aria-live="polite">
              {linea && (
                <div key={lleno ? "lleno" : "linea"} className="gh-canta">
                  <p className="gh-canta-t">{lleno ? "¡Cartón lleno!" : "¡Bingo!"}</p>
                  <p className="mb-5 mt-2 max-w-sm text-[17px] leading-relaxed">{lleno ? "Ese café te lo ganaste. Mándaselo a tu equipo, a ver quién llega." : "Se nota que trabajas en Gestión Humana. Mándaselo a tu equipo, a ver quién canta primero."}</p>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              {linea && <a href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noopener noreferrer" className="gh-btn gh-btn-amarillo"><IconoWhatsApp className="size-5" /> Mandarlo por WhatsApp</a>}
              <button type="button" onClick={otro} className="gh-btn gh-btn-linea"><RefreshCw className="size-4" aria-hidden="true" /> Dame otro cartón</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
