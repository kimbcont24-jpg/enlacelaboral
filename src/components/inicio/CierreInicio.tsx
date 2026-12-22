import { useRef } from "react";
import { Link } from "@tanstack/react-router";

import { AlertaForm } from "@/components/site/AlertaForm";
import { LOGO_BROCHE, LOGO_CABEZA, LOGO_CUERPO, LOGO_MALETIN, LOGO_VIEWBOX } from "@/components/site/logo-paths";
import { useVideoFondo } from "@/components/site/video-fondo";

const VIDEO = "/video/apreton-1280.mp4";

/**
 * Cierre del inicio: el hilo que unió la página llega aquí y sostiene el logo, sobre el video del apretón de manos.
 * Debajo, la alerta por correo; las redes siguen enseguida en la primera banda del pie (mismo azul), sin repetirlas.
 */
export function CierreInicio() {
  const video = useRef<HTMLVideoElement>(null);
  useVideoFondo(video, VIDEO);
  return (
    <section className="ini-cierre ini-osc" aria-labelledby="t-recibe">
      <div className="ini-escena" data-h="cierre">
        <div className="ini-video" aria-hidden="true"><video ref={video} muted loop playsInline preload="none" data-poster="/video/apreton-960.jpg" /></div>
        <svg className="ini-hilo" aria-hidden="true" />
        <div className="ini-c">
          <LogoColgado />
          <p className="ini-marca">Enlace <b>Laboral</b></p>
          <p className="ini-frase">Detrás de cada vacante hay una persona que necesita una oportunidad y una empresa que necesita a alguien bueno. Nosotros hacemos el enlace, gratis y sin discriminación.</p>
          <p className="ini-dale"><Link to="/vacantes" className="ini-boton">Ver empleos</Link><Link to="/empresas" className="ini-boton">Publicar una vacante</Link></p>
        </div>
      </div>
      <div className="ini-c">
        <h2 id="t-recibe" className="ini-h2">Recibe las vacantes nuevas</h2>
        <p className="mt-2 text-[#d9e6fb]">Varias veces por semana, en tu correo: solo las de tu área y tu provincia. Gratis y sin cuenta.</p>
        <div className="ini-alerta"><AlertaForm compacta /></div>
      </div>
    </section>
  );
}

/** El logo, trazado por el hilo: dos máscaras lo destapan siguiendo el maletín y la persona. Sin movimiento se ve completo. */
function LogoColgado() {
  return (
    <div className="ini-pende" data-hilo="pende">
      <svg viewBox={LOGO_VIEWBOX} aria-hidden="true">
        <defs>
          <mask id="ini-mm" maskUnits="userSpaceOnUse" x="150" y="220" width="730" height="590"><g fill="none" stroke="#fff" strokeWidth="96" className="traza"><path pathLength="1" d="M604 283H570Q556 283 556 300V353.500H440Q379.500 353.500 379.500 414" /><path pathLength="1" d="M590 283H624Q638 283 638 300V353.500H764Q814 353.500 814 404V691Q814 741 764 741H430Q379.500 741 379.500 691V508" /></g></mask>
          <mask id="ini-mp" maskUnits="userSpaceOnUse" x="150" y="220" width="730" height="590"><g fill="none" stroke="#fff" strokeWidth="96" className="traza"><path pathLength="1" d="M436 640Q518 630 518 547Q518 465 436 465H292Q210 465 210 547Q210 630 323 632" /></g><circle cx="269" cy="334" r="84" fill="#fff" className="cab" /></mask>
        </defs>
        <g mask="url(#ini-mm)" fill="#8ec1ff"><path d={LOGO_MALETIN} /><path d={LOGO_BROCHE} /></g>
        <g mask="url(#ini-mp)" fill="#fff"><path d={LOGO_CABEZA} /><path d={LOGO_CUERPO} /></g>
      </svg>
    </div>
  );
}
