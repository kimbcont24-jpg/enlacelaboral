import type { CSSProperties } from "react";

import { componerNombre } from "@/lib/monograma";

/** El nombre de una empresa del Duelo, repartido en las líneas con las que se ve más grande (estilos `due-` en styles.css). */
export function DueloNombre({ nombre, razon }: { nombre: string; /** Espacio disponible: ancho entre alto. */ razon?: number }) {
  const { lineas, ancho } = componerNombre(nombre, razon);
  return <span className="due-nombre font-display" style={{ "--an": ancho, "--li": lineas.length } as CSSProperties}>{lineas.map((x) => <span key={x}>{x} </span>)}</span>;
}
