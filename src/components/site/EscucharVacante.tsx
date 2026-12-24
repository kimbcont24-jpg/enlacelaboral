import { useEffect, useRef, useState } from "react";
import { Square, Volume2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { unirAbreviaturas } from "@/lib/presentar";

/**
 * «Escuchar vacante»: lee la ficha en voz alta con la voz del propio celular o computadora (gratis, sin servicios externos).
 * Para quien tiene baja visión, a quien le cuesta leer textos largos o quien va en la guagua.
 * Si el navegador no tiene voz, el botón no aparece.
 */
type Props = { partes: string[]; className?: string; claro?: boolean };

function vozEspanol(): SpeechSynthesisVoice | undefined {
  const voces = window.speechSynthesis.getVoices();
  const es = voces.filter((v) => v.lang.toLowerCase().startsWith("es"));
  // Preferimos voces del Caribe y Latinoamérica antes que la de España.
  const orden = ["es-do", "es-us", "es-mx", "es-419", "es-co", "es-pr", "es"];
  for (const l of orden) { const v = es.find((x) => x.lang.toLowerCase().replace("_", "-").startsWith(l)); if (v) return v; }
  return es[0];
}

// Lee mejor «RD$25,000» como «25,000 pesos» y quita viñetas y emojis.
const limpiar = (t: string) => t
  .replace(/RD\$\s?([\d.,]+)/g, "$1 pesos")
  .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}•·▪►✔✅]/gu, " ")
  .replace(/\s+/g, " ")
  .trim();

export function EscucharVacante({ partes, className, claro = true }: Props) {
  const [puede, setPuede] = useState(false);
  const [hablando, setHablando] = useState(false);
  const cola = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return;
    setPuede(true);
    window.speechSynthesis.getVoices(); // algunas computadoras cargan las voces tarde
    return () => window.speechSynthesis.cancel();
  }, []);

  if (!puede) return null;

  const parar = () => { cola.current++; window.speechSynthesis.cancel(); setHablando(false); };

  const leer = () => {
    if (hablando) return parar();
    window.speechSynthesis.cancel();
    const turno = ++cola.current;
    const voz = vozEspanol();
    // Frases cortas: en algunos celulares una frase muy larga se corta a los 15 segundos.
    const frases = partes.map(limpiar).filter(Boolean).flatMap((p) => unirAbreviaturas(p.split(/(?<=[.!?:;])\s+/))).filter((f) => f.length > 1);
    if (!frases.length) return;
    setHablando(true);
    frases.forEach((f, i) => {
      const u = new SpeechSynthesisUtterance(f);
      u.lang = voz?.lang ?? "es-DO";
      if (voz) u.voice = voz;
      u.rate = 0.95;
      if (i === frases.length - 1) u.onend = () => { if (cola.current === turno) setHablando(false); };
      u.onerror = () => { if (cola.current === turno) setHablando(false); };
      window.speechSynthesis.speak(u);
    });
  };

  return (
    <button type="button" onClick={leer} aria-pressed={hablando}
      className={cn("inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors",
        claro ? "vidrio text-white hover:bg-white/20" : "border border-border bg-surface text-primary hover:bg-secondary",
        hablando && (claro ? "!bg-[#ffd84d] !text-[#3d2f00]" : "!bg-primary !text-white"), className)}>
      {hablando ? <Square className="size-4 fill-current" aria-hidden="true" /> : <Volume2 className="size-4" aria-hidden="true" />}
      {hablando ? "Detener" : "Escuchar vacante"}
      {hablando && <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="escucha-barra w-[3px] rounded-full bg-current" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>}
    </button>
  );
}
