import { useEffect, useState } from "react";
import { contenidoInicial, contenidoSitio, type CLAVES_TEXTOS, type ContenidoSitio } from "@/lib/contenido-sitio";

export const textosEditables = {
  hero_badge: { etiqueta: "Portada · etiqueta superior", valor: "Tu próximo paso comienza aquí" },
  hero_titulo: { etiqueta: "Portada · título", valor: "Encuentra empleo en República Dominicana" },
  hero_subtitulo: { etiqueta: "Portada · subtítulo", valor: "Vacantes reales de empresas e instituciones de todo el país, en un solo lugar. Aplicar es gratis y sin crear cuenta." },
  especialista_cita: { etiqueta: "Consejo del especialista · cita", valor: "Lee bien los requisitos indispensables y aplica si cumples la mayoría. Muchas empresas valoran la actitud y las ganas de aprender." },
  especialista_firma: { etiqueta: "Consejo del especialista · firma", valor: "Equipo Enlace Laboral" },
  reclutadores_titulo: { etiqueta: "Bloque reclutadores · título", valor: "¿Buscas talento?" },
  reclutadores_texto: { etiqueta: "Bloque reclutadores · texto", valor: "Publicar vacantes es gratis. Escríbenos y publicamos tu vacante para que llegue a más personas." },
  pago_datos: { etiqueta: "Servicios de CV · datos para pagar (banco, tipo y número de cuenta, titular)", valor: "" },
  pago_whatsapp: { etiqueta: "Servicios de CV · WhatsApp para enviar el comprobante (solo números, con 1809…)", valor: "" },
} as const;

export type ClaveTexto = keyof typeof textosEditables;
// Si se agrega un texto aquí, también va en CLAVES_TEXTOS (lib/contenido-sitio.ts): si falta, esta línea no compila.
const _listaCompleta: [ClaveTexto] extends [(typeof CLAVES_TEXTOS)[number]] ? true : never = true;
void _listaCompleta;
type Mapa = Record<ClaveTexto, string>;

const base = Object.fromEntries(Object.entries(textosEditables).map(([k, v]) => [k, v.valor])) as Mapa;

const aTextos = (c: ContenidoSitio | null): Mapa => {
  if (!c) return base;
  const nuevo = { ...base };
  for (const [clave, valor] of Object.entries(c)) if (clave in nuevo && valor.trim()) nuevo[clave as ClaveTexto] = valor;
  return nuevo;
};

/** Textos editables. Empiezan con lo que vino en la página (sin parpadeo) y se confirman con la base. */
export function useContenido(): Mapa {
  const [textos, setTextos] = useState<Mapa>(() => aTextos(contenidoInicial()));
  useEffect(() => {
    let vivo = true;
    void contenidoSitio().then((c) => { if (vivo) setTextos((antes) => { const n = aTextos(c); return JSON.stringify(n) === JSON.stringify(antes) ? antes : n; }); }, () => undefined);
    return () => { vivo = false; };
  }, []);
  return textos;
}

export const textosPorDefecto = base;
