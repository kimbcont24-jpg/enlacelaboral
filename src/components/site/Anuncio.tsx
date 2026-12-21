import { useEffect, useRef } from "react";

import { ADSENSE_CLIENT, ADSENSE_SLOT, ANUNCIOS_VISIBLES } from "@/lib/anuncios";

/**
 * Espacio de anuncio de Google (AdSense). No pinta nada mientras no haya bloque configurado (ver lib/anuncios).
 * El código de Google se pide solo cuando aparece el primer espacio, así no pesa en páginas sin anuncios
 * (portada, ficha de vacante, aplicar, paneles).
 */
let pedido = false;
function cargarGoogle() {
  if (pedido || typeof document === "undefined") return;
  pedido = true;
  const s = document.createElement("script");
  s.async = true;
  s.crossOrigin = "anonymous";
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
  document.head.appendChild(s);
}

export function Anuncio({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLModElement>(null);
  useEffect(() => {
    if (!ANUNCIOS_VISIBLES || !ref.current || ref.current.dataset["listo"]) return;
    ref.current.dataset["listo"] = "1";
    cargarGoogle();
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch {
      /* un bloqueador de anuncios o un fallo de Google no debe romper la página */
    }
  }, []);
  if (!ANUNCIOS_VISIBLES) return null;
  return (
    <aside aria-label="Publicidad" className={`mx-auto w-full max-w-3xl ${className}`}>
      <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Publicidad</p>
      {/* Alto reservado: la página no salta cuando llega el anuncio. */}
      <ins
        ref={ref}
        className="adsbygoogle block min-h-[100px] overflow-hidden rounded-xl"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={ADSENSE_SLOT}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
