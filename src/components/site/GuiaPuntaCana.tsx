import { Link } from "@tanstack/react-router";

import type { Landing } from "@/lib/empleos";

/** Texto propio de la página de Punta Cana, Bávaro e Higüey (La Altagracia). Las cifras salen de las vacantes; nada estimado. */
export function GuiaPuntaCana({ total, puestos }: { total: number; puestos: { landing: Landing; total: number }[] }) {
  const mas = puestos.slice(0, 5).map((p) => ({ slug: p.landing.slug, nombre: p.landing.tipo === "combo" ? p.landing.base.nombre : p.landing.nombre, total: p.total }));
  const preguntas: [string, string][] = [
    ["¿Hay que vivir en Punta Cana para aplicar?", "Depende de la empresa. Si vives en otra provincia, dilo en tu mensaje y explica si puedes mudarte y desde cuándo. Eso responde la primera duda de quien selecciona."],
    ["¿La empresa pone transporte o alojamiento?", "Algunas lo ofrecen, otras no. Si la vacante no lo dice, pregúntalo antes de aceptar: el pasaje y el alquiler cambian lo que de verdad te queda del sueldo."],
    ["¿Hace falta inglés?", "En puestos con trato directo al huésped suele pesar mucho. En cocina, mantenimiento, almacén o limpieza muchas vacantes no lo piden. Mira los requisitos de cada una."],
    ["¿Me pueden cobrar por entrar a un hotel?", "No. Ninguna empresa seria cobra por entrevistarte, por un uniforme antes de contratarte ni por «separarte» el puesto. Si te piden dinero, no sigas."],
  ];
  return (
    <section aria-labelledby="guia-punta-cana" className="mt-12 rounded-3xl border border-border bg-surface p-6 sm:p-8">
      <h2 id="guia-punta-cana" className="text-2xl font-extrabold tracking-tight">Trabajar en Punta Cana, Bávaro e Higüey</h2>
      <div className="mt-3 max-w-3xl space-y-3 text-muted-foreground">
        <p>Punta Cana, Bávaro, Verón, Cap Cana e Higüey quedan en la provincia La Altagracia, por eso aquí las ves juntas. Fíjate en el lugar exacto de cada vacante: la distancia entre Higüey y la zona hotelera se siente cuando la haces todos los días.</p>
        <p>El turismo mueve buena parte del empleo de la zona y contrata más entre diciembre y abril. Pero no todo es hotel: también se busca gente para ventas, construcción, mantenimiento, administración y salud.</p>
        {mas.length > 0 && (
          <p>De las {total.toLocaleString("es-DO")} vacantes abiertas hoy, estos son los grupos con más: {mas.map((m, i) => <span key={m.slug}>{i > 0 && (i === mas.length - 1 ? " y " : ", ")}<Link to="/empleos/$slug" params={{ slug: m.slug }} className="font-semibold text-primary underline">{m.nombre} ({m.total})</Link></span>)}.</p>
        )}
        <p>Si lo tuyo es hotelería, entra a <Link to="/turismo" className="font-semibold text-primary underline">Enlace Turismo</Link>, la sección con las vacantes de hoteles y resorts de todo el país.</p>
      </div>
      <h3 className="mt-7 text-lg font-extrabold">Preguntas antes de aplicar</h3>
      <dl className="mt-3 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {preguntas.map(([p, r]) => <div key={p}><dt className="font-bold">{p}</dt><dd className="mt-1 text-sm text-muted-foreground">{r}</dd></div>)}
      </dl>
    </section>
  );
}
