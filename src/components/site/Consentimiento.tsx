import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";

/**
 * Casilla obligatoria de consentimiento (Ley 172-13). Sin marcarla, el formulario no se envía.
 * No depende de la validación del navegador (algunos formularios usan noValidate): escucha el envío del
 * formulario antes que React y lo detiene si la casilla no está marcada (28 nov 2026).
 */
export function Consentimiento({ para, className = "" }: { para: "candidato" | "empresa" | "aliado" | "cuenta"; className?: string }) {
  const caja = useRef<HTMLInputElement>(null);
  const [falta, setFalta] = useState(false);
  const texto = {
    candidato: "Autorizo a Enlace Laboral a guardar mis datos y a compartirlos con la empresa de esta oferta para mi proceso de selección.",
    empresa: "Confirmo que mis datos son reales y que mis ofertas cumplen la ley (sin discriminación y sin cobrar a los candidatos). Autorizo a Enlace Laboral a verificar mi RNC o cédula.",
    aliado: "Autorizo a Enlace Laboral a guardar estos datos para responder a este mensaje.",
    cuenta: "Autorizo a Enlace Laboral a guardar mi CV y mi búsqueda en mi cuenta.",
  }[para];

  useEffect(() => {
    const form = caja.current?.form;
    if (!form) return;
    const alEnviar = (e: Event) => {
      if (caja.current?.checked) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setFalta(true);
      caja.current?.focus();
      caja.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    form.addEventListener("submit", alEnviar, true); // fase de captura: corre antes que el onSubmit de React
    return () => form.removeEventListener("submit", alEnviar, true);
  }, []);

  return (
    <div className={className}>
      <label className={`flex items-start gap-2.5 rounded-xl text-xs leading-snug transition-colors ${falta ? "bg-destructive/5 p-2 text-foreground ring-2 ring-destructive/40" : "text-muted-foreground"}`}>
        <input ref={caja} type="checkbox" name="consentimiento" required aria-invalid={falta || undefined} aria-describedby={falta ? `falta-${para}` : undefined} onChange={(e) => { if (e.target.checked) setFalta(false); }} className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]" />
        <span>{texto} Acepto los <Link to="/terminos" target="_blank" className="font-semibold text-primary underline">términos</Link> y la <Link to="/privacidad" target="_blank" className="font-semibold text-primary underline">política de privacidad</Link>.</span>
      </label>
      {falta && <p id={`falta-${para}`} role="alert" className="mt-1.5 text-xs font-semibold text-destructive">Para continuar, marca la casilla de arriba.</p>}
    </div>
  );
}
