import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { IconoInstagram } from "@/components/site/Redes";
import { INSTAGRAM } from "@/lib/vacantes";
import { cn } from "@/lib/utils";

/**
 * Invitaciones a seguir @enlacelaboralrd en Instagram.
 *
 * Lo psicológico detrás:
 * - Se ofrece un beneficio concreto («qué ganas»), no se pide un favor («síguenos»).
 * - El mejor momento es justo después de aplicar: la persona acaba de recibir ayuda (reciprocidad)
 *   y entra en la espera del «¿y ahora qué?»; Instagram le da qué hacer mientras tanto.
 * - Un solo toque: en el celular el enlace abre la app de Instagram directo en el perfil.
 * - Sin acoso: el aviso flotante sale una vez, y si la persona ya tocó «Seguir» no vuelve a salir.
 * - Se tiene que reconocer de lejos: el logo grande y los colores de Instagram dicen qué es antes de leer (22 dic 2026, pie de página).
 */

const CLAVE_SIGUE = "enlace-ig-sigue"; // ya tocó «Seguir»
const CLAVE_AVISO = "enlace-ig-aviso"; // última vez que vio el aviso flotante
const CLAVE_VISITAS = "enlace-ig-visitas"; // páginas vistas (para no salir en la primera)
const DEGRADADO = "linear-gradient(45deg,#f9a825 0%,#e1306c 45%,#c13584 70%,#5851db 100%)";

function marcarSigue() {
  try { localStorage.setItem(CLAVE_SIGUE, new Date().toISOString()); } catch { /* sin almacenamiento */ }
}

function yaSigue() {
  try { return Boolean(localStorage.getItem(CLAVE_SIGUE)); } catch { return false; }
}

function Boton({ texto = "Seguir en Instagram", className = "" }: { texto?: string; className?: string }) {
  return (
    <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" onClick={marcarSigue} style={{ background: DEGRADADO }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c13584] ${className}`}>
      <IconoInstagram className="size-5" /> {texto}
    </a>
  );
}

/**
 * "pie" para el pie de página; "boton" para columnas; "tarjeta" para celular; "banda" para secciones anchas; "aplicar" para después de aplicar.
 *
 * «pie» (22 dic 2026): Kim necesita seguidores y pidió que se note de lejos que es Instagram. Es la única tarjeta llena de color del pie;
 * WhatsApp y LinkedIn llevan el color solo en su logo (Redes.tsx). Todo el bloque se puede tocar. Colores y brillo: `.ig-tarjeta` en styles.css.
 */
export function SigueInstagram({ variante = "banda", className = "" }: { variante?: "pie" | "boton" | "tarjeta" | "banda" | "aplicar"; className?: string }) {
  if (variante === "boton") return <Boton className={`w-full ${className}`} />;

  if (variante === "pie") {
    return (
      <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" onClick={marcarSigue}
        className={cn("ig-tarjeta relative grid grid-cols-[auto_1fr] items-center gap-x-3.5 overflow-hidden rounded-[1.375rem] px-4 py-[1.125rem] text-white @[20rem]:grid-cols-[auto_1fr_auto] @[44rem]:gap-x-4 @[44rem]:p-5", className)}>
        <IconoInstagram className="ig-logo size-14 @[44rem]:size-[4.25rem]" />
        <span>
          <span className="block text-xl font-extrabold leading-tight tracking-tight @[44rem]:text-2xl @[44rem]:leading-tight">Instagram</span>
          <span className="hidden text-[.9375rem] font-bold leading-snug @[26rem]:block">@enlacelaboralrd</span>
          <span className="mt-0.5 block text-balance text-[.84375rem] font-medium leading-snug">Vacantes, consejos y alertas de estafas</span>
        </span>
        <span className="pie-boton col-start-2 mt-3 justify-self-start @[20rem]:col-start-3 @[20rem]:mt-0">Seguir</span>
      </a>
    );
  }

  if (variante === "aplicar") {
    return (
      <div data-lugar="aplicar" className={`rounded-2xl border border-[#e1306c]/25 bg-[#fdf0f6] p-4 text-left ${className}`}>
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl text-white" style={{ background: DEGRADADO }}><IconoInstagram className="size-6" /></span>
          <div className="min-w-0">
            <p className="font-extrabold text-foreground">Mientras la empresa responde, prepárate</p>
            <p className="mt-0.5 text-sm text-foreground/75">En Instagram compartimos cómo dar seguimiento, qué preguntan en las entrevistas y las vacantes destacadas del día.</p>
          </div>
        </div>
        <Boton texto="Seguir a @enlacelaboralrd" className="mt-3 w-full" />
      </div>
    );
  }

  if (variante === "tarjeta") {
    return (
      <div className={`rounded-2xl border border-[#e1306c]/25 bg-[#fdf0f6] p-5 ${className}`}>
        <p className="flex items-center gap-2 font-bold text-[#a3195b]"><IconoInstagram className="size-5" /> Enlace Laboral en Instagram</p>
        <p className="mt-1 text-sm text-foreground/80">Consejos para tu CV y tus entrevistas, alertas de estafas y vacantes destacadas. Gratis.</p>
        <Boton texto="Seguir a @enlacelaboralrd" className="mt-3" />
      </div>
    );
  }

  // «banda»: la del inicio. El fondo va en una capa aparte para que el hilo de la portada pase por encima y dibuje el aro
  // de «hay historia nueva» alrededor del logo (22 dic 2026: Kim pidió que diga lo de las historias).
  return (
    <div data-hilo="banda" className={`relative isolate flex flex-col items-start gap-5 p-6 before:absolute before:inset-0 before:-z-10 before:rounded-3xl before:bg-[#fdf0f6] md:flex-row md:items-center md:justify-between md:p-8 ${className}`}>
      <div className="flex items-start gap-[1.15rem]">
        <span data-hilo="ig" className="grid size-12 shrink-0 place-items-center rounded-2xl text-white" style={{ background: DEGRADADO }}><IconoInstagram className="size-7" /></span>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight md:text-2xl">Síguenos en Instagram</h2>
          <p className="mt-1 max-w-[39em] text-pretty text-foreground/80">En nuestras historias compartimos vacantes todos los días. Duran 24 horas: síguenos para que no se te pase la tuya.</p>
        </div>
      </div>
      <Boton texto="Seguir a @enlacelaboralrd" className="w-full shrink-0 px-6 py-3.5 text-base md:w-auto" />
    </div>
  );
}

/**
 * Aviso flotante, abajo a la izquierda (Nexa está a la derecha).
 * Sale desde la 2.ª página vista, tras 25 segundos, una vez cada 10 días; nunca más si ya tocó «Seguir».
 * No sale en el panel, el admin, el acceso ni la baja, ni en medio del Duelo (tapaba las empresas), ni en las insignias
 * (tapaba la escena de la página, no se puede distraer a quien hace una prueba y la verificación la abre una empresa).
 * Espera mientras el pie está a la vista: ahí ya está la misma invitación (22 dic 2026).
 */
const SIN_AVISO = /^\/(admin|panel|auth|baja|renovar|insignias|empresas$|duelo)/;
export function AvisoInstagram() {
  const [ver, setVer] = useState(false);
  const [enPie, setEnPie] = useState(true);

  useEffect(() => {
    let t = 0;
    try {
      if (SIN_AVISO.test(location.pathname)) return;
      if (yaSigue()) return;
      const visitas = Number(sessionStorage.getItem(CLAVE_VISITAS) ?? "0") + 1;
      sessionStorage.setItem(CLAVE_VISITAS, String(visitas));
      const visto = localStorage.getItem(CLAVE_AVISO);
      if (visto && Date.now() - new Date(visto).getTime() < 10 * 864e5) return;
      if (visitas < 2) return;
      t = window.setTimeout(() => {
        // En esos 25 segundos pudo pasar a una de esas páginas.
        if (SIN_AVISO.test(location.pathname)) return;
        try { localStorage.setItem(CLAVE_AVISO, new Date().toISOString()); } catch { /* sin almacenamiento */ }
        setVer(true);
      }, 25000);
    } catch { /* sin almacenamiento */ }
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!ver) return;
    const medir = () => {
      const pie = document.querySelector("footer.pie");
      setEnPie(!!pie && pie.getBoundingClientRect().top < window.innerHeight);
    };
    medir();
    window.addEventListener("scroll", medir, { passive: true });
    return () => window.removeEventListener("scroll", medir);
  }, [ver]);

  if (!ver || enPie) return null;
  return (
    <div role="dialog" aria-label="Síguenos en Instagram" data-lugar="aviso" className="fixed bottom-24 left-3 z-40 w-[min(20rem,calc(100vw-1.5rem))] animate-in fade-in slide-in-from-bottom-4 rounded-2xl border border-border bg-background p-4 shadow-2xl lg:bottom-20 lg:left-4">
      <button type="button" onClick={() => setVer(false)} aria-label="Cerrar" className="absolute right-2 top-2 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"><X className="size-4" /></button>
      <div className="flex items-center gap-3 pr-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: DEGRADADO }}><IconoInstagram className="size-5" /></span>
        <p className="text-sm font-extrabold leading-snug">¿Buscando empleo? No lo hagas solo</p>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Cada día en Instagram: vacantes destacadas, consejos de entrevista y alertas de estafas.</p>
      <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" onClick={() => { marcarSigue(); setVer(false); }} style={{ background: DEGRADADO }}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white hover:brightness-110">
        <IconoInstagram className="size-4" /> Seguir a @enlacelaboralrd
      </a>
    </div>
  );
}
