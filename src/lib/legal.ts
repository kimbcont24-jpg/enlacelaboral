import { Cookie, HeartHandshake, LifeBuoy, ReceiptText, ScrollText, ShieldAlert, ShieldCheck, type LucideIcon } from "lucide-react";
import { ADSENSE_CONECTADO } from "@/lib/anuncios";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { PLUS_ACTIVO } from "@/lib/plus-flag";

export type RutaLegal = "/terminos" | "/privacidad" | "/cookies" | "/reembolsos" | "/seguridad" | "/nosotros" | "/contacto";

/** Fuera de los menús mientras no se cobre nada; quien prueba Plus la abre con su enlace. */
export const REEMBOLSOS: { to: RutaLegal; t: string; d: string; I: LucideIcon } = { to: "/reembolsos", t: "Pagos y reembolsos", d: "Cuándo pagas y cuándo te devolvemos tu dinero.", I: ReceiptText };

/** Todas las páginas de confianza. Se usan en el centro legal, al final de cada página y en el pie. */
export const PAGINAS_LEGALES: { to: RutaLegal; t: string; d: string; I: LucideIcon }[] = [
  { to: "/seguridad", t: "Empleo seguro", d: "Cómo reconocer una estafa y qué hacer si te pasa.", I: ShieldAlert },
  { to: "/terminos", t: "Términos y condiciones", d: "Las reglas para candidatos y empresas.", I: ScrollText },
  { to: "/privacidad", t: "Privacidad", d: "Qué datos guardamos, quién los ve y tus derechos.", I: ShieldCheck },
  { to: "/cookies", t: "Cookies", d: ADSENSE_CONECTADO ? "Qué guarda tu navegador y cómo manejar los anuncios." : "Sin publicidad ni rastreo. Qué guarda tu navegador.", I: Cookie },
  ...(PAGOS_ACTIVOS || PLUS_ACTIVO ? [REEMBOLSOS] : []),
  { to: "/nosotros", t: "Quiénes somos", d: "Qué es Enlace Laboral y en qué creemos.", I: HeartHandshake },
  { to: "/contacto", t: "Contacto y ayuda", d: "Preguntas frecuentes, mensajes y reportes.", I: LifeBuoy },
];

