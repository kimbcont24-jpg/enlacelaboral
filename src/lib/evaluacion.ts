/** Lo poco que toda la pantalla necesita de las entrevistas. Las preguntas viven aparte (`entrevista-guias.ts`) y se descargan al abrir la guía. */
export const ESCALA = ["No lo mostró", "Poco", "Suficiente", "Bien", "Muy bien, con ejemplos"] as const;
export const mediaDe = (r: { n: number }[]) => { const xs = r.filter((x) => x.n > 0); return xs.length ? Math.round((xs.reduce((a, b) => a + b.n, 0) / xs.length) * 10) / 10 : 0; };
export const nota1 = (n: number) => n.toLocaleString("es-DO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Lo que no dice si alguien hará bien el trabajo y puede discriminar. */
export const NO_PREGUNTES = "Edad, estado civil, hijos o embarazo, religión, política, salud ni orientación sexual. No dicen si hará bien el trabajo y pueden ser discriminación.";
