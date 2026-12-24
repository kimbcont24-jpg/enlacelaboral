import { conCanal, SITIO } from "@/lib/vacantes";

/**
 * La imagen del grupo a la vista, con un botón para mandarla por WhatsApp (23 dic 2026).
 * Google Imágenes solo toma las que están puestas en la página: con la etiqueta de vista previa no basta.
 */
export function CompartirEmpleos({ slug, titulo, imagen, total }: { slug: string; titulo: string; imagen: string; total: number }) {
  const url = conCanal(`${SITIO}/empleos/${slug}`, "whatsapp", "compartir");
  const texto = `*${titulo}*\n${total === 1 ? "1 vacante" : `${total.toLocaleString("es-DO")} vacantes`} en Enlace Laboral. Aplica gratis, sin crear cuenta.\n\n${url}`;
  return (
    <section aria-label="Comparte estos empleos" className="overflow-hidden rounded-2xl border border-border bg-surface">
      <img src={imagen.replace(SITIO, "")} width={1200} height={630} loading="lazy" decoding="async" alt={`${titulo} · Enlace Laboral RD`} className="aspect-[1200/630] w-full bg-muted" />
      <div className="p-5">
        <p className="font-bold">¿Conoces a alguien que busque esto?</p>
        <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-[#15803d] px-5 text-sm font-bold text-white hover:bg-[#116b33]">Enviar por WhatsApp</a>
      </div>
    </section>
  );
}
