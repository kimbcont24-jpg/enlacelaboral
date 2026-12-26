import type { Landing } from "./empleos";

/** Dibujo de cada grupo. Los que no están, salen por su nombre con las reglas de los oficios. */
export const DIBUJO: Record<string, string> = {
  ventas: "etiqueta", logistica: "camion", "contabilidad-y-finanzas": "calculadora", "hoteleria-y-turismo": "maleta", "gastronomia-y-restaurantes": "sarten", "mantenimiento-y-tecnicos": "llave", operaciones: "engranajes", produccion: "engranajes",
  administracion: "carpeta", "recursos-humanos": "equipo", tecnologia: "laptop", "servicio-al-cliente": "audifonos", salud: "estetoscopio", "mercadeo-y-comunicacion": "megafono", "limpieza-y-servicios-generales": "spray", seguridad: "radio",
  "ingenieria-y-construccion": "casco", educacion: "libros", legal: "mazo", "belleza-y-cuidado-personal": "tijera", "agropecuaria-y-medio-ambiente": "planta",
  "call-center": "audifonos", chofer: "volante", mensajero: "motocasco", cajero: "registradora", vendedor: "bolsa", mercaderista: "cajas", recepcionista: "campana", secretaria: "carpeta", "auxiliar-administrativo": "carpeta", contador: "calculadora", analista: "barras",
  almacen: "cajas", operario: "engranajes", limpieza: "spray", camarero: "copa", cocinero: "sarten", enfermera: "estetoscopio", medico: "estetoscopio", bioanalista: "matraz", farmacia: "capsula", docente: "libros", ingeniero: "plano", programador: "laptop",
  "soporte-tecnico": "laptop", tecnico: "llave", "diseno-y-marketing": "muestrario", abogado: "mazo", supervisor: "calendario", gerente: "silla", pasantia: "libros", electricista: "bombillo", mecanico: "llave", refrigeracion: "aire", construccion: "martillo",
  montacargas: "montacargas", ayudante: "cajas", tienda: "bolsa", camarista: "cama", bartender: "copa", panadero: "cafe", carnicero: "sarten", animador: "maleta", "reservas-y-huespedes": "campana", cobros: "monedas", "credito-y-prestamos": "monedas", banca: "monedas",
  auditor: "calculadora", compras: "cajas", "comercio-exterior": "cajas", calidad: "medalla", "seguridad-industrial": "casco", datos: "barras", proyectos: "calendario", arquitecto: "plano", disenador: "muestrario", nomina: "calculadora", reclutador: "equipo", psicologo: "entrevista",
  "sector-publico": "carpeta", "zonas-francas": "engranajes", "sin-experiencia": "escalera", "con-salario-visible": "monedas", "empleos-bilingues": "entrevista", directivos: "silla", gerenciales: "silla", "supervision-y-coordinacion": "calendario", profesionales: "curriculum",
  "tecnicos-y-oficios": "martillo", asistenciales: "carpeta", operativos: "engranajes", remoto: "casa",
};

/** Encabezado de las áreas con tarjeta propia (lib/og-areas) y de sus oficios. Las imágenes para compartir de siempre siguen con DIBUJO. */
const ENCABEZADO: Record<string, string> = {
  "recursos-humanos": "area-rrhh", reclutador: "area-rrhh", salud: "area-salud", enfermera: "area-salud", medico: "area-salud",
  tecnologia: "area-tecnologia", programador: "area-tecnologia", "soporte-tecnico": "area-tecnologia", "contabilidad-y-finanzas": "area-contabilidad", contador: "area-contabilidad",
};

/** Archivo de public/dibujos para el encabezado de una página /empleos/…: la provincia lleva su postal y lo demás, el objeto de su oficio. */
export const dibujoDe = (l: Landing): string => { const s = l.tipo === "combo" ? l.base.slug : l.slug; return `/dibujos/${l.tipo === "provincia" ? l.slug : ENCABEZADO[s] ?? DIBUJO[s] ?? "curriculum"}.svg`; };
