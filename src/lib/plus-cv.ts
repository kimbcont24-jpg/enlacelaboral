import { cvVacio, type CV } from "@/lib/cv";

/** Un CV guardado puede venir incompleto: se le ponen los campos que falten. */
export const cvSeguro = (c: unknown): CV => {
  const o = (c && typeof c === "object" ? c : {}) as Partial<CV>;
  const texto = (x: unknown) => (typeof x === "string" ? x : "");
  return { ...cvVacio, ...o, nombre: texto(o.nombre), puesto: texto(o.puesto), telefono: texto(o.telefono), correo: texto(o.correo), ciudad: texto(o.ciudad), resumen: texto(o.resumen), habilidades: texto(o.habilidades), idiomas: texto(o.idiomas), linkedin: texto(o.linkedin), licencia: texto(o.licencia), disponibilidad: texto(o.disponibilidad),
    experiencia: (Array.isArray(o.experiencia) ? o.experiencia : []).map((x) => ({ puesto: texto(x?.puesto), empresa: texto(x?.empresa), desde: texto(x?.desde), hasta: texto(x?.hasta), logros: texto(x?.logros) })),
    educacion: (Array.isArray(o.educacion) ? o.educacion : []).map((x) => ({ titulo: texto(x?.titulo), centro: texto(x?.centro), anio: texto(x?.anio) })),
    cursos: (Array.isArray(o.cursos) ? o.cursos : []).map((x) => ({ nombre: texto(x?.nombre), centro: texto(x?.centro), anio: texto(x?.anio) })) };
};
