import { provinciaBien } from "@/lib/data";
import { fechaLimite } from "@/lib/claridad";
import { leerPreguntas, type Pregunta } from "@/lib/preguntas";
import { useQuery, type QueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { todasLasFilas } from "@/lib/paginar";
import { salarioDelTexto } from "@/lib/radar-salarial";

/** Centro de contenido (generador de piezas para Instagram). Se abre con la vacante ya cargada. */
export const CENTRO_CONTENIDO = "https://claude.ai/artifact/UmhZSbiFjeTqkxTC9mpRK6";
export function enlacePieza(job: Pick<Vacante, "titulo" | "empresa" | "provincia" | "modalidad" | "tipo" | "salarioMin" | "salarioMax" | "requisitos">): string {
  const datos = { t: job.titulo, e: job.empresa, p: job.provincia, m: job.modalidad, j: job.tipo, a: job.salarioMin || 0, b: job.salarioMax || 0, r: job.requisitos[0] ?? "" };
  const bytes = new TextEncoder().encode(JSON.stringify(datos));
  const b64 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${CENTRO_CONTENIDO}#p.${b64}`;
}

export type Vacante = {
  id: string;
  titulo: string;
  empresa: string;
  provincia: string;
  modalidad: string;
  tipo: string;
  experiencia: string;
  area: string;
  salarioMin: number;
  salarioMax: number | null;
  salario: string;
  descripcion: string;
  requisitos: string[];
  fuente: string;
  fuenteUrl: string;
  aplicar: string;
  publicado: string;
  creado: string;
  /** Última vez que se comprobó que sigue abierta (al publicarla, renovarla o con «Sigue abierta» del admin). */
  verificada: string;
  estado: string;
  categorias: string[];
  destacada: boolean;
  /** Hasta cuándo sale destacada (ISO). Vacío si no está destacada. */
  destacadaHasta?: string;
  redes?: boolean;
  imagen?: string;
  preguntas?: Pregunta[];
  /** Solo en vacantes confidenciales: lo que se puede mostrar sin revelar la empresa. */
  confidencial?: { sector: string; tamano: string; verificada: boolean };
  /** La publica una familia o persona, no una empresa (Enlace Directo). La empresa queda «Empresa no indicada». */
  particular?: boolean;
  /** La publica una persona que recluta por su cuenta, desde su perfil de LinkedIn. Nunca se muestra su nombre. */
  reclutador?: boolean;
  /** Consultora o firma de reclutamiento que la publica (para sí o para un cliente). Tiene su perfil en /empresa/<slug>. */
  recluta?: string;
};

export type VacanteRow = {
  id: string;
  titulo: string;
  area: string;
  provincia: string;
  modalidad: string;
  tipo: string;
  experiencia: string;
  salario_min: number;
  salario_max: number | null;
  descripcion: string;
  requisitos: string[] | null;
  etiquetas: string[] | null;
  estado: string;
  created_at: string;
  verificada_at?: string | null;
  destacada?: boolean | null;
  destacada_hasta?: string | null;
  preguntas?: unknown;
};

export const SELECT = "id,titulo,area,provincia,modalidad,tipo,experiencia,salario_min,salario_max,descripcion,requisitos,etiquetas,estado,created_at,verificada_at,destacada,destacada_hasta,preguntas";

// ── Lista liviana (19 dic 2026) ──────────────────────────────────────────────────────────────────
// La lista de vacantes abiertas viaja sin lo que el sitio no usa: etiquetas internas (m:hoja, m:crm…),
// campos vacíos y valores que son siempre iguales («publicada», sin destacar, sin salario en ficha).
// `aligerar` la prepara en el servidor y `completar` la deja igual que antes al llegar al navegador.
// Una fila completa (de la base o del respaldo) pasa por `completar` sin cambiar.
const ETIQUETA_INTERNA = /^m:(hoja|crm|consultora|telefono):/;
export type FilaLiviana = Partial<VacanteRow> & Pick<VacanteRow, "id" | "titulo">;

/**
 * Fuente que ve el público: si la vacante salió del perfil personal de alguien en LinkedIn (/in/…), no se dice su nombre;
 * el enlace sí lleva a su perfil. El nombre completo solo lo ven la base y el panel (avisos a reclutadores).
 */
export const fuentePublica = (fuente: string, url: string) => (/linkedin\.com\/in\//i.test(url) && /linkedin/i.test(fuente) ? "Perfil de LinkedIn de quien recluta" : fuente);
/** true solo si la propia empresa la puso en Enlace (con su cuenta o por el formulario). Las demás las comparte Enlace: nunca decir que «la empresa publicó». */
export const deLaEmpresa = (job: Pick<Vacante, "fuente">) => job.fuente === "Publicada por la empresa";
const sinAutor = (v: Vacante): Vacante => ({ ...v, fuente: fuentePublica(v.fuente, v.fuenteUrl) });

export function aligerar(f: VacanteRow): FilaLiviana {
  const o: Record<string, unknown> = { ...f };
  if (f.etiquetas) {
    const url = f.etiquetas.find((e) => e.startsWith("m:fuente_url:"))?.slice(13) ?? "";
    o["etiquetas"] = f.etiquetas.filter((e) => !ETIQUETA_INTERNA.test(e)).map((e) => (e.startsWith("m:fuente:") ? `m:fuente:${fuentePublica(e.slice(9), url)}` : e));
  }
  // La fecha de verificación solo cuenta cuando es posterior a la de publicación (ver rowToVacante).
  if (!f.verificada_at || f.verificada_at <= f.created_at) delete o["verificada_at"];
  if (f.estado === "publicada") delete o["estado"];
  if (!f.destacada) { delete o["destacada"]; delete o["destacada_hasta"]; }
  if (f.salario_min === 0) delete o["salario_min"];
  // Solo se quitan los vacíos de los campos que `completar` devuelve tal cual estaban (null).
  for (const k of ["salario_max", "requisitos", "etiquetas", "preguntas", "destacada_hasta"]) if (o[k] === null) delete o[k];
  return o as FilaLiviana;
}

export const completar = (f: FilaLiviana): VacanteRow => ({
  salario_min: 0, salario_max: null, requisitos: null, etiquetas: null, estado: "publicada",
  verificada_at: null, destacada: false, destacada_hasta: null, preguntas: null, ...f,
} as VacanteRow);

/** Cuánto se considera reciente la lista en el navegador: igual que la copia de la CDN (antes 30 s: se volvía a bajar al cambiar de página). */
export const LISTA_FRESCA_MS = 5 * 60_000;

/** Las empresas sin nombre («… (confidencial)», «Confidencial», «Empresa») se guardan todas igual. */
const SIN_NOMBRE = /^(…|\.\.\.)|^\s*(empresa\s+)?confidencial\s*$|\(confidencial\)\s*$|^\s*(tu|mi|nombre de (la|tu))\s+empresa\s*$|^\s*(una\s+)?((importante|reconocida|prestigiosa|gran)\s+)?(empresa|compa[ñn][ií]a)\s*$/i;
/**
 * «Empresa (vía Macros Consulting)»: una consultora publica sin decir el cliente. No es una empresa real:
 * se trata como confidencial y se conserva la consultora. Antes todas caían en el mismo perfil /empresa/empresa.
 */
const VIA_SIN_CLIENTE = /^\s*(una\s+)?((importante|reconocida|prestigiosa|gran)\s+)?(empresa|compa[ñn][ií]a|cliente)\s*\(\s*v[ií]a\s+([^)]+?)\s*\)\s*$/i;
/** «Familia (confidencial)», «Hogar particular (confidencial)», «Casa de familia»…: quien publica es un particular (Enlace Directo). */
export const PARTICULAR = /^\s*(familia|casa de familia|hogar|particular|persona particular)( particular| familiar)?\s*(\(|$)/i;

/**
 * Vacante de una consultora (etiqueta m:recluta). Con «(vía X)» se conserva el cliente o su descripción;
 * «Empresa cliente de X» queda confidencial; y si el nombre es el de la consultora, se usa siempre el mismo
 * («ACERH DOMINICANA», «ACERH Group» → «ACERH») para que todas caigan en un solo perfil.
 */
const empresaConRecluta = (e: string | undefined, recluta: string | undefined) => {
  if (!recluta || !e) return empresaDe(e);
  if (/\(\s*v[ií]a\s/i.test(e)) return empresaDe(e);
  if (/\bcliente\b/i.test(e)) return `Empresa confidencial (vía ${recluta})`;
  return recluta;
};

export const empresaDe = (e?: string) => {
  if (!e || SIN_NOMBRE.test(e.trim())) return "Empresa no indicada";
  const via = e.match(VIA_SIN_CLIENTE);
  if (via) return `Empresa confidencial (vía ${via[5]})`;
  return e.trim();
};

const pesos = (n: number) => `RD$${n.toLocaleString("es-DO")}`;

export function leerMeta(etiquetas: string[] | null) {
  const meta: Record<string, string> = {};
  const tags: string[] = [];
  for (const e of etiquetas ?? []) {
    if (e.startsWith("m:")) {
      const resto = e.slice(2);
      const i = resto.indexOf(":");
      if (i > 0) meta[resto.slice(0, i)] = resto.slice(i + 1);
    } else {
      tags.push(e);
    }
  }
  return { meta, tags };
}

/** `ahora`: la hora con que se calcula. Quien pinta pasa la de `useAhora()` (ver lib/reloj); por defecto, la hora real. */
export function hace(fecha: string, ahora = Date.now()) {
  const min = Math.max(1, Math.round((ahora - new Date(fecha).getTime()) / 60000));
  if (min < 60) return `hace ${min} min`;
  if (min < 1440) return `hace ${Math.round(min / 60)} h`;
  const d = Math.round(min / 1440);
  return d === 1 ? "hace 1 día" : `hace ${d} días`;
}

// Cero discriminación al mostrar: fuera el sexo pegado al puesto y los requisitos de edad, sexo, foto, estado civil o apariencia.
const SEXO_EN_TITULO = /\s*[(\-–]?\s*(masculino|femenina|femenino)\s*\)?\s*$/i;

// Títulos solo en femenino («Coordinadora», «Cajera») se muestran para cualquier persona: «Coordinador(a)», «Cajero(a)».
// Solo se tocan puestos conocidos y nunca si el título ya trae «(a)», «/a» o «/o».
const PUESTO_FEMENINO: Record<string, string> = Object.fromEntries([
  // -ora → -or
  ...["coordinador", "promotor", "vendedor", "supervisor", "contador", "diseñador", "programador", "operador", "asesor", "gestor", "cobrador", "digitador", "encuestador", "entrenador", "instructor", "investigador", "auditor", "inspector", "desarrollador", "administrador", "organizador", "facilitador", "conductor", "repartidor", "empacador", "despachador", "teleoperador", "redactor", "traductor", "locutor", "productor", "editor"].map((m) => [`${m}a`, m]),
  // -a → -o
  ...["cajer", "camarer", "cociner", "meser", "enfermer", "niñer", "mensajer", "panader", "reposter", "ingenier", "secretari", "abogad", "encargad", "emplead", "ejecutiv", "licenciad", "técnic", "tecnic"].map((r) => [`${r}a`, `${r}o`]),
]);
export function tituloInclusivo(titulo: string): string {
  if (/\((a|as|o|os)\)|\/\s*(a|as|o|os)\b|@/i.test(titulo)) return titulo;
  // Solo la palabra del puesto (la primera) y, si cambió, el adjetivo que la sigue («Secretaria Ejecutiva»).
  let pos = 0;
  let cambio = false;
  return titulo.replace(/\p{L}+/gu, (w) => {
    const i = pos++;
    if (i > 1 || (i === 1 && !cambio)) return w;
    const low = w.toLowerCase();
    const plural = !PUESTO_FEMENINO[low] && low.endsWith("s") ? PUESTO_FEMENINO[low.slice(0, -1)] : undefined;
    const base = PUESTO_FEMENINO[low] ?? plural;
    if (!base) return w;
    cambio = true;
    const masc = plural ? `${base}s` : base;
    const fem = plural ? "(as)" : "(a)";
    if (w === w.toUpperCase() && w.length > 1) return `${masc.toUpperCase()}${fem.toUpperCase()}`;
    return `${w[0] === w[0]!.toUpperCase() ? masc[0]!.toUpperCase() + masc.slice(1) : masc}${fem}`;
  });
}
/** Títulos que llegaron cortados por el lector de fotos («Personal de limpieza /»). */
const COLA_ROTA = /[\s/\\\-–,:;(]+$/;
const REQUISITO_EXCLUYE = /(\bedad\b.*\d{2}|\b\d{2}\s*(a|y|-|–)\s*\d{2}\s*años(?!\s*de\s*experiencia)|\bsexo\b|preferiblemente\s+(hombre|mujer|masculino|femenin)|\b(solo|sólo)\s+(hombres|mujeres|damas|caballeros)\b|buena presencia|\bfoto|estado civil|\bsolter[oa]|\bcasad[oa]\b|estatura|\bsobrepeso\b|\b(?:buen|bajo)\s+peso\b|\bpeso\s+(?:adecuado|ideal|proporcional|acorde|saludable|normal|corporal)\b|\b(?:estatura|altura|talla)\s+y\s+peso\b|menor(es)? de \d{2} años)/i;

/**
 * Las vacantes que carga Enlace traían al final «Vacante publicada por la empresa en LinkedIn Empleos».
 * Se dice de dónde se tomó, sin dar a entender que la empresa la puso en Enlace.
 */
const sinColetilla = (t: string) => (t || "").replace(/(?:Vacante )?publicada por la empresa en (LinkedIn(?: Empleos)?)/gi, "Vacante tomada de $1");

export function rowToVacante(r: VacanteRow): Vacante {
  const { meta, tags } = leerMeta(r.etiquetas);
  // Si la ficha no trae el salario pero la descripción sí ("Salario: RD$142,500 mensual"), se toma del texto,
  // igual que en el radar salarial. Así la tarjeta, el índice de claridad, los filtros y Google dicen lo mismo.
  const delTexto = !(r.salario_min > 0) ? salarioDelTexto(r.descripcion) : null;
  const min = delTexto ? delTexto.min : r.salario_min;
  const maxBruto = delTexto ? delTexto.max : r.salario_max;
  const max = maxBruto && maxBruto > min ? maxBruto : null;
  const salario = min > 0 ? (max ? `${pesos(min)} - ${pesos(max)}` : pesos(min)) : "";
  return {
    id: r.id,
    titulo: tituloInclusivo(r.titulo.replace(SEXO_EN_TITULO, "").replace(COLA_ROTA, "").trim() || r.titulo),
    empresa: empresaConRecluta(meta["empresa"], meta["recluta"]),
    provincia: provinciaBien(r.provincia),
    modalidad: r.modalidad,
    tipo: r.tipo,
    experiencia: r.experiencia,
    area: r.area,
    salarioMin: min,
    salarioMax: max,
    salario,
    descripcion: sinColetilla(r.descripcion),
    requisitos: (r.requisitos ?? []).filter((x) => !/^[\p{Lu}\s]{6,}:\s*$|^[^.]{3,40}:\s*$/u.test(x.trim()) && !REQUISITO_EXCLUYE.test(x)),
    fuente: meta["fuente"] || "Enlace Laboral",
    fuenteUrl: meta["fuente_url"] || "",
    aplicar: meta["aplicar"] || "",
    publicado: hace(r.created_at),
    creado: r.created_at,
    verificada: r.verificada_at && r.verificada_at > r.created_at ? r.verificada_at : r.created_at,
    estado: r.estado,
    categorias: tags,
    // Si ya pasó su fecha, no se trata como destacada aunque el robot de cada hora no la haya quitado todavía.
    destacada: !!r.destacada && (!r.destacada_hasta || new Date(r.destacada_hasta).getTime() > Date.now()),
    destacadaHasta: r.destacada && r.destacada_hasta ? r.destacada_hasta : undefined,
    redes: meta["redes"] === "si",
    imagen: meta["imagen"] || "",
    preguntas: leerPreguntas(r.preguntas),
    ...(meta["recluta"] ? { recluta: meta["recluta"] } : {}),
    ...(meta["reclutador"] === "si" ? { reclutador: true } : {}),
    ...(PARTICULAR.test(meta["empresa"] ?? "") || meta["particular"] === "si" ? { particular: true } : {}),
    ...(meta["confidencial"] === "si" ? { confidencial: { sector: meta["conf_sector"] || "", tamano: meta["conf_tamano"] || "", verificada: meta["conf_verificada"] === "si" } } : {}),
  };
}

// ── Respaldo ─────────────────────────────────────────────────────────────────────────────────────
// Si la base de datos no responde (por ejemplo, sin créditos en Lovable Cloud), el sitio muestra las
// vacantes que el robot recolector guarda cada día en GitHub (carga/auto-latest.json). Así nunca queda vacío.
const RESPALDO = "https://raw.githubusercontent.com/kimbcont24-jpg/enlacelaboral/main/carga/";
type FilaRespaldo = {
  titulo: string; empresa?: string; provincia?: string; area?: string; modalidad?: string; tipo?: string; experiencia?: string;
  descripcion?: string; requisitos?: string; fuente?: string; fuente_url?: string; aplicar?: string; redes?: string; imagen?: string;
  salario_min?: number | string; salario_max?: number | string;
};

/** Id estable para cada vacante de respaldo (no tienen id de la base): «r-» + huella del título y la empresa. */
function idRespaldo(f: FilaRespaldo): string {
  const txt = `${f.titulo}|${f.empresa ?? ""}|${f.provincia ?? ""}`;
  let h1 = 5381, h2 = 52711;
  for (let i = 0; i < txt.length; i++) { const c = txt.charCodeAt(i); h1 = (h1 * 33) ^ c; h2 = (h2 * 31) ^ c; }
  return `r-${(h1 >>> 0).toString(16)}${(h2 >>> 0).toString(16)}`;
}

// Respaldo principal: la copia completa de las vacantes que se sincroniza cada noche a la base del CRM
// (Supabase propio de Kim, proyecto «enlace-laboral»). Misma forma e ids que la base del sitio.
// La función `respaldo_vacantes_sitio()` solo devuelve datos públicos de vacantes publicadas (sin correos).
const CRM_URL = "https://rdsjrvryaoufnsxjnnow.supabase.co/rest/v1/rpc/respaldo_vacantes_sitio";
const CRM_LLAVE = "sb_publishable_nEbr1Ao31lHSJTCtoiQa8Q_bd-xl4qv";

async function respaldoCrm(): Promise<Vacante[]> {
  const lote = 1000;
  const pedir = async (desde: number) => {
    const r = await fetch(`${CRM_URL}?limit=${lote}&offset=${desde}`, { method: "POST", headers: { apikey: CRM_LLAVE, "Content-Type": "application/json" }, body: "{}" });
    if (!r.ok) throw new Error(`Respaldo CRM: ${r.status}`);
    return (await r.json()) as VacanteRow[];
  };
  const filas: VacanteRow[] = [];
  for (let desde = 0; desde < 10_000; desde += lote) {
    const parte = await pedir(desde);
    filas.push(...parte);
    if (parte.length < lote) break;
  }
  if (filas.length === 0) throw new Error("Respaldo CRM vacío");
  return filas.map((f) => rowToVacante({ ...f, salario_min: 0, salario_max: null, destacada: false, preguntas: null }));
}

let respaldoCache: Promise<Vacante[]> | null = null;
export function fetchRespaldo(): Promise<Vacante[]> {
  respaldoCache ??= conLimite(respaldoCrm(), 10_000).catch(() => respaldoGithub()).catch((e) => { respaldoCache = null; throw e; });
  return respaldoCache;
}

function respaldoGithub(): Promise<Vacante[]> {
  return (async () => {
    const [filas, resumen] = await Promise.all([
      fetch(`${RESPALDO}auto-latest.json`).then((r) => (r.ok ? (r.json() as Promise<FilaRespaldo[]>) : [])),
      fetch(`${RESPALDO}auto-resumen.json`).then((r) => (r.ok ? (r.json() as Promise<{ fecha?: string }>) : ({} as { fecha?: string }))).catch(() => ({} as { fecha?: string })),
    ]);
    const creado = resumen.fecha ?? new Date().toISOString();
    const vistos = new Set<string>();
    const lista: Vacante[] = [];
    for (const f of filas) {
      if (!f?.titulo) continue;
      const id = idRespaldo(f);
      if (vistos.has(id)) continue;
      vistos.add(id);
      const etiquetas = [`m:empresa:${f.empresa ?? ""}`, `m:fuente:${f.fuente ?? ""}`, `m:fuente_url:${f.fuente_url ?? ""}`, `m:aplicar:${f.aplicar ?? ""}`, `m:redes:${f.redes ?? ""}`, `m:imagen:${f.imagen ?? ""}`].filter((t) => !t.endsWith(":"));
      lista.push(rowToVacante({
        id, titulo: f.titulo, area: f.area ?? "Otros", provincia: f.provincia ?? "República Dominicana", modalidad: f.modalidad ?? "Presencial",
        tipo: f.tipo ?? "Tiempo completo", experiencia: f.experiencia ?? "No indica", salario_min: Number(f.salario_min) || 0,
        salario_max: Number(f.salario_max) || null, descripcion: f.descripcion ?? "", requisitos: (f.requisitos ?? "").split("|").map((x) => x.trim()).filter(Boolean),
        etiquetas, estado: "publicada", created_at: creado, destacada: false, preguntas: null,
      } as unknown as VacanteRow));
    }
    return lista;
  })();
}

/** Corta una espera larga: si la base no contesta en `ms`, se rinde y se usa el respaldo. */
export function conLimite<T>(p: PromiseLike<T>, ms: number): Promise<T> {
  return new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new Error("La base de datos tardó demasiado")), ms);
    Promise.resolve(p).then((v) => { clearTimeout(t); ok(v); }, (e) => { clearTimeout(t); mal(e); });
  });
}

// Si la base ya falló hace poco en este navegador, no se vuelve a esperar por ella durante 10 minutos.
const CAIDA = "el_base_caida";
export const baseCaida = () => { try { return Date.now() - Number(sessionStorage.getItem(CAIDA) ?? 0) < 10 * 60_000; } catch { return false; } };
export const marcarCaida = () => { try { sessionStorage.setItem(CAIDA, String(Date.now())); } catch { /* sin almacenamiento */ } };

export async function fetchPublicadas(): Promise<Vacante[]> {
  if (!baseCaida()) {
    try {
      // Los límites de espera van por dentro (ver filasPublicadas): en el navegador ya no se corta una descarga lenta.
      // En el servidor sí hay un tope, para que ninguna página se quede esperando si algo anda mal.
      const desdeBase = EN_SERVIDOR ? await conLimite(fetchPublicadasBase(), 6000) : await fetchPublicadasBase();
      if (desdeBase.length > 0) {
        if (!EN_SERVIDOR) return sinCerradas(desdeBase);
        // Servidor: la lista sin cerradas se calcula una vez por copia en memoria. Cada quien recibe su propio
        // arreglo (por si lo ordena), con las mismas vacantes.
        const e = listaServidor;
        if (!e || !e.vacantes) return sinCerradas(desdeBase);
        e.abiertas ??= e.vacantes.then(sinCerradas);
        return [...(await e.abiertas)];
      }
    } catch { marcarCaida(); /* la base no respondió: seguimos con el respaldo */ }
  }
  return sinCerradas(await fetchRespaldo());
}

/** Fuera de las listas las que ya pasaron la fecha límite que la propia vacante indica (su página sigue abierta con «Ya cerró»). */
const sinCerradas = (lista: Vacante[]) => { const fuera = lista.filter((j) => { const f = fechaLimite(j); return f !== null && f.getTime() < Date.now(); }); return fuera.length ? lista.filter((j) => !fuera.includes(j)) : lista; };

// 11 dic 2026 · Supabase avisó que se pasó el egress del plan gratis (5 GB). Causa: en el SERVIDOR la ruta relativa
// "/api/vacantes-lista" no existe (fetch falla), así que cada página que carga la lista (empleos/…, empresa/…, explorar,
// empresas-contratando, empresas-claras) bajaba de la base ~2,500 vacantes con todo su texto, miles de veces al día
// (sobre todo cuando Google recorre el sitio). Ahora el servidor usa la copia de la CDN con la dirección completa
// y la guarda 5 minutos en memoria. La base solo se toca si la CDN falla.
const EN_SERVIDOR = typeof window === "undefined";
const MEMORIA_MS = 5 * 60_000;

// Con internet lento la lista puede tardar más de 4 s en BAJAR aunque el servidor conteste al instante.
// Antes ese caso se tomaba como «la base no responde»: se abandonaba la descarga y se bajaba todo otra vez
// del respaldo (el doble de datos, justo a quien peor conexión tiene). Ahora el límite corto es solo para que
// el servidor EMPIECE a contestar; la descarga puede tardar lo que tarde la conexión.
const ESPERA_RESPUESTA_MS = 5000;
const ESPERA_DESCARGA_MS = 60_000;
const ESPERA_BASE_MS = 4000;

async function filasDeLaCDN(): Promise<VacanteRow[] | null> {
  try {
    const r = await conLimite(fetch(`${EN_SERVIDOR ? SITIO : ""}/api/vacantes-v2`), ESPERA_RESPUESTA_MS);
    if (!r.ok) return null;
    const filas = (await conLimite(r.json(), ESPERA_DESCARGA_MS)) as FilaLiviana[];
    return Array.isArray(filas) && filas.length ? filas.map(completar) : null;
  } catch { return null; }
}

async function filasPublicadas(): Promise<VacanteRow[]> {
  // Primero la copia de la CDN (rápida, comprimida y no gasta la base). Si falla, directo a la base.
  const deCDN = await filasDeLaCDN();
  if (deCDN) return deCDN;
  const desde = new Date(Date.now() - 30 * 864e5).toISOString();
  // Antes: .limit(1000) → Supabase nunca devuelve más de 1000 filas y todos los contadores se quedaban en 1000.
  const filas = await conLimite(todasLasFilas((a, b) =>
    supabase.from("vacantes").select(SELECT, { count: "exact" }).eq("estado", "publicada").gte("created_at", desde).order("destacada", { ascending: false }).order("created_at", { ascending: false }).order("id").range(a, b),
  ), ESPERA_BASE_MS);
  return filas as unknown as VacanteRow[];
}

// En el servidor la lista ya convertida también se guarda esos 5 minutos: antes cada página que la usa
// (empleos/…, empresa/…, turismo, industria…) volvía a convertir las ~2,600 vacantes en cada visita.
let listaServidor: { hasta: number; filas: Promise<VacanteRow[]>; vacantes?: Promise<Vacante[]>; abiertas?: Promise<Vacante[]>; porId?: Promise<Map<string, VacanteRow>> } | null = null;

function entradaServidor() {
  if (!listaServidor || listaServidor.hasta < Date.now()) {
    const filas = filasPublicadas();
    const entrada: NonNullable<typeof listaServidor> = { hasta: Date.now() + MEMORIA_MS, filas };
    listaServidor = entrada;
    filas.catch(() => { if (listaServidor === entrada) listaServidor = null; });
  }
  return listaServidor;
}

// Igual que `slug()` de empleos.ts (se repite aquí para no crear un ciclo de importaciones).
const claveNombre = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\(.*?\)/g, "").replace(/&/g, " y ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/**
 * La misma empresa escrita de varias formas («OMEGATECH», «OmegaTech», «Omegatech») cuenta como una sola:
 * todas sus vacantes toman el mismo nombre. Gana el que no está todo en mayúsculas; luego el más usado
 * y, si empatan, el de menos mayúsculas.
 */
export function unificarEmpresas(lista: Vacante[]): Vacante[] {
  const grupos = new Map<string, Map<string, number>>();
  // «Empresa de construcción (vía X)» y «… (vía Y)» no son la misma empresa: las que publica una consultora no se unifican.
  const claves = lista.map((v) => (v.empresa && !/\(\s*v[ií]a\s/i.test(v.empresa) ? claveNombre(v.empresa) : ""));
  lista.forEach((v, i) => {
    const clave = claves[i]!;
    if (!clave) return;
    const g = grupos.get(clave) ?? new Map<string, number>();
    g.set(v.empresa, (g.get(v.empresa) ?? 0) + 1);
    grupos.set(clave, g);
  });
  const gritado = (n: string) => Number(n === n.toUpperCase());
  const mayusculas = (n: string) => n.replace(/[^\p{Lu}]/gu, "").length;
  const elegido = new Map<string, string>();
  grupos.forEach((g, clave) => {
    if (g.size < 2) return;
    const [mejor] = [...g].sort(([a, na], [b, nb]) => gritado(a) - gritado(b) || nb - na || mayusculas(a) - mayusculas(b) || a.localeCompare(b));
    elegido.set(clave, mejor![0]);
  });
  return lista.map((v, i) => { const n = elegido.get(claves[i]!); return n && n !== v.empresa ? { ...v, empresa: n } : v; });
}

async function fetchPublicadasBase(): Promise<Vacante[]> {
  if (!EN_SERVIDOR) return unificarEmpresas((await filasPublicadas()).map(rowToVacante).map(sinAutor));
  const e = entradaServidor();
  e.vacantes ??= e.filas.then((f) => unificarEmpresas(f.map(rowToVacante).map(sinAutor)));
  return e.vacantes;
}

/**
 * Solo servidor: la lista abierta (ya sin las cerradas) y sus filas originales por id, desde la copia en memoria.
 * La usan las rutas livianas (/api/vacantes-parecidas) para contestar con pocas vacantes en vez de mandar la lista entera.
 */
export async function publicadasServidor(): Promise<{ vacantes: Vacante[]; filas: Map<string, VacanteRow> }> {
  const vacantes = await fetchPublicadas();
  const e = listaServidor;
  if (!e) return { vacantes, filas: new Map() };
  e.porId ??= e.filas.then((fs) => new Map(fs.map((f) => [f.id, f] as const)), () => new Map<string, VacanteRow>());
  return { vacantes, filas: await e.porId };
}

export async function fetchVacante(id: string): Promise<Vacante | null> {
  if (/^r-[0-9a-f]+$/i.test(id)) return (await fetchRespaldo().catch(() => [])).find((j) => j.id === id) ?? null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  try {
    const { data, error } = await conLimite(supabase.from("vacantes").select(SELECT).eq("id", id).maybeSingle(), 4000);
    if (error) throw error;
    return data ? sinAutor(rowToVacante(data as unknown as VacanteRow)) : null;
  } catch {
    return (await fetchRespaldo().catch(() => [])).find((j) => j.id === id) ?? null;
  }
}

/**
 * Para los `loader` de las páginas. En el navegador usa la misma copia en memoria que el resto del sitio
 * (antes cada página con loader volvía a bajar y a convertir la lista al entrar). En el servidor, la copia del servidor.
 */
export function publicadasCompartidas(qc: QueryClient): Promise<Vacante[]> {
  if (EN_SERVIDOR) return fetchPublicadas();
  return qc.ensureQueryData({ queryKey: ["vacantes"], queryFn: fetchPublicadas, staleTime: LISTA_FRESCA_MS, gcTime: 30 * 60_000, revalidateIfStale: true });
}

export function useVacantes() {
  const q = useQuery({ queryKey: ["vacantes"], queryFn: fetchPublicadas, staleTime: LISTA_FRESCA_MS, gcTime: 30 * 60_000 });
  return { jobs: q.data ?? [], cargando: q.isLoading, error: q.isError, reintentar: () => void q.refetch() };
}

const SIN_VACANTES: Vacante[] = [];
/**
 * La lista completa solo cuando hace falta (22 dic 2026). Pesa ≈400 KB y en el inicio casi todo ya viene contado en la página:
 * ahí se pide cuando la persona busca, filtra o quiere ver más. Si otra página ya la bajó, está desde el primer momento.
 */
export function useVacantesSi(pedir: boolean) {
  const q = useQuery({ queryKey: ["vacantes"], queryFn: fetchPublicadas, enabled: pedir, staleTime: LISTA_FRESCA_MS, gcTime: 30 * 60_000 });
  return { jobs: q.data ?? SIN_VACANTES, completa: !!q.data, cargando: pedir && q.isLoading };
}

export function enlaceAplicar(a: string): { href: string; label: string } | null {
  const t = a.trim();
  if (!t) return null;
  const url = t.match(/https?:\/\/\S+/);
  if (url) return { href: url[0], label: "Aplicar en el sitio original" };
  const mail = t.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
  if (mail) return { href: `mailto:${mail[0]}`, label: `Enviar CV a ${mail[0]}` };
  const digitos = t.replace(/\D/g, "");
  if (digitos.length >= 10) {
    const n = digitos.length === 10 ? `1${digitos}` : digitos;
    return { href: `https://wa.me/${n}`, label: "Escribir por WhatsApp" };
  }
  return null;
}

export const SITIO = "https://enlacelaboralrd.com";

/** Marca un enlace con el canal por donde se comparte (Vercel Analytics lo separa por utm_source). */
export const conCanal = (url: string, canal: string, medio = "social") =>
  `${url}${url.includes("?") ? "&" : "?"}utm_source=${canal}&utm_medium=${medio}`;

export function textoWhatsApp(job: Vacante, origen = SITIO): string {
  const lineas = [
    `*${job.titulo}*`,
    job.empresa !== "Empresa no indicada" ? `🏢 ${job.empresa}` : null,
    `📍 ${job.provincia} · ${job.modalidad}`,
    job.salarioMin > 0 ? `💰 ${job.salario}` : null,
    "",
    "Mira los requisitos y cómo aplicar (gratis):",
    conCanal(`${origen}/vacantes/${job.id}`, "whatsapp", "compartir"),
    "",
    "Más vacantes en el canal de Enlace Laboral:",
    CANAL_WHATSAPP,
  ];
  return lineas.filter((l) => l !== null).join("\n");
}

export const enlaceWhatsApp = (job: Vacante, origen?: string) => `https://wa.me/?text=${encodeURIComponent(textoWhatsApp(job, origen))}`;

const TIPO_GOOGLE: Record<string, string> = { "Tiempo completo": "FULL_TIME", "Medio tiempo": "PART_TIME", "Pasantía": "INTERN", "Por proyecto": "CONTRACTOR" };

/** Datos para Google Empleos. Solo para vacantes publicadas directamente por la empresa. */
export function jobPostingLd(job: Vacante): string | null {
  if (job.fuente !== "Publicada por la empresa" || job.empresa === "Empresa no indicada") return null;
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const partes = [
    job.descripcion ? `<p>${esc(job.descripcion).replace(/\n/g, "<br>")}</p>` : "",
    job.requisitos.length ? `<p>Requisitos:</p><ul>${job.requisitos.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>` : "",
  ].filter(Boolean);
  const vence = new Date(new Date(job.creado).getTime() + 30 * 864e5).toISOString();
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    title: job.titulo,
    description: partes.join("") || `<p>${esc(job.titulo)}</p>`,
    datePosted: job.creado,
    validThrough: vence,
    employmentType: TIPO_GOOGLE[job.tipo] ?? "OTHER",
    hiringOrganization: { "@type": "Organization", name: job.empresa },
    directApply: false,
  };
  if (job.modalidad === "Remoto" || job.provincia === "Remoto desde RD") {
    ld["jobLocationType"] = "TELECOMMUTE";
    ld["applicantLocationRequirements"] = { "@type": "Country", name: "DO" };
  } else {
    // Google recomienda la localidad: «La Altagracia (Punta Cana)» → localidad Punta Cana, región La Altagracia.
    const m = job.provincia.match(/^(.*?)\s*\((.+)\)\s*$/);
    const region = m ? m[1]! : job.provincia;
    const localidad = m ? m[2]! : job.provincia === "Distrito Nacional" ? "Santo Domingo de Guzmán" : job.provincia;
    ld["jobLocation"] = { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: localidad, addressRegion: region, addressCountry: "DO" } };
  }
  if (job.salarioMin > 0) {
    const valor = job.salarioMax ? { minValue: job.salarioMin, maxValue: job.salarioMax } : { value: job.salarioMin };
    ld["baseSalary"] = { "@type": "MonetaryAmount", currency: "DOP", value: { "@type": "QuantitativeValue", ...valor, unitText: "MONTH" } };
  }
  return JSON.stringify(ld).replace(/</g, "\\u003c");
}

export const CANAL_WHATSAPP = "https://whatsapp.com/channel/0029Vb7GW0UKLaHf3idEm62D";
export const CANAL_TELEGRAM = "https://t.me/enlacelaboral";
export const INSTAGRAM = "https://www.instagram.com/enlacelaboralrd";
/** Página de empresa. Ojo: linkedin.com/company/enlace-laboral-rd es otra y no es nuestra. */
export const LINKEDIN = "https://www.linkedin.com/company/enlacelaboralrd";
/** Correos oficiales (Zoho Mail). aplicaciones@ es solo remitente de avisos automáticos: no se publica. */
export const CORREO_INFO = "info@enlacelaboralrd.com";
/** empresas@ no aparece entre los correos de la cuenta de info@ en Zoho (23 dic 2026): se usa info@, que sí se atiende. Si se crea, cambiarlo aquí. */
export const CORREO_EMPRESAS = CORREO_INFO;

// ---------- Total de vacantes abiertas (para el menú) ----------
// Consulta liviana (solo cuenta, sin traer las vacantes) y se recuerda en la sesión.
let totalEnMemoria: number | null = null;
// 19 dic 2026 · Cuando el servidor ya tiene la lista en memoria, el total viaja dentro de la página:
// el número del menú sale desde el primer pintado y no hace falta preguntarle a la base en cada visita.
let totalInicial: number | null = null;
let pedidoTotal: Promise<number | null> | null = null;

/** Solo servidor: el total, si la lista ya está en memoria (no la manda a buscar: ninguna página espera por esto). */
export async function totalParaPagina(): Promise<number | undefined> {
  if (!EN_SERVIDOR) return undefined;
  const e = listaServidor;
  if (!e || e.hasta < Date.now() || !e.abiertas) return undefined;
  try { return (await Promise.race([e.abiertas, new Promise<Vacante[]>((ok) => setTimeout(() => ok([]), 50))])).length || undefined; } catch { return undefined; }
}

/** Deja a mano el total que vino con la página (servidor: el de esa página; navegador: solo la primera vez). */
export function sembrarTotal(n: number | undefined | null) {
  if (EN_SERVIDOR) { totalInicial = typeof n === "number" ? n : null; return; }
  if (typeof n === "number" && totalInicial === null) totalInicial = n;
}

/**
 * Cuántas vacantes abiertas hay ahora, para confirmar el número que vino en la página (que puede tener unos minutos).
 * Una sola consulta aunque la pidan varias piezas a la vez (el menú y Nexa la pedían cada uno). Primero la copia de la CDN
 * (/api/vacantes-total: pocos bytes, el mismo número que da la lista y sin tocar la base); si falla, el conteo de la base.
 */
function contarAbiertas(): Promise<number | null> {
  pedidoTotal ??= (async () => {
    try {
      const r = await fetch("/api/vacantes-total");
      if (r.ok) { const d = (await r.json()) as { total?: unknown }; if (typeof d.total === "number" && d.total > 0) return d.total; }
    } catch { /* seguimos con la base */ }
    try {
      const { count } = await supabase.from("vacantes").select("id", { count: "exact", head: true }).eq("estado", "publicada").gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString());
      return typeof count === "number" ? count : null;
    } catch { return null; }
  })();
  return pedidoTotal;
}

export function useTotalVacantes(): number | null {
  // Empieza igual que en el servidor (si no, React ve dos páginas distintas: error #418): con el total que vino
  // en la página o vacío, y se confirma al montar.
  const [n, setN] = useState<number | null>(totalInicial);
  useEffect(() => {
    if (totalEnMemoria !== null) { setN(totalEnMemoria); return; }
    if (totalInicial === null) { try { const v = sessionStorage.getItem("enlace:total-vacantes"); if (v) setN(Number(v)); } catch { /* sin almacenamiento */ } }
    let vivo = true;
    void contarAbiertas().then((count) => {
      // Si mientras tanto llegó la lista, manda la lista.
      if (count === null || totalEnMemoria !== null) return;
      totalEnMemoria = count;
      if (vivo) setN(count);
      try { sessionStorage.setItem("enlace:total-vacantes", String(count)); } catch { /* sin almacenamiento */ }
    });
    return () => { vivo = false; };
  }, []);
  // Si la lista de vacantes ya está cargada, se usa ese mismo número: así el menú y la lista dicen lo mismo.
  const lista = useQuery({ queryKey: ["vacantes"], queryFn: fetchPublicadas, enabled: false, staleTime: LISTA_FRESCA_MS, gcTime: 30 * 60_000 });
  const deLista = lista.data?.length;
  useEffect(() => {
    if (!deLista) return;
    totalEnMemoria = deLista;
    try { sessionStorage.setItem("enlace:total-vacantes", String(deLista)); } catch { /* sin almacenamiento */ }
  }, [deLista]);
  return deLista || n;
}

/** Vacantes tomadas de LinkedIn Empleos (se aplica allá, fuera de Enlace). Kim pidió que se identifiquen y no ocupen los primeros lugares. */
export function esDeLinkedIn(job: Pick<Vacante, "fuente" | "fuenteUrl" | "aplicar">): boolean {
  return /linkedin/i.test(job.fuente) || /linkedin\.com\/jobs/i.test(job.fuenteUrl) || /linkedin\.com\/jobs/i.test(job.aplicar);
}

/** Día (AAAA-MM-DD) en hora de RD (UTC-4). */
export const diaRD = (d: Date | string | number) => new Date(new Date(d).getTime() - 4 * 3600e3).toISOString().slice(0, 10);

/** Vacantes publicadas hoy y ayer (día calendario de RD), las más nuevas primero y las de LinkedIn al final. */
export function nuevasPorDia<T extends Pick<Vacante, "fuente" | "fuenteUrl" | "aplicar" | "creado">>(jobs: T[]): { hoy: T[]; ayer: T[] } {
  const dHoy = diaRD(Date.now());
  const dAyer = diaRD(Date.now() - 864e5);
  const orden = (l: T[]) => [...l].sort((a, b) => Number(esDeLinkedIn(a)) - Number(esDeLinkedIn(b)) || b.creado.localeCompare(a.creado));
  return { hoy: orden(jobs.filter((j) => diaRD(j.creado) === dHoy)), ayer: orden(jobs.filter((j) => diaRD(j.creado) === dAyer)) };
}

/** Las propias primero: las `primeras` posiciones solo llevan vacantes que no son de LinkedIn; después entra una de LinkedIn cada `cada` propias. Si se acaban las propias, siguen las de LinkedIn. */
export function propiasPrimero<T extends Pick<Vacante, "fuente" | "fuenteUrl" | "aplicar">>(lista: T[], primeras = 6, cada = 4): T[] {
  const propias = lista.filter((j) => !esDeLinkedIn(j));
  const li = lista.filter((j) => esDeLinkedIn(j));
  if (!li.length) return lista;
  const salida = propias.slice(0, primeras);
  let p = primeras, l = 0;
  while (p < propias.length || l < li.length) {
    for (let k = 0; k < cada && p < propias.length; k++) salida.push(propias[p++]);
    if (l < li.length) salida.push(li[l++]);
  }
  return salida;
}
