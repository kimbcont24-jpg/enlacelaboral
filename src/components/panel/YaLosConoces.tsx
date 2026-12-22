import { useMemo, useState } from "react";
import { Check, ChevronRight, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { btnTexto, btnWhats, hoja, Persona } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { claveContacto, coincidencia, partirMensaje, primerNombre, telefono, type Candidato } from "@/lib/panel";
import { SITIO, type Vacante } from "@/lib/vacantes";

/** Quien aplicó a otra vacante de la empresa y su CV menciona lo que pide esta. Ya conocen la empresa: responden más rápido. */
export function YaLosConoces({ v }: { v: Vacante }) {
  const p = usePanel();
  const [todos, setTodos] = useState(false);
  const xs = useMemo(() => {
    const ya = new Set(p.candidatos.filter((c) => c.vacante_id === v.id).map((c) => claveContacto(c.contacto)));
    const vistos = new Set<string>();
    return p.candidatos.filter((c) => c.vacante_id !== v.id && c.etapa !== "contratado" && !ya.has(claveContacto(c.contacto)))
      .map((c) => { const m = partirMensaje(c.mensaje); return { c, k: coincidencia(`${m.mensaje}\n${m.cv}`, v.requisitos) }; })
      // Con dos requisitos hacen falta los dos; con más, la mitad (y nunca por uno solo).
      .filter((x): x is { c: Candidato; k: NonNullable<typeof x.k> } => !!x.k && x.k.ok.length >= 2 && x.k.ok.length / x.k.total >= 0.5)
      .sort((a, b) => b.k.ok.length / b.k.total - a.k.ok.length / a.k.total || b.c.created_at.localeCompare(a.c.created_at))
      .filter(({ c }) => { const k = claveContacto(c.contacto); if (vistos.has(k)) return false; vistos.add(k); return true; });
  }, [p.candidatos, v.id, v.requisitos]);
  if (!xs.length) return null;

  const invitar = (c: Candidato) => {
    const tel = telefono(c.contacto);
    const texto = `Hola ${primerNombre(c.nombre)}, te escribe ${v.confidencial ? "una empresa" : p.empresa.nombre}. Hace un tiempo aplicaste a ${p.puesto(c.vacante_id)} y ahora buscamos ${v.titulo} en ${v.provincia}${v.salario ? `, ${v.salario} al mes` : ""}. Si te interesa, aplica aquí: ${SITIO}/vacantes/${v.id}?utm_source=empresa`;
    if (p.demo) toast(`Con tu cuenta, aquí se abre ${tel ? "WhatsApp" : "tu correo"} con la invitación lista para enviar.`);
    else if (tel) window.open(`https://wa.me/${tel}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
    else window.location.href = `mailto:${c.contacto}?subject=${encodeURIComponent(`${v.titulo} en ${p.empresa.nombre}`)}&body=${encodeURIComponent(texto)}`;
    void p.actualizar(c, {}, { tipo: "mensaje", texto: `La invitaste a ${v.titulo}` });
  };
  const yaInvitada = (c: Candidato) => c.historial.some((h) => h.tipo === "mensaje" && h.texto === `La invitaste a ${v.titulo}`);
  const lista = todos ? xs.slice(0, 20) : xs.slice(0, 3);
  return (
    <section aria-label="Gente que ya conoces" className={`${hoja} p-5 sm:p-6`}>
      <h2 className="text-lg font-extrabold">{xs.length === 1 ? "Una persona que ya conoces puede encajar" : `${xs.length} personas que ya conoces pueden encajar`}</h2>
      <p className="mt-1 text-[15px] text-muted-foreground">Aplicaron antes a otra vacante tuya y su CV menciona lo que pides aquí.</p>
      <ul className="mt-3 divide-y divide-border">
        {lista.map(({ c, k }) => (
          <li key={c.id} className="flex items-center gap-x-4 py-3.5">
            <button type="button" onClick={() => p.abrir(c.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><Persona nombre={c.nombre} /><span className="min-w-0"><span className="block truncate font-bold hover:text-[#1557c4]">{c.nombre}</span><span className="block text-sm text-muted-foreground">Aplicó a {p.puesto(c.vacante_id)}. Menciona {k.ok.length} de {k.total} requisitos</span></span></button>
            {yaInvitada(c) ? <span className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-bold text-success"><Check className="size-4" strokeWidth={3} aria-hidden="true" /> Invitada</span> : <button type="button" onClick={() => invitar(c)} className={`${btnWhats} shrink-0`}><MessageCircle className="size-5 max-sm:hidden" aria-hidden="true" /> Invitar</button>}
          </li>
        ))}
      </ul>
      {xs.length > 3 && !todos && <button type="button" onClick={() => setTodos(true)} className={btnTexto}>Ver a todas <ChevronRight className="size-4" aria-hidden="true" /></button>}
    </section>
  );
}
