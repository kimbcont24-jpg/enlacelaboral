import { useEffect, useState } from "react";
import { Share, Smartphone } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * «Instala Enlace en tu celular»: la página se guarda como app (sin tiendas) y abre directo, con el ícono de Enlace.
 * Va dentro de bloques que ya existen (Recibe vacantes, pie de página): nunca como ventana flotante.
 * - Android / Chrome / Edge: usa el aviso de instalación del navegador.
 * - iPhone (Safari): explica los dos toques (Compartir → Agregar a inicio).
 * - Ya instalada o navegador sin soporte: no se muestra nada.
 */
type Aviso = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Ventana = Window & { __enlaceInstalar?: Aviso | null };

/** Se llama una vez al cargar el sitio: guarda el aviso del navegador y registra el trabajador de avisos. */
export function iniciarInstalable() {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    (window as Ventana).__enlaceInstalar = e as Aviso;
    window.dispatchEvent(new Event("enlace-instalable"));
  });
  window.addEventListener("appinstalled", () => {
    (window as Ventana).__enlaceInstalar = null;
    window.dispatchEvent(new Event("enlace-instalable"));
  });
  // El mismo trabajador de los avisos (solo avisos: no guarda páginas). Con él, el navegador permite instalar.
  if ("serviceWorker" in navigator) {
    const registrar = () => void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    if (document.readyState === "complete") setTimeout(registrar, 3000);
    else window.addEventListener("load", () => setTimeout(registrar, 3000), { once: true });
  }
}

const instalada = () => window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const esIPhone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent);

/** "claro" es un botón para bloques blancos; "pie" es un enlace de texto con ícono, igual que los canales del pie de página. */
export function InstalarApp({ variante = "claro", className }: { variante?: "claro" | "pie"; className?: string }) {
  const [modo, setModo] = useState<"nada" | "boton" | "iphone">("nada");
  const [ayuda, setAyuda] = useState(false);

  useEffect(() => {
    const revisar = () => {
      if (instalada()) return setModo("nada");
      if ((window as Ventana).__enlaceInstalar) return setModo("boton");
      setModo(esIPhone() ? "iphone" : "nada");
    };
    revisar();
    window.addEventListener("enlace-instalable", revisar);
    return () => window.removeEventListener("enlace-instalable", revisar);
  }, []);

  if (modo === "nada") return null;

  const instalar = async () => {
    const aviso = (window as Ventana).__enlaceInstalar;
    if (!aviso) return;
    await aviso.prompt().catch(() => undefined);
    const r = await aviso.userChoice.catch(() => null);
    if (r?.outcome === "accepted") { (window as Ventana).__enlaceInstalar = null; setModo("nada"); }
  };

  const pie = variante === "pie";
  return (
    <div className={cn("text-sm", className)}>
      <button type="button" onClick={() => (modo === "boton" ? void instalar() : setAyuda((x) => !x))} aria-expanded={modo === "iphone" ? ayuda : undefined}
        className={pie ? "pie-enlace inline-flex min-h-11 items-center gap-2.5 text-left font-medium md:min-h-9"
          : "inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 font-bold text-primary transition-colors hover:bg-secondary"}>
        <Smartphone className={cn("shrink-0", pie ? "size-[18px]" : "size-4")} aria-hidden="true" /> Instalar Enlace en mi celular
      </button>
      {modo === "iphone" && ayuda && (
        <p className={cn("mt-2 max-w-sm leading-snug", pie ? "text-white/80" : "text-muted-foreground")}>
          En iPhone: toca <Share className="inline size-4 align-text-bottom" aria-label="Compartir" /> <b>Compartir</b> abajo en Safari y luego <b>«Agregar a inicio»</b>. Queda con el ícono de Enlace y abre directo.
        </p>
      )}
    </div>
  );
}
