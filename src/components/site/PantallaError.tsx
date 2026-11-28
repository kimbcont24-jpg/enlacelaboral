import { useEffect } from "react";
import type { ErrorComponentProps } from "@tanstack/react-router";

import { esErrorDeCarga, rescatar } from "@/lib/rescate";

/**
 * Pantalla cuando algo falla. En español, sin términos técnicos y con salida clara.
 * Si el fallo fue porque el navegador no pudo bajar una parte del sitio, se arregla sola (una vez).
 * No usa el encabezado del sitio a propósito: tiene que funcionar aunque lo demás esté roto.
 */
export function PantallaError({ error, reset }: ErrorComponentProps) {
  const deCarga = esErrorDeCarga(error);

  useEffect(() => {
    if (deCarga) rescatar();
    else console.error(error);
  }, [deCarga, error]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <a href="/" className="font-display text-2xl font-extrabold text-[#1d6ff2]">Enlace Laboral</a>
        <h1 className="mt-10 text-balance text-2xl font-extrabold">{deCarga ? "Estamos actualizando la página" : "Algo no cargó bien"}</h1>
        <p className="mt-2 text-muted-foreground">
          {deCarga ? "Acabamos de publicar mejoras. En un segundo se recarga sola." : "No es tu culpa ni tu conexión. Toca «Recargar» y sigue donde estabas."}
        </p>
        <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
          <button type="button" onClick={() => rescatar(true)} className="btn-aplicar grid h-12 place-items-center rounded-xl">Recargar la página</button>
          <a href="/vacantes" className="grid h-12 place-items-center rounded-xl border border-border bg-surface font-bold hover:border-primary hover:text-primary">Ver las vacantes</a>
        </div>
        {!deCarga && <button type="button" onClick={reset} className="mt-4 text-sm font-semibold text-primary hover:underline">Intentar sin recargar</button>}
        <p className="mt-10 text-xs text-muted-foreground">¿Sigue igual? Escríbenos a <a href="mailto:info@enlacelaboralrd.com" className="underline">info@enlacelaboralrd.com</a>.</p>
      </main>
    </div>
  );
}
