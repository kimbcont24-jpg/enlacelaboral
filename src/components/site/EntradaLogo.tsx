import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";

import { LogoHorizontal } from "@/components/site/Logo";

/**
 * Entrada de la página: el logo se arma (persona + maletín), se enlazan con una onda y el logo viaja
 * hasta su lugar en el encabezado mientras el fondo azul se disuelve.
 *
 * - Solo en la portada y una vez por sesión del navegador (ver `scriptEntrada`). Con ?intro=1 se vuelve a ver.
 * - No se muestra si la persona pidió menos movimiento.
 * - Las animaciones son CSS puro (arrancan antes de que cargue el JavaScript). El viaje final y la limpieza
 *   los hace `scriptViaje`, un guion pequeño que va pegado a la entrada dentro de la página (19 dic 2026):
 *   así la entrada dura lo mismo en cualquier equipo. Antes el viaje esperaba a que cargara todo el JavaScript
 *   del sitio; en un celular con internet lento el logo se quedaba quieto hasta que el CSS de seguridad
 *   lo quitaba de golpe a los 6 s.
 * - Si ese guion no corre, este componente hace lo mismo al cargar (como antes) y el CSS de seguridad sigue ahí.
 * - Tocar la pantalla la salta.
 * - Solo al abrir el sitio por la portada, nunca al llegar a ella desde otra página (24 dic 2026). Al navegar, el router
 *   vuelve a ejecutar `scriptEntrada`, pero `scriptViaje` ya no corre: la marca `data-entrada` se quedaba puesta y
 *   escondía el logo del encabezado 6 s en cada página. Por eso solo actúa con la página cargando y, por si acaso, se quita sola.
 */
export const scriptEntrada = `(function(){try{if(document.readyState!=="loading")return;var d=document.documentElement;var forzar=/[?&]intro(=|&|$)/.test(location.search);if(location.pathname==="/"&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&(forzar||!sessionStorage.getItem("el_entrada"))){d.setAttribute("data-entrada","1");setTimeout(function(){d.removeAttribute("data-entrada")},9000)}}catch(e){}})();`;

/**
 * El viaje del logo, en JavaScript suelto (sin React) para que corra en cuanto la entrada está en la página.
 * Es la misma secuencia del componente: espera a que termine de armarse el logo, respira 380 ms, el logo viaja
 * a su lugar en el encabezado mientras el fondo se disuelve, y limpia.
 */
export const scriptViaje = `(function(){try{var h=document.documentElement;if(h.getAttribute("data-entrada")!=="1")return;var el=document.querySelector(".entrada");if(!el)return;var lk=el.querySelector(".logo-lockup");if(!lk||!lk.animate||!el.getAnimations)return;window.__enlaceEntrada=1;var fin=false,enViaje=false,t;function limpiar(){if(fin)return;fin=true;try{sessionStorage.setItem("el_entrada","1")}catch(e){}h.removeAttribute("data-entrada")}function viajar(){if(fin||enViaje)return;var d=document.querySelector("[data-logo-header]");if(!d&&document.readyState==="loading"){document.addEventListener("DOMContentLoaded",viajar,{once:true});return}enViaje=true;var a=lk.getBoundingClientRect(),b=d&&d.getBoundingClientRect(),f=el.querySelector(".entrada-fondo"),lm=el.querySelector(".entrada-lema");if(!b||b.width===0||!f){limpiar();return}if(lm)lm.animate([{opacity:1},{opacity:0}],{duration:220,fill:"forwards"});lk.removeAttribute("data-invertido");lk.style.transformOrigin="0 0";var m=lk.animate([{transform:"translate(0px, 0px) scale(1)"},{transform:"translate("+(b.left-a.left)+"px, "+(b.top-a.top)+"px) scale("+(b.width/a.width)+")"}],{duration:950,delay:120,easing:"cubic-bezier(0.65, 0, 0.2, 1)",fill:"forwards"});f.animate([{opacity:1},{opacity:0}],{duration:700,delay:330,easing:"ease-out",fill:"forwards"});m.finished.then(limpiar,limpiar)}var arm=el.getAnimations({subtree:true}).filter(function(x){return x.animationName&&String(x.animationName).indexOf("e-")===0});(arm.length?Promise.all(arm.map(function(x){return x.finished.catch(function(){})})):new Promise(function(r){setTimeout(r,1700)})).then(function(){t=setTimeout(viajar,380)});el.addEventListener("pointerdown",function(){clearTimeout(t);viajar()})}catch(e){}})();`;

export function EntradaLogo() {
  const raiz = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLSpanElement>(null);
  // La entrada solo existe en la portada: el guion del viaje no viaja en las demás páginas.
  const enPortada = useRouterState({ select: (e) => e.location.pathname === "/" });

  useEffect(() => {
    const html = document.documentElement;
    if (html.getAttribute("data-entrada") !== "1") return;
    // El guion pegado a la entrada ya se encargó (lo normal): aquí no se repite nada.
    if ((window as unknown as { __enlaceEntrada?: number }).__enlaceEntrada) return;
    const el = raiz.current;
    const lockup = logo.current;
    if (!el || !lockup) return;

    let terminado = false;
    let viajando = false;

    const limpiar = () => {
      if (terminado) return;
      terminado = true;
      try { sessionStorage.setItem("el_entrada", "1"); } catch { /* sin almacenamiento: no pasa nada */ }
      html.removeAttribute("data-entrada");
    };

    const viajar = () => {
      if (terminado || viajando) return;
      viajando = true;
      const destino = document.querySelector<HTMLElement>("[data-logo-header]");
      const desde = lockup.getBoundingClientRect();
      const hasta = destino?.getBoundingClientRect();
      const fondo = el.querySelector<HTMLElement>(".entrada-fondo");
      const lema = el.querySelector<HTMLElement>(".entrada-lema");
      if (!hasta || hasta.width === 0 || !fondo) { limpiar(); return; }

      lema?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
      // Los colores del logo pasan de "sobre azul" a "sobre blanco" (transición en styles.css).
      lockup.removeAttribute("data-invertido");
      lockup.style.transformOrigin = "0 0";
      const mover = lockup.animate(
        [
          { transform: "translate(0px, 0px) scale(1)" },
          { transform: `translate(${hasta.left - desde.left}px, ${hasta.top - desde.top}px) scale(${hasta.width / desde.width})` },
        ],
        { duration: 950, delay: 120, easing: "cubic-bezier(0.65, 0, 0.2, 1)", fill: "forwards" },
      );
      fondo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 330, easing: "ease-out", fill: "forwards" });
      void mover.finished.then(limpiar, limpiar);
    };

    // Esperamos a que termine de armarse el logo (las animaciones "e-…" del CSS) y la dejamos respirar un momento.
    const armado = el.getAnimations({ subtree: true }).filter((a) => "animationName" in a && String((a as CSSAnimation).animationName).startsWith("e-"));
    let tiempo: number | undefined;
    void Promise.all(armado.map((a) => a.finished.catch(() => undefined))).then(() => { tiempo = window.setTimeout(viajar, 380); });

    const saltar = () => viajar();
    el.addEventListener("pointerdown", saltar);
    return () => { el.removeEventListener("pointerdown", saltar); window.clearTimeout(tiempo); };
  }, []);

  return (
    <div ref={raiz} className="entrada" aria-hidden="true">
      <div className="entrada-fondo" />
      <div className="entrada-centro">
        <LogoHorizontal refLogo={logo} invertido anillo className="entrada-logo" />
        <p className="entrada-lema">Conecta talento con oportunidades reales</p>
      </div>
      {/* Corre al llegar a este punto de la página, sin esperar al resto del JavaScript. */}
      {enPortada && <script dangerouslySetInnerHTML={{ __html: scriptViaje }} />}
    </div>
  );
}
