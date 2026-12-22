import { createContext, useContext } from "react";

import type { Candidato, ClavePlantilla, EmpresaPerfil, Etapa, Evento } from "@/lib/panel";
import type { EstadoPush } from "@/lib/push";
import type { MotivoRespuesta, Respuestas, ResultadoRespuesta, TipoRespuesta } from "@/lib/respuestas";
import type { Vacante } from "@/lib/vacantes";
import type { Vistas } from "@/lib/vistas";

/** Todas las pantallas del panel (van en la dirección como ?s=…). Los enlaces viejos siguen sirviendo. */
export const SECCIONES = ["inicio", "candidatos", "agenda", "vacantes", "publicar", "mensajes", "empresa", "planes", "informe", "talento", "talentolisto", "jornadas", "equipo", "opiniones", "mas"] as const;
export type Seccion = (typeof SECCIONES)[number];

/** Las cinco secciones del menú. Lo demás vive dentro de una de ellas. */
export type Principal = "inicio" | "candidatos" | "vacantes" | "talento" | "empresa" | "publicar" | "mas";
export const PRINCIPAL: Record<Seccion, Principal> = {
  inicio: "inicio", candidatos: "candidatos", agenda: "candidatos", vacantes: "vacantes", jornadas: "vacantes", publicar: "publicar",
  talento: "talento", talentolisto: "talento", empresa: "empresa", equipo: "empresa", mensajes: "empresa", opiniones: "empresa", informe: "empresa", planes: "empresa", mas: "mas",
};

export type TipoPedido = "plan_empresa" | "destacar" | "prueba" | "asistido";
export type AccionVacante = "renovar" | "pausar" | "reactivar" | "cerrar";
/** Campo del formulario donde se cae al venir de una sugerencia. */
export type CampoVacante = "sueldo" | "p-desc" | "p-req" | "p-preguntas";
export type Filtro = { vacante: string; etapa: Etapa | "" };

export type PanelApi = {
  /** Empresa de ejemplo: se puede tocar todo y no se guarda nada. */
  demo: boolean;
  /** Id del dueño de la empresa: con él se buscan y guardan los datos (el equipo trabaja sobre lo mismo). */
  uid: string;
  /** Quién está conectado ahora mismo. */
  yo: { id: string; correo: string; dueno: boolean };
  empresa: EmpresaPerfil;
  vacantes: Vacante[];
  /** Cuántas vacantes tiene en total. Las cuentas muy grandes cargan por partes. */
  totalVacantes: number;
  cargarMas: () => Promise<void>;
  candidatos: Candidato[];
  solicitudes: { tipo: string; vacante_id: string | null; estado: string; detalle?: string | null }[];
  vistas: Record<string, Vistas>;
  puesto: (vacanteId: string) => string;
  vacante: (vacanteId: string) => Vacante | undefined;
  /** Dirección de una pantalla, para enlaces de verdad (se abren en otra pestaña). */
  enlace: (s: Seccion) => string;
  ir: (s: Seccion, filtro?: Partial<Filtro>) => void;
  filtro: Filtro;
  /** Abre a una persona dentro de Candidatos, en la pestaña donde está. */
  abrir: (candidatoId: string) => void;
  actualizar: (c: Candidato, cambios: Partial<Candidato>, evento?: Omit<Evento, "t">) => Promise<boolean>;
  mover: (c: Candidato, etapa: Etapa, opciones?: { silencioso?: boolean; motivo?: string }) => Promise<boolean>;
  /** Mueve a varias personas a la vez, con un solo «Deshacer». Devuelve cuántas se guardaron. No les envía nada. */
  moverVarios: (cs: Candidato[], etapa: Etapa, motivo?: string, silencioso?: boolean) => Promise<number>;
  /** Qué sabe cada candidato: si tiene por dónde enterarse y qué se le ha enviado. */
  respuestas: Respuestas;
  /** Abre la ventana para comunicarles lo que se decidió. Nada sale hasta que ahí se confirme. */
  responder: (ids: string[], o?: { tipo?: TipoRespuesta; motivo?: MotivoRespuesta; alCerrar?: boolean }) => void;
  /** Con `probar` solo dice a quién le llegaría y a qué hora; sin él, lo deja confirmado. */
  enviarRespuestas: (ids: string[], tipo: TipoRespuesta, motivo?: MotivoRespuesta, probar?: boolean) => Promise<ResultadoRespuesta | null>;
  /** Mientras no llegue la hora de salida, se puede cancelar. */
  cancelarRespuestas: (ids: string[]) => Promise<boolean>;
  /** Guía de entrevista por competencias: preguntas del puesto, puntaje y apuntes. */
  entrevistar: (c: Candidato) => void;
  /** Pone a los finalistas lado a lado y prepara la terna para gerencia. */
  comparar: (ids: string[]) => void;
  /** Ventana para escribirle: elige el mensaje, lo ajusta y lo manda por WhatsApp o correo. */
  escribir: (c: Candidato, clave?: ClavePlantilla) => void;
  agendar: (c: Candidato) => void;
  compartir: (v: Vacante) => void;
  accionVacante: (v: Vacante, a: AccionVacante) => Promise<void>;
  editarVacante: (v: Vacante, o?: { duplicar?: boolean; campo?: CampoVacante }) => void;
  pedir: (tipo: TipoPedido, vacanteId?: string, detalle?: string) => Promise<boolean>;
  recargar: () => Promise<void>;
  setEmpresa: (e: EmpresaPerfil) => void;
  /** Avisos en este celular o computadora cuando alguien aplica. null = todavía no se sabe. */
  avisos: EstadoPush | null;
  pedirAvisos: () => Promise<void>;
};

export const PanelCtx = createContext<PanelApi | null>(null);
export function usePanel(): PanelApi {
  const v = useContext(PanelCtx);
  if (!v) throw new Error("usePanel fuera del panel");
  return v;
}
