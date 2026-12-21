import { Link } from "@tanstack/react-router";

const enlace = "font-semibold text-primary underline";

/** Texto que exige Google AdSense (cookies de publicidad y cómo desactivarlas). Se usa aquí y en /privacidad. */
export function AnunciosGoogle() {
  return (
    <>
      <p>Para mantener Enlace Laboral gratis, mostramos anuncios de <strong>Google AdSense</strong> en algunas páginas: el blog, los listados de vacantes, las herramientas, los recursos y el radar de salarios. <strong>Nunca</strong> salen dentro del formulario para aplicar, en la ficha de una vacante ni en tu panel.</p>
      <p>Los proveedores externos, incluido Google, usan cookies para mostrar anuncios según las visitas que haces a este sitio y a otros sitios de internet. Con las cookies de publicidad, Google y sus socios pueden mostrarte anuncios basados en tus visitas a Enlace Laboral o a otras páginas.</p>
      <p>También pueden aparecer anuncios de otros proveedores y redes publicitarias que trabajan con Google; ellos también pueden usar cookies. La lista está en la <a href={"https://support.google.com/admanager/answer/94149"} target="_blank" rel="noopener noreferrer" className={enlace}>página de proveedores de Google</a>.</p>
      <ul className="space-y-2">
        <li className="rounded-xl border border-border bg-surface p-3"><strong>Desactivar los anuncios personalizados de Google:</strong> <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" className={enlace}>Configuración de anuncios de Google</a>.</li>
        <li className="rounded-xl border border-border bg-surface p-3"><strong>Desactivar las cookies de otros proveedores:</strong> <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className={enlace}>aboutads.info/choices</a>. También puedes visitar el sitio de cada proveedor.</li>
        <li className="rounded-xl border border-border bg-surface p-3"><strong>Cómo usa Google estos datos:</strong> <a href="https://policies.google.com/technologies/partner-sites?hl=es" target="_blank" rel="noopener noreferrer" className={enlace}>policies.google.com/technologies/partner-sites</a>.</li>
      </ul>
      <p><strong>Los anuncios no reciben tu CV, tu aplicación, tu nombre ni tu contacto.</strong> Lo que guardas en Enlace Laboral sigue las reglas de la <Link to="/privacidad" className={enlace}>política de privacidad</Link>.</p>
      <p>Si nos visitas desde Europa, el Reino Unido o Suiza, Google te pedirá permiso antes de usar cookies de publicidad.</p>
      <p>Un anuncio no es una vacante ni una recomendación de Enlace Laboral. Si un anuncio te pide dinero para darte un empleo, no pagues y <Link to="/contacto" className={enlace}>avísanos</Link>.</p>
    </>
  );
}

