import type { ComponentType, CSSProperties } from "react";
import type { LinkProps } from "@tanstack/react-router";
import { VITRINA_ACTIVA } from "@/lib/vitrina-flag";
import { Building2, CalendarDays, Code2, House, Languages,
  Accessibility, Activity, Award, BadgeCheck, Calculator, ChartColumn, Compass, Crown, Factory,
  GraduationCap, IdCard, Layers, Lightbulb, Map, MessagesSquare, Newspaper, Palmtree, Sparkles, Stethoscope, Users, UserSearch, Wallet, Handshake, Store } from "lucide-react";

/**
 * Menú «Más» del sitio: una sola lista para computadora (Header) y celular (MenuMovil),
 * así lo nuevo sale en los dos a la vez (19 dic 2026).
 *
 * Cuatro grupos:
 * - Secciones Enlace: las secciones por sector y por nivel del puesto (Turismo, Industria, Salud,
 *   Primer Empleo, Mandos Medios, Directivos). Cada una con su color e ícono.
 * - Busca · Calcula · Aprende (orden del 29 nov 2026).
 *
 * El pie de página también toma de aquí las Secciones Enlace (22 dic 2026): una sección nueva sale sola en los tres.
 */
export type Ruta = NonNullable<LinkProps["to"]>;
export type Icono = ComponentType<{ className?: string; style?: CSSProperties }>;
export type OpcionMenu = {
  to: Ruta; label: string; corto?: string; icono: Icono; linea?: string; color?: string; fondo?: string; nuevo?: boolean;
  /** Cómo se llama en el pie de página, si «corto» no dice de qué empleos se trata («Directo» → «Con familias»). */
  pie?: string;
  /** En el pie va en la columna «Empresas» y no en «Empleos por sector y nivel». */
  pieEmpresas?: boolean;
};
export type GrupoMenu = { id: string; titulo: string; linea: string; color: string; fondo: string; icono: Icono; opciones: OpcionMenu[] };

export const SECCIONES_ENLACE: GrupoMenu = {
  id: "secciones", titulo: "Secciones Enlace", linea: "Por sector y por nivel del puesto", color: "#0a2f5c", fondo: "rgb(10 47 92 / .09)", icono: Sparkles,
  opciones: [
    { to: "/turismo", label: "Enlace Turismo", corto: "Turismo", linea: "Hoteles y resorts", icono: Palmtree, color: "#0b8f8a", fondo: "rgb(11 143 138 / .12)" },
    { to: "/industria", label: "Enlace Industria", corto: "Industria", pie: "Zonas francas", linea: "Zonas francas y fábricas", icono: Factory, color: "#d9630f", fondo: "rgb(217 99 15 / .12)" },
    { to: "/salud", label: "Enlace Salud", corto: "Salud", linea: "Clínicas y hospitales", icono: Stethoscope, color: "#d6336c", fondo: "rgb(214 51 108 / .11)" },
    { to: "/bilingue", label: "Enlace Bilingüe", corto: "Bilingüe", linea: "Call centers, remoto e idiomas", icono: Languages, color: "#2b59ff", fondo: "rgb(43 89 255 / .11)", nuevo: true },
    { to: "/tech", label: "Enlace Tech", corto: "Tech", linea: "Desarrollo, datos y soporte TI", icono: Code2, color: "#16a34a", fondo: "rgb(22 163 74 / .12)", nuevo: true },
    { to: "/remoto", label: "Enlace Remoto", corto: "Remoto", pie: "Desde casa", linea: "Trabajo desde casa, sin estafas", icono: House, color: "#1d64d8", fondo: "rgb(29 100 216 / .1)", nuevo: true },
    { to: "/directo", label: "Enlace Directo", corto: "Directo", pie: "Con familias", linea: "Familias y particulares, trato directo", icono: Handshake, color: "#b45309", fondo: "rgb(255 216 77 / .3)", nuevo: true },
    ...(VITRINA_ACTIVA ? [{ to: "/emprende" as const, label: "Enlace Emprende", corto: "Emprende", pie: "Proveedores para empresas", pieEmpresas: true, linea: "Proveedores para empresas", icono: Store, color: "#0a1045", fondo: "rgb(255 183 43 / .25)", nuevo: true }] : []),
    { to: "/consultoras", label: "Enlace Consultoras", corto: "Consultoras", pie: "Consultoras de reclutamiento", pieEmpresas: true, linea: "Quienes reclutan para empresas", icono: UserSearch, color: "#6d3fd1", fondo: "rgb(109 63 209 / .12)", nuevo: true },
    { to: "/gestion-humana", label: "Enlace Gestión Humana", corto: "Gestión Humana", linea: "Reclutamiento y nómina", icono: IdCard, color: "#8e2aa0", fondo: "rgb(142 42 160 / .12)", nuevo: true },
    { to: "/primer-empleo", label: "Enlace Primer Empleo", corto: "Primer Empleo", pie: "Primer empleo", linea: "Sin experiencia y pasantías", icono: GraduationCap, color: "#15803d", fondo: "rgb(21 128 61 / .12)" },
    { to: "/mandos-medios", label: "Enlace Mandos Medios", corto: "Mandos Medios", pie: "Supervisión y gerencia", linea: "Gerentes y supervisores", icono: Users, color: "#7c3aed", fondo: "rgb(124 58 237 / .11)" },
    { to: "/directivos", label: "Enlace Directivos", corto: "Directivos", linea: "Alta dirección", icono: Crown, color: "#a77800", fondo: "rgb(201 150 20 / .16)" },
  ],
};

export const GRUPOS_MAS: GrupoMenu[] = [
  {
    id: "busca", titulo: "Busca", linea: "Otras formas de encontrar empleo", color: "#1d6ff2", fondo: "rgb(29 111 242 / .1)", icono: Compass,
    opciones: [
      { to: "/pulso", label: "El Pulso del empleo", icono: Activity, nuevo: true },
      { to: "/descubrir", label: "Descubrir deslizando", icono: Layers },
      { to: "/explorar", label: "Mapa del empleo", icono: Map },
      { to: "/empleo-para-todos", label: "Empleo para todos", icono: Accessibility },
      { to: "/empresas-claras", label: "Empresas con vacantes claras", icono: BadgeCheck },
    ],
  },
  {
    id: "calcula", titulo: "Calcula", linea: "Salarios, datos y calculadoras", color: "#7c5cff", fondo: "rgb(124 92 255 / .1)", icono: Calculator,
    opciones: [
      { to: "/salarios", label: "Salarios", icono: Wallet },
      { to: "/observatorio", label: "Observatorio laboral", icono: ChartColumn },
      { to: "/herramientas", label: "Calculadoras y herramientas", icono: Calculator },
    ],
  },
  {
    id: "aprende", titulo: "Aprende", linea: "Entrevistas, consejos y blog", color: "#c98a00", fondo: "rgb(255 201 60 / .18)", icono: Lightbulb,
    opciones: [
      { to: "/entrevista", label: "Prepárate para tu entrevista", icono: MessagesSquare },
      { to: "/recursos", label: "Consejos", icono: Lightbulb },
      { to: "/blog", label: "Blog", icono: Newspaper },
      { to: "/insignias", label: "Insignias", icono: Award },
    ],
  },
];

/** Estaban en el menú principal hasta el 24 dic 2026. En computadora abren el panel «Más»; el celular ya las muestra sueltas (MenuMovil). */
export const DEL_MENU: OpcionMenu[] = [
  { to: "/empresas-contratando", label: "Empresas contratando", icono: Building2 },
  { to: "/jornadas", label: "Ferias de empleo", icono: CalendarDays },
  { to: "/alianzas", label: "Alianzas", icono: Handshake },
];

/** Para marcar «Más» como activo cuando la persona está en una de sus páginas. */
export const RUTAS_MAS: string[] = [SECCIONES_ENLACE, ...GRUPOS_MAS].flatMap((g) => g.opciones.map((o) => o.to as string)).concat(DEL_MENU.map((o) => o.to as string), "/banco-de-talento");
