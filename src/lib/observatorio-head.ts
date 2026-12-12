// Título y descripción del Observatorio para el <head>. Va aparte para que el arranque del sitio
// no tenga que bajar toda la página del Observatorio (solo se usa en head de sus rutas).
import { nombreMes, type Observatorio } from "@/lib/observatorio";
import { SITIO } from "@/lib/vacantes";

const num = (n: number) => n.toLocaleString("es-DO");

export function headObservatorio(mes: string, d: Observatorio | null | undefined) {
  const titulo = `Observatorio Laboral RD · ${nombreMes(mes)} | Enlace Laboral`;
  const desc = d && d.total
    ? `${num(d.total)} vacantes publicadas en ${nombreMes(mes)}: solo el ${d.pctSalario}% dice cuánto paga. Mapa por provincia, puestos más pedidos, sueldos frente a la canasta familiar y lo que piden las empresas en República Dominicana.`
    : `Lo que dicen las vacantes publicadas en República Dominicana en ${nombreMes(mes)}: provincias, puestos, sueldos y transparencia salarial.`;
  return { titulo, desc, imagen: `${SITIO}/og/observatorio/${mes}.png` };
}
