/**
 * Avisos a reclutadores (9 dic 2026): textos listos para avisar a quien publicó una vacante en LinkedIn
 * que la compartimos en Enlace Laboral. LinkedIn no permite que un robot comente o escriba: Kim copia
 * y pega con un toque. Por eso hay varias versiones de cada texto (nunca el mismo comentario en todas partes).
 */
import { SITIO } from "@/lib/vacantes";

export type CanalAviso = "comentario" | "mensaje" | "conexion" | "seguimiento";

export type VacAviso = { id: string; t: string; p: string | null; e: string; vi: number; ap: number };
export type CuentaAviso = { id: string; n: string; ver: boolean; rec: boolean; at: string; nueva: boolean; publico: boolean } | null;
export type Aviso = {
  id: string; codigo: string; autor: string; url: string | null; post: string | null; empresa: string | null;
  dia: string; estado: "pendiente" | "comentado" | "mensaje" | "descartado"; canales: string[];
  avisado: string | null; seguimiento: string | null; siguio: boolean; notas: string | null; creado: string;
  vacantes: VacAviso[]; ev: Partial<Record<"vista" | "vacante" | "seguir" | "publicar" | "reclamar" | "retirar", number>>;
  cuenta: CuentaAviso;
};

export const LINKEDIN_PAGINA = "https://www.linkedin.com/company/enlacelaboralrd";
export const META_DIARIA = 15;

const confidencial = (e: string | null) => !e || /confidencial/i.test(e);
const RX_EMPRESA = /[&()]|S\.?R\.?L|\b(grupo|rrhh|empleos?|talents?|solutions|staff|industrias?|publicidad|construcci[oó]n|hotels?|banco|farma)\b/i;
const clave = (t: string | null) => (t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** ¿El autor parece una empresa y no una persona? */
export const esEmpresa = (a: Pick<Aviso, "autor" | "empresa">) => {
  const t = a.autor.trim();
  return t.split(/\s+/).length === 1 || RX_EMPRESA.test(t) || (!!a.empresa && clave(a.empresa) === clave(t));
};
/** Cómo saludar: primer nombre si es persona; nombre completo si es una empresa. */
export function nombreDe(a: Pick<Aviso, "autor" | "empresa">): string {
  const limpio = a.autor.replace(/^(lic|licda|ing|dra?)\.?\s+/i, "").trim();
  if (esEmpresa(a)) return limpio;
  const p = limpio.split(/\s+/)[0]!;
  return p.length <= 2 ? limpio : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
}

/** Enlace corto para el comentario: enlacelaboralrd.com/e/<codigo> → su vacante (cuenta el clic). */
export const enlaceVacante = (a: Aviso) => `${SITIO}/e/${a.codigo}`;
export const enlacePagina = (a: Aviso) => `${SITIO}/tu-vacante/${a.codigo}`;

/** Dónde abrir LinkedIn para cada canal. */
export function destino(a: Aviso, canal: CanalAviso): string {
  if (canal === "comentario" && a.post) return a.post;
  const u = (a.url ?? "").replace(/\/+$/, "");
  if (!u) return `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(a.autor)}`;
  if (canal === "comentario") return /\/company\//.test(u) ? `${u}/posts/` : `${u}/recent-activity/all/`;
  return `${u}/`;
}

function puesto(a: Aviso): string {
  const abiertas = a.vacantes.filter((v) => v.e === "publicada");
  const lista = abiertas.length ? abiertas : a.vacantes;
  if (lista.length === 0) return "la vacante";
  if (lista.length === 1) return lista[0]!.t;
  return `${lista[0]!.t} (y ${lista.length - 1} más)`;
}
const vistas = (a: Aviso) => a.vacantes.reduce((s, v) => s + (v.vi || 0), 0);
const conEmpresa = (a: Aviso, antes = " de ") => (confidencial(a.empresa) || esEmpresa(a) ? "" : `${antes}${a.empresa}`);

/** Versiones de cada texto. `n` elige la versión (se rota con «Otra versión»). */
export function textos(a: Aviso, canal: CanalAviso): string[] {
  const nom = nombreDe(a);
  const pu = puesto(a);
  const lv = enlaceVacante(a);
  const lp = enlacePagina(a);
  const vi = vistas(a);
  if (canal === "comentario") {
    return [
      `¡Gracias por compartir, ${nom}! 🙌 Para que llegue a más talento, también publicamos la vacante de ${pu} en Enlace Laboral, con los datos para aplicar: ${lv}`,
      `Excelente oportunidad${conEmpresa(a, " en ")}. Ya está en Enlace Laboral para quienes buscan empleo en RD: ${lv} ✅`,
      `La compartimos en Enlace Laboral para que más personas la vean y apliquen directo: ${lv} ¡Éxitos con el proceso, ${nom}!`,
      `📌 Esta vacante de ${pu} también está en Enlace Laboral, lista para aplicar: ${lv} ¡Gracias por publicarla, ${nom}!`,
      `Buena oportunidad para quien busca empleo 👏 La subimos a Enlace Laboral para que llegue a más candidatos: ${lv}`,
    ];
  }
  if (canal === "mensaje") {
    const emp = confidencial(a.empresa) || esEmpresa(a) ? "tu empresa" : a.empresa;
    return [
      `Hola, ${nom}. Te escribo de Enlace Laboral RD, una plataforma de empleo dominicana. Vimos tu publicación de ${pu} y la compartimos gratis para que llegue a más candidatos.\n\nAquí puedes verla y ver cuántas personas la han visto: ${lp}\n\nSi te sirve, puedes publicar tus próximas vacantes directo (es gratis) y reclamar el perfil de ${emp} para manejarlo tú. Y si prefieres que la retiremos, solo avísanos. ¡Éxitos con el proceso!`,
      `¡Hola, ${nom}! Gracias por compartir la vacante de ${pu}. La publicamos en Enlace Laboral RD para darle más alcance, sin costo para ti.\n\nTe dejo tu enlace, con las visitas que va teniendo: ${lp}\n\nDesde ahí puedes publicar gratis tus próximas vacantes y recibir a quien aplica en tu propio panel. Si prefieres que no la tengamos, nos dices y la quitamos. ¡Un abrazo!`,
    ];
  }
  if (canal === "conexion") {
    const corto = (t: string) => (t.length > 200 ? `${t.slice(0, 197).trimEnd()}…` : t);
    const p = pu.length > 45 ? "tu vacante" : `tu vacante de ${pu}`;
    return [
      corto(`Hola, ${nom}. Compartimos ${p} en Enlace Laboral RD para que llegue a más talento. Me encantaría conectar y apoyarte en tus próximos procesos.`),
      corto(`¡Hola, ${nom}! Publicamos ${p} en Enlace Laboral RD, gratis, para darle más alcance. Conectemos para seguir apoyando tus procesos de reclutamiento.`),
    ];
  }
  return [
    `Hola, ${nom}. ¡Buenas noticias! ${vi > 0 ? `Tu vacante de ${pu} ya lleva ${vi.toLocaleString("es-DO")} ${vi === 1 ? "visita" : "visitas"} en Enlace Laboral 🙌` : `Tu vacante de ${pu} sigue activa en Enlace Laboral.`}\n\nSi tienes otra vacante, puedes publicarla directo, gratis, y recibir a quien aplica en tu panel: ${lp}\n\nTambién puedes seguirnos en LinkedIn para ver el mercado laboral de RD: ${LINKEDIN_PAGINA}`,
    `¡Hola, ${nom}! Paso a contarte cómo va ${pu} en Enlace Laboral: ${vi > 0 ? `${vi.toLocaleString("es-DO")} ${vi === 1 ? "persona la ha visto" : "personas la han visto"}.` : "ya está llegando a candidatos."}\n\nCuando quieras, publica tus próximas vacantes directo y gratis aquí: ${lp}. ¡Seguimos a la orden!`,
  ];
}

/** Versión que toca por defecto (estable por aviso, así dos avisos seguidos no llevan el mismo texto). */
export function versionInicial(a: Aviso): number {
  let h = 0;
  for (const c of a.codigo) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** Resultado del aviso para el embudo. */
export function logros(a: Aviso) {
  return {
    vio: (a.ev.vista ?? 0) > 0 || (a.ev.vacante ?? 0) > 0,
    toco: (a.ev.seguir ?? 0) + (a.ev.publicar ?? 0) + (a.ev.reclamar ?? 0) > 0,
    siguio: a.siguio || (a.ev.seguir ?? 0) > 0,
    cuenta: !!a.cuenta?.nueva,
    publico: !!a.cuenta?.publico,
    reclamo: !!a.cuenta?.rec,
  };
}
