import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { useCerrada } from "@/lib/parecidas";

/**
 * Enlace viejo a una vacante cerrada (muy común desde WhatsApp y Facebook): en lugar de un «Ups» seco,
 * decimos cuál era y ofrecemos las abiertas más parecidas. Convierte la frustración en el siguiente paso.
 * El servidor manda solo esas pocas vacantes (antes se bajaba la lista completa para elegirlas).
 */
export function VacanteNoDisponible({ id }: { id: string }) {
  const { info, parecidas } = useCerrada(id);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="mx-auto max-w-xl px-4 py-16">
        <p className="text-center text-sm font-bold uppercase tracking-[0.08em] text-[#1557c4]">Vacante cerrada</p>
        <h1 className="mt-3 text-balance text-center text-2xl font-extrabold">{info ? `«${info.titulo}» ya no recibe candidatos` : "Esta vacante ya no está disponible"}</h1>
        <p className="mt-2 text-center text-muted-foreground">{info ? `La empresa ya llenó el puesto o cerró la búsqueda en ${info.provincia}.${parecidas.length ? " Mira estas que siguen abiertas:" : " Hay muchas más esperándote."}` : "Puede que la empresa ya llenó el puesto o que el enlace esté incompleto."}</p>
        {parecidas.length > 0 && (
          <ul className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {parecidas.map((j) => (
              <li key={j.id}>
                <Link to="/vacantes/$id" params={{ id: j.id }} className="flex items-center gap-3 p-4 hover:bg-secondary">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{j.titulo}</span>
                    <span className="block truncate text-sm text-muted-foreground">{j.empresa !== "Empresa no indicada" ? `${j.empresa} · ` : ""}{j.provincia}{j.salarioMin > 0 ? ` · ${j.salario}` : ""}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-[#1557c4]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <Link to="/vacantes" search={info ? { area: info.area } : {}} className="btn-aplicar grid h-12 place-items-center rounded-xl">{info ? `Más vacantes de ${info.area}` : "Ver todas las vacantes"}</Link>
          <Link to="/cv" className="grid h-12 place-items-center rounded-xl border border-border bg-surface font-bold hover:border-primary hover:text-primary">Hacer mi CV gratis</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
