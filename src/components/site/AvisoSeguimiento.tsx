import { useEffect } from "react";
import { toast } from "sonner";

import { diasDesde, pendienteDePregunta } from "@/lib/postulaciones";

const CLAVE = "enlace-seguimiento-aviso";
const CADA_DIAS = 3;

/**
 * Aviso suave, sin correo: si la persona aplicó hace 7 días o más y no nos ha dicho cómo le fue,
 * se lo preguntamos una vez cada 3 días mientras navega. No sale en el panel, el admin ni en «Mi búsqueda».
 */
export function AvisoSeguimiento() {
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        if (/^\/(admin|panel|auth|guardadas|baja|consegui-empleo|insignias\/prueba)/.test(location.pathname)) return;
        const visto = localStorage.getItem(CLAVE);
        if (visto && diasDesde(visto) < CADA_DIAS) return;
        const p = pendienteDePregunta();
        if (!p) return;
        localStorage.setItem(CLAVE, new Date().toISOString());
        toast(`Hace ${diasDesde(p.fecha)} días aplicaste a «${p.titulo}». ¿Cómo te fue?`, {
          duration: 12000,
          action: { label: "Responder", onClick: () => { location.href = "/guardadas?ver=postulaciones"; } },
        });
      } catch { /* sin almacenamiento */ }
    }, 7000);
    return () => window.clearTimeout(t);
  }, []);
  return null;
}
