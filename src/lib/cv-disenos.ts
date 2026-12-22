/** Catálogo de diseños del CV (21 dic 2026). Los seis primeros ids existen desde noviembre: no cambiarlos, están guardados en los equipos y las cuentas. */
export type Grupo = "formal" | "actual" | "gerencia" | "inicio" | "operativo" | "creativo";
export type Bloque = "perfil" | "exp" | "edu" | "cursos" | "hab" | "insignias" | "idiomas" | "otros";

type Def = {
  id: string; t: string;
  /** Para qué tipo de puesto o empresa rinde mejor. */
  ideal: string;
  grupos: Grupo[];
  /** 1 = una sola columna (lectura más segura en portales y filtros). 2 = dos columnas. */
  col: 1 | 2;
  /** Letra del texto y de los títulos. */
  cuerpo: string; titulos: string;
  /** Color con el que se muestra en la galería. */
  color: string;
  /** Orden propio de las secciones (si no, el general). */
  orden?: Bloque[];
};

export const PLANTILLAS = [
  { id: "clasico", t: "Clásico", ideal: "Cualquier puesto y cualquier portal de empleo", grupos: ["formal"], col: 1, cuerpo: "sans", titulos: "sans", color: "marino" },
  { id: "corporativo", t: "Corporativo", ideal: "Bancos, seguros, contabilidad y oficinas", grupos: ["formal"], col: 1, cuerpo: "plex", titulos: "plex", color: "azul" },
  { id: "ejecutivo", t: "Ejecutivo", ideal: "Gerencias, jefaturas y supervisión", grupos: ["gerencia", "formal"], col: 1, cuerpo: "sans", titulos: "serif", color: "grafito" },
  { id: "elegante", t: "Elegante", ideal: "Legal, hotelería, protocolo y dirección", grupos: ["gerencia", "formal"], col: 1, cuerpo: "garamond", titulos: "garamond", color: "vino" },
  { id: "academico", t: "Académico", ideal: "Docencia, salud, investigación y sector público", grupos: ["formal"], col: 1, cuerpo: "serif", titulos: "serif", color: "negro" },
  { id: "minimal", t: "Minimal", ideal: "Tecnología, proyectos y empresas modernas", grupos: ["actual"], col: 1, cuerpo: "figtree", titulos: "figtree", color: "azul" },
  { id: "linea", t: "Línea de tiempo", ideal: "Trayectorias con crecimiento de un puesto a otro", grupos: ["actual"], col: 1, cuerpo: "figtree", titulos: "figtree", color: "turquesa" },
  { id: "impacto", t: "Impacto", ideal: "Ventas, mercadeo, call center y puestos con metas", grupos: ["actual", "creativo"], col: 1, cuerpo: "archivo", titulos: "archivo", color: "terracota" },
  { id: "primero", t: "Primer empleo", ideal: "Estudiantes, pasantes y quienes empiezan", grupos: ["inicio"], col: 1, cuerpo: "figtree", titulos: "figtree", color: "morado", orden: ["perfil", "edu", "cursos", "hab", "exp", "insignias", "idiomas", "otros"] },
  { id: "tecnico", t: "Técnico", ideal: "Zona franca, mantenimiento, almacén, choferes y seguridad", grupos: ["operativo"], col: 1, cuerpo: "plex", titulos: "plex", color: "marino", orden: ["perfil", "hab", "exp", "cursos", "edu", "insignias", "idiomas", "otros"] },
  { id: "compacto", t: "Compacto", ideal: "Mucha experiencia en una sola página", grupos: ["formal", "operativo"], col: 1, cuerpo: "sans", titulos: "sans", color: "verde" },
  { id: "moderno", t: "Moderno", ideal: "Atención al cliente, administración y turismo", grupos: ["actual"], col: 2, cuerpo: "figtree", titulos: "figtree", color: "marino" },
  { id: "nordico", t: "Nórdico", ideal: "Recursos humanos, administración y servicios", grupos: ["actual"], col: 2, cuerpo: "sans", titulos: "archivo", color: "verde" },
  { id: "suizo", t: "Suizo", ideal: "Arquitectura, ingeniería y consultoría", grupos: ["actual", "gerencia"], col: 2, cuerpo: "archivo", titulos: "archivo", color: "negro" },
  { id: "creativo", t: "Creativo", ideal: "Diseño, comunicación, eventos y redes", grupos: ["creativo"], col: 2, cuerpo: "figtree", titulos: "archivo", color: "morado" },
] as const satisfies readonly Def[];
export type Plantilla = (typeof PLANTILLAS)[number]["id"];
export const disenoDe = (id: string): Def & { id: Plantilla } => PLANTILLAS.find((p) => p.id === id) ?? PLANTILLAS[0];

export const GRUPOS: { id: Grupo; t: string }[] = [
  { id: "formal", t: "Formales" }, { id: "actual", t: "Modernos" }, { id: "gerencia", t: "Gerenciales" },
  { id: "inicio", t: "Primer empleo" }, { id: "operativo", t: "Técnicos y operativos" }, { id: "creativo", t: "Creativos" },
];

/** `c`: color principal (todos pasan 4.5:1 con blanco). `suave`: fondo claro. */
export const COLORES = [
  { id: "marino", t: "Azul marino", c: "#0a2f5c", suave: "#e9eff7" },
  { id: "azul", t: "Azul", c: "#1d57c4", suave: "#e8f0fe" },
  { id: "turquesa", t: "Turquesa", c: "#0b6470", suave: "#e2f2f3" },
  { id: "verde", t: "Verde", c: "#17603f", suave: "#e7f3ec" },
  { id: "vino", t: "Vino", c: "#7d1935", suave: "#f8eaee" },
  { id: "terracota", t: "Terracota", c: "#a83f1c", suave: "#fbece5" },
  { id: "morado", t: "Morado", c: "#5a2d91", suave: "#f1eaf9" },
  { id: "cafe", t: "Café", c: "#5d4030", suave: "#f3ede8" },
  { id: "grafito", t: "Grafito", c: "#2b3440", suave: "#eceff2" },
  { id: "negro", t: "Negro", c: "#15181d", suave: "#f0f1f3" },
] as const;
export type Color = (typeof COLORES)[number]["id"];
export const colorDe = (id: string) => COLORES.find((c) => c.id === id) ?? COLORES[0];

/** Letras: `css` para la pantalla; `ttf` es el nombre en public/cv-letras (se incrustan en el PDF); `pesos` disponibles. */
export const LETRAS: Record<string, { fam: string; css: string; ttf: string; pesos: number[]; word: string }> = {
  figtree: { fam: "Figtree", css: "Figtree, system-ui, sans-serif", ttf: "figtree", pesos: [400, 600, 700, 800], word: "Calibri" },
  sans: { fam: "CV Source Sans", css: "'CV Source Sans', 'Segoe UI', Arial, sans-serif", ttf: "source-sans-3", pesos: [400, 600, 700], word: "Calibri" },
  serif: { fam: "CV Source Serif", css: "'CV Source Serif', Georgia, serif", ttf: "source-serif-4", pesos: [400, 600, 700], word: "Cambria" },
  garamond: { fam: "CV Garamond", css: "'CV Garamond', Garamond, Georgia, serif", ttf: "eb-garamond", pesos: [400, 600, 700], word: "Garamond" },
  archivo: { fam: "CV Archivo", css: "'CV Archivo', 'Arial Narrow', Arial, sans-serif", ttf: "archivo", pesos: [400, 600, 700, 800], word: "Arial" },
  plex: { fam: "CV Plex", css: "'CV Plex', 'Segoe UI', Arial, sans-serif", ttf: "ibm-plex-sans", pesos: [400, 600, 700], word: "Calibri" },
  arimo: { fam: "CV Arimo", css: "'CV Arimo', Arial, Helvetica, sans-serif", ttf: "arimo", pesos: [400, 600, 700], word: "Arial" },
  gelasio: { fam: "CV Gelasio", css: "'CV Gelasio', Georgia, serif", ttf: "gelasio", pesos: [400, 600, 700], word: "Georgia" },
};

/** Elección de letra. «s» es la de siempre por defecto: ahora significa «la del diseño». */
export const FUENTES = [
  { id: "s", t: "La del diseño", letra: null },
  { id: "f", t: "Moderna", letra: "figtree" },
  { id: "a", t: "Tipo Arial", letra: "arimo" },
  { id: "e", t: "Con serifa", letra: "gelasio" },
] as const;
export type Fuente = (typeof FUENTES)[number]["id"];

export function letrasDe(plantilla: string, fuente: string) {
  const d = disenoDe(plantilla), propia = FUENTES.find((f) => f.id === fuente)?.letra;
  return { cuerpo: LETRAS[propia ?? d.cuerpo]!, titulos: LETRAS[propia ?? d.titulos]! };
}

const ORDEN: Bloque[] = ["perfil", "exp", "edu", "cursos", "hab", "insignias", "idiomas", "otros"];
export function ordenDe(plantilla: string, formacionPrimero?: boolean): Bloque[] {
  const o: Bloque[] = [...(disenoDe(plantilla).orden ?? ORDEN)];
  if (formacionPrimero && o.indexOf("exp") < o.indexOf("edu")) {
    const sin: Bloque[] = o.filter((b) => b !== "edu" && b !== "cursos");
    sin.splice(sin.indexOf("exp"), 0, "edu", "cursos");
    return sin;
  }
  return o;
}

export const TITULOS: Record<Bloque, string> = {
  perfil: "Perfil profesional", exp: "Experiencia laboral", edu: "Formación académica", cursos: "Cursos y certificaciones",
  hab: "Habilidades", insignias: "Habilidades verificadas", idiomas: "Idiomas", otros: "Información adicional",
};

const sinAcentos = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Sugiere tres diseños según lo que la persona ya escribió, con la razón. */
export function recomendar(cv: { puesto: string; experiencia: { puesto: string; empresa: string; logros: string }[] }): { ids: Plantilla[]; porque: string } | null {
  const exp = cv.experiencia.filter((e) => e.puesto.trim() || e.empresa.trim());
  const p = sinAcentos(cv.puesto);
  if (!p.trim() && !exp.length) return null;
  const es = (r: RegExp) => r.test(p);
  if (es(/gerent|director|\bjef[ea]|supervis|coordinador|encargad|\blider/)) return { ids: ["ejecutivo", "elegante", "suizo"], porque: "Buscas un puesto con equipo o área a cargo" };
  if (es(/disen|creativ|comunic|community|social media|audiovisual|fotograf|evento/)) return { ids: ["creativo", "impacto", "minimal"], porque: "Buscas un puesto creativo o de comunicación" };
  if (es(/chofer|conductor|mensajer|operari|tecnic|mecanic|electric|almacen|montacarg|seguridad|vigilan|mantenimiento|produccion|soldad|limpieza|conserje/)) return { ids: ["tecnico", "compacto", "clasico"], porque: "Buscas un puesto técnico u operativo" };
  if (es(/venta|vendedor|comercial|mercadeo|marketing|call|telemarket/)) return { ids: ["impacto", "moderno", "linea"], porque: "Buscas un puesto donde pesan los resultados" };
  if (es(/contab|contador|financ|banc|credito|audit|cajer|tesorer/)) return { ids: ["corporativo", "clasico", "compacto"], porque: "Buscas un puesto en finanzas o banca" };
  if (es(/docent|maestr|profesor|medic|enfermer|doctor|investig|bioanal|farmac|psicolog/)) return { ids: ["academico", "clasico", "elegante"], porque: "Buscas un puesto en educación o salud" };
  if (es(/abogad|legal|hotel|recepcion|protocol/)) return { ids: ["elegante", "nordico", "clasico"], porque: "Buscas un puesto de trato formal" };
  if (es(/program|desarroll|software|sistemas|datos|\bti\b|proyecto|analista/)) return { ids: ["minimal", "suizo", "linea"], porque: "Buscas un puesto de análisis, tecnología o proyectos" };
  if (!exp.length || es(/pasant|estudiante|primer empleo/)) return { ids: ["primero", "clasico", "minimal"], porque: "Todavía no tienes experiencia escrita" };
  return { ids: ["clasico", "nordico", "moderno"], porque: "Funcionan bien para tu tipo de puesto" };
}
