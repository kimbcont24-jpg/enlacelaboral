import { useEffect, useId, useState } from "react";
import { X } from "lucide-react";

import { LogoMarca } from "@/components/site/Logo";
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
 * - Una sola invitación por lugar: cuando todo llama la atención, nada la llama (22 dic 2026, pie de página).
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
 * La foto de perfil de @enlacelaboralrd dentro del aro de «historia nueva».
 * El aro se dibuja al llegar bajando y da una vuelta al pasar el cursor (`.ig-aro` en styles.css).
 */
function FotoConAro({ className }: { className?: string }) {
  const id = `ig${useId().replace(/[^\w-]/g, "")}`;
  return (
    <span aria-hidden="true" className={cn("ig-aro relative grid shrink-0 place-items-center", className)}>
      <svg viewBox="0 0 72 72" className="ig-aro-giro absolute inset-0 size-full">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffc93c" /><stop offset=".28" stopColor="#ff7a18" /><stop offset=".55" stopColor="#ff1f6b" /><stop offset=".8" stopColor="#d312b8" /><stop offset="1" stopColor="#8a5bff" />
          </linearGradient>
        </defs>
        <circle className="ig-aro-trazo" cx="36" cy="36" r="34" pathLength={100} fill="none" stroke={`url(#${id})`} strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className="grid size-[82%] place-items-center rounded-full bg-[#07213f]"><LogoMarca invertido className="h-[46%] w-auto" /></span>
    </span>
  );
}

/**
 * "perfil" para el pie; "boton" para columnas; "tarjeta" para celular; "banda" para secciones anchas; "aplicar" para después de aplicar.
 *
 * «perfil» (22 dic 2026): se ve como un perfil de Instagram (foto con aro, usuario y «Seguir»). La gente ya sabe qué hacer con eso,
 * así que no hace falta un botón de colores: el único color es el aro. Todo el bloque se puede tocar.
 */
export function SigueInstagram({ variante = "banda", className = "" }: { variante?: "perfil" | "boton" | "tarjeta" | "banda" | "aplicar"; className?: string }) {
  if (variante === "boton") return <Boton className={`w-full ${className}`} />;

  if (variante === "perfil") {
    return (
      <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" onClick={marcarSigue}
        className={cn("ig-perfil group grid grid-cols-[auto_1fr_auto] items-center gap-x-3.5 gap-y-3 rounded-2xl text-white focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-white sm:gap-x-4", className)}>
        <FotoConAro className="size-14 sm:row-span-2 sm:size-[4.5rem]" />
        <span className="text-[clamp(.9375rem,4.4vw,1.0625rem)] font-extrabold leading-tight tracking-tight sm:self-end sm:text-lg">@enlace<wbr />laboralrd</span>
        <span className="pie-suave col-span-3 row-start-2 text-balance text-sm leading-relaxed sm:col-span-1 sm:col-start-2 sm:-mt-2.5 sm:self-start">En Instagram compartimos vacantes, consejos y alertas de estafas.</span>
        <span className="col-start-3 row-start-1 inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-bold text-[#0a2f5c] transition-colors group-hover:bg-[#ffd84d] sm:row-span-2 sm:h-10 sm:px-6">Seguir</span>
      </a>
    );
  }

  if (variante === "aplicar") {
    return (
      <div className={`rounded-2xl border border-[#e1306c]/25 bg-[#fdf0f6] p-4 text-left ${className}`}>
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

  return (
    <div className={`flex flex-col items-start gap-4 rounded-3xl bg-[#fdf0f6] p-6 md:flex-row md:items-center md:justify-between md:p-8 ${className}`}>
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-white" style={{ background: DEGRADADO }}><IconoInstagram className="size-7" /></span>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight md:text-2xl">Síguenos en Instagram</h2>
          <p className="mt-1 text-foreground/80">Tips de CV y entrevistas, cómo detectar ofertas falsas y las vacantes destacadas de cada día. Únete a la comunidad que busca empleo en RD.</p>
        </div>
      </div>
      <Boton texto="Seguir a @enlacelaboralrd" className="shrink-0 px-6 py-3.5 text-base" />
    </div>
  );
}

/**
 * Aviso flotante, abajo a la izquierda (Nexa está a la derecha).
 * Sale desde la 2.ª página vista, tras 25 segundos, una vez cada 10 días; nunca más si ya tocó «Seguir».
 * No sale en el panel, el admin, el acceso ni la baja, ni en medio del Duelo (tapaba las empresas).
 * Espera mientras el pie está a la vista: ahí ya está la misma invitación (22 dic 2026).
 */
const SIN_AVISO = /^\/(admin|panel|auth|baja|renovar|empresas$|duelo)/;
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
    <div role="dialog" aria-label="Síguenos en Instagram" className="fixed bottom-24 left-3 z-40 w-[min(20rem,calc(100vw-1.5rem))] animate-in fade-in slide-in-from-bottom-4 rounded-2xl border border-border bg-background p-4 shadow-2xl lg:bottom-20 lg:left-4">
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
