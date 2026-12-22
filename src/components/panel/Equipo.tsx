import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, Loader2, MessageCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { btnPrimario, campoPanel, Esqueleto, hoja, Persona, rotulo, Subtitulo } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { supabase } from "@/integrations/supabase/client";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { autorDe, correoConError, esCorreo, horaCorta, planActivo, primerNombre, type Evento } from "@/lib/panel";
import { useAhora } from "@/lib/reloj";
import { SITIO } from "@/lib/vacantes";

type Miembro = { id: string; email: string; nombre: string | null; estado: string; created_at: string; soy_yo: boolean };

/** El dueño invita a su gente. Todos ven los mismos candidatos, vacantes y entrevistas, cada quien con su propia clave. */
export function Equipo() {
  const p = usePanel();
  const pro = planActivo(p.empresa);
  const limite = pro ? 10 : 1;
  const [lista, setLista] = useState<Miembro[] | null>(null);
  const [correo, setCorreo] = useState("");
  const [nombre, setNombre] = useState("");
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(async () => { const { data } = await supabase.rpc("equipo_lista"); setLista((data ?? []) as Miembro[]); }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  const enlace = (m: Pick<Miembro, "email">) => `${SITIO}/auth?modo=equipo&correo=${encodeURIComponent(m.email)}&empresa=${encodeURIComponent(p.empresa.nombre)}`;
  const mensaje = (m: Pick<Miembro, "email" | "nombre">) => `Hola${m.nombre ? ` ${primerNombre(m.nombre)}` : ""}, te agregué al panel de ${p.empresa.nombre} en Enlace Laboral para manejar juntos los candidatos. Entra aquí con tu correo ${m.email} y crea tu contraseña: ${enlace(m)}`;
  const arreglo = correoConError(correo);
  /** Lo que hizo cada quien en los últimos 7 días, en una línea. */
  const semana = (por?: string) => {
    const desde = new Date(Date.now() - 7 * 864e5).toISOString();
    const hs = p.candidatos.flatMap((c) => c.historial.filter((h) => h.t >= desde && h.por === por).map((h) => ({ h, id: c.id })));
    const cuenta = (f: (h: Evento) => boolean) => new Set(hs.filter((x) => f(x.h)).map((x) => x.id)).size;
    const r = cuenta((h) => h.tipo === "etapa"), e = cuenta((h) => h.tipo === "evaluacion" || h.tipo === "entrevista"), m = cuenta((h) => h.tipo === "mensaje"), n = hs.filter((x) => x.h.tipo === "comentario").length;
    const xs = [r && `decidió sobre ${r}`, e && `${e === 1 ? "1 entrevista" : `${e} entrevistas`}`, m && `escribió a ${m}`, n && (n === 1 ? "1 nota" : `${n} notas`)].filter(Boolean);
    return xs.length ? `Esta semana: ${xs.join(", ")}` : "Sin movimiento esta semana";
  };

  const invitar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!esCorreo(correo)) return void toast.error("Escribe un correo válido.");
    const m = { email: correo.trim().toLowerCase(), nombre: nombre.trim() || null };
    // Se abre antes de guardar para que el navegador no lo bloquee.
    const w = p.demo ? null : window.open("", "_blank");
    setEnviando(true);
    const { error } = await supabase.rpc("equipo_invitar", { p_email: m.email, p_nombre: m.nombre });
    setEnviando(false);
    if (error) {
      w?.close();
      return void toast.error(/limite_equipo/.test(error.message) ? (pro ? "Llegaste al máximo de 10 personas." : PAGOS_ACTIVOS ? "En Gratis puedes agregar 1 persona. Con el Plan Empresa, hasta 10." : "Por ahora puedes agregar 1 persona de tu equipo.") : /eres_tu/.test(error.message) ? "Ese es tu propio correo." : /duplicate|unique/.test(error.message) ? "Ya invitaste ese correo." : "No se pudo invitar. Intenta otra vez.");
    }
    setCorreo(""); setNombre("");
    toast.success("Listo. Envíale el enlace para que entre.");
    const url = `https://wa.me/?text=${encodeURIComponent(mensaje(m))}`;
    if (w) { w.opener = null; w.location.href = url; }
    await cargar();
  };

  const quitar = async (m: Miembro) => {
    if (!window.confirm(m.soy_yo ? "¿Salir del equipo de esta empresa?" : `¿Quitar a ${m.nombre || m.email} del equipo?`)) return;
    const { error } = await supabase.rpc("equipo_quitar", { p_id: m.id });
    if (error) return void toast.error("No se pudo quitar. Intenta otra vez.");
    if (m.soy_yo) { window.location.href = "/"; return; }
    toast.success("Ya no está en el equipo.");
    void cargar();
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
    <div className="min-w-0">
      <Subtitulo titulo="Equipo" sub="Todos ven los mismos candidatos, vacantes y entrevistas. Cada quien entra con su correo, y el historial dice quién hizo cada cambio." />
      {lista === null ? <Esqueleto filas={2} /> : (
        <ul className={`${hoja} divide-y divide-border`}>
          <li className="flex items-center gap-4 p-4 sm:px-5">
            <Persona nombre={p.empresa.contacto_nombre || p.empresa.nombre} />
            <div className="min-w-0 flex-1"><p className="truncate font-bold">{p.empresa.contacto_nombre || "Titular de la cuenta"}{p.yo.dueno && <span className="font-normal text-muted-foreground"> (tú)</span>}</p><p className="truncate text-[15px] text-muted-foreground">{p.yo.dueno ? p.yo.correo : p.empresa.contacto_email}</p><p className="mt-0.5 text-[15px]">{semana()}</p></div>
            <span className="text-[15px] font-semibold text-muted-foreground">Titular</span>
          </li>
          {lista.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:px-5">
              <Persona nombre={m.nombre || m.email} />
              <div className="min-w-0 flex-1"><p className="truncate font-bold">{m.nombre || m.email.split("@")[0]}{m.soy_yo && <span className="font-normal text-muted-foreground"> (tú)</span>}</p><p className="truncate text-[15px] text-muted-foreground">{m.email}</p>{m.estado === "activo" && <p className="mt-0.5 text-[15px]">{semana(m.email.split("@")[0])}</p>}{m.estado === "pendiente" && correoConError(m.email) && <p className="mt-0.5 text-[15px] font-semibold text-destructive">Este correo parece tener un error (¿{correoConError(m.email)}?). Quítalo e invita el correcto.</p>}</div>
              {m.estado === "activo" ? <span className="text-[15px] font-semibold text-success">Activo</span> : (
                <span className="flex items-center">
                  <span className="mr-1 text-[15px] font-semibold text-[#8a5200]">Falta que entre</span>
                  {p.yo.dueno && <>
                    <a href={`https://wa.me/?text=${encodeURIComponent(mensaje(m))}`} target="_blank" rel="noopener noreferrer" aria-label={`Enviarle el enlace a ${m.nombre || m.email} por WhatsApp`} title="Enviar por WhatsApp" className="grid size-11 place-items-center rounded-xl text-[#15803d] hover:bg-[#15803d]/10"><MessageCircle className="size-5" /></a>
                    <button type="button" onClick={() => { void navigator.clipboard.writeText(enlace(m)).then(() => toast.success("Enlace copiado")); }} aria-label="Copiar el enlace para entrar" title="Copiar enlace" className="grid size-11 place-items-center rounded-xl text-muted-foreground hover:bg-muted"><Copy className="size-5" /></button>
                  </>}
                </span>
              )}
              {(p.yo.dueno || m.soy_yo) && <button type="button" onClick={() => void quitar(m)} aria-label={m.soy_yo ? "Salir del equipo" : `Quitar a ${m.nombre || m.email}`} title={m.soy_yo ? "Salir del equipo" : "Quitar"} className="grid size-11 place-items-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="size-5" /></button>}
            </li>
          ))}
        </ul>
      )}
      {!p.yo.dueno ? <p className="mt-4 text-[15px] text-muted-foreground">Eres parte del equipo de {p.empresa.nombre}. Solo el dueño de la cuenta agrega o quita personas.</p>
        : (lista?.length ?? 0) < limite ? (
          <form onSubmit={(e) => void invitar(e)} className={`${hoja} mt-4 p-5`}>
            <h3 className="font-extrabold">Agregar a alguien</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <label className="block"><span className={rotulo}>Nombre</span><input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} className={campoPanel} /></label>
              <label className="block"><span className={rotulo}>Correo</span><input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} maxLength={160} required className={campoPanel} /></label>
              <button type="submit" disabled={enviando} className={`${btnPrimario} min-h-12`}>{enviando && <Loader2 className="size-5 animate-spin" />} Invitar por WhatsApp</button>
            </div>
            {arreglo && <p className="mt-2 text-[15px]">¿Quisiste decir <button type="button" onClick={() => setCorreo(arreglo)} className="font-bold text-[#1557c4] underline underline-offset-4">{arreglo}</button>?</p>}
            <p className="mt-2 text-[15px] text-muted-foreground">Abrimos WhatsApp con el enlace para que entre. Crea su contraseña con ese correo y ya está dentro.</p>
          </form>
        ) : <p className="mt-4 text-[15px] text-muted-foreground">{pro ? "Llegaste a las 10 personas de tu plan." : PAGOS_ACTIVOS ? <>En Gratis puedes agregar 1 persona. <button type="button" onClick={() => p.ir("planes")} className="font-bold text-[#1557c4] hover:underline">Con el Plan Empresa, hasta 10</button>.</> : "Por ahora puedes agregar 1 persona de tu equipo. Para cambiarla, quita a la actual."}</p>}
    </div>
    <Actividad equipo={lista ?? []} />
    </div>
  );
}

/** «hoy», «ayer» o «jueves 17 de diciembre». */
const diaDe = (t: string, ahora: number) => {
  const d = (x: number) => { const y = new Date(x); return new Date(y.getFullYear(), y.getMonth(), y.getDate()).getTime(); };
  const dif = Math.round((d(ahora) - d(new Date(t).getTime())) / 864e5);
  return dif <= 0 ? "Hoy" : dif === 1 ? "Ayer" : new Date(t).toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long" });
};
/** Lo que se hizo, dicho como se lo contarías a alguien. */
const queHizo = (h: Evento, quien: string, puesto: string) => {
  const p = <strong className="font-bold">{quien}</strong>;
  if (h.tipo === "comentario") return <>escribió una nota sobre {p}: «{h.texto.length > 90 ? `${h.texto.slice(0, 88).trimEnd()}…` : h.texto}»</>;
  if (h.tipo === "evaluacion") return <>entrevistó a {p} con la guía: {h.texto.replace("Entrevista: ", "")}</>;
  if (h.tipo === "entrevista") return <>agendó la entrevista de {p}</>;
  if (h.tipo === "mensaje") return <>le escribió a {p}</>;
  if (h.tipo === "motivo") return <>apuntó por qué no sigue {p}: {h.texto.replace("Motivo: ", "")}</>;
  const a = h.texto.match(/«(.+?)»/)?.[1];
  if (a === "Contratados") return <>contrató a {p} para {puesto}</>;
  if (a === "Descartados" || a === "No siguen") return <>descartó a {p}</>;
  if (a) return <>pasó a {p} a «{a}»</>;
  return <>{h.texto[0]?.toLowerCase()}{h.texto.slice(1)} ({p})</>;
};

/** Qué ha hecho cada quien con los candidatos: así nadie repite el trabajo del otro. */
function Actividad({ equipo }: { equipo: Miembro[] }) {
  const p = usePanel();
  const ahora = useAhora();
  const [cuantos, setCuantos] = useState(10);
  const duena = p.empresa.contacto_nombre?.trim() || "Titular";
  const nombreDe = useCallback((por?: string) => (por ? equipo.find((m) => m.email.split("@")[0] === por)?.nombre || autorDe(por) : duena), [equipo, duena]);
  const todo = useMemo(() => p.candidatos.flatMap((c) => c.historial.map((h) => ({ h, c }))).sort((a, b) => b.h.t.localeCompare(a.h.t)).slice(0, 200), [p.candidatos]);
  if (!todo.length) return (
    <section aria-label="Lo último que hizo tu equipo" className="rounded-2xl border border-dashed border-[#14213a]/20 p-5 text-[15px]"><h3 className="font-extrabold">Lo último que hizo tu equipo</h3><p className="mt-1 text-muted-foreground">Cuando alguien revise, escriba o agende, sale aquí con su nombre y la hora.</p></section>
  );
  const lista = todo.slice(0, cuantos);
  return (
    <section aria-label="Lo último que hizo tu equipo" className={`${hoja} p-5`}>
      <h3 className="font-extrabold">Lo último que hizo tu equipo</h3>
      <ol className="mt-1">
        {lista.map(({ h, c }, i) => {
          const dia = diaDe(h.t, ahora), otro = i === 0 || dia !== diaDe(lista[i - 1]!.h.t, ahora), quien = nombreDe(h.por);
          return (
            <li key={`${c.id}-${h.t}-${i}`}>
              {otro && <p className="mt-4 text-sm font-bold text-muted-foreground first-letter:uppercase">{dia}</p>}
              <button type="button" onClick={() => p.abrir(c.id)} className="flex w-full items-start gap-3 rounded-lg py-2 text-left text-[15px] leading-snug hover:bg-[#14213a]/[0.03]">
                <Persona nombre={quien} className="mt-0.5 size-8 text-[12px]" />
                <span className="min-w-0 flex-1"><span className="font-bold">{primerNombre(quien)}</span> {queHizo(h, c.nombre, p.puesto(c.vacante_id))}<span className="block text-sm text-muted-foreground">{horaCorta(h.t)}</span></span>
              </button>
            </li>
          );
        })}
      </ol>
      {todo.length > cuantos && <button type="button" onClick={() => setCuantos((x) => x + 15)} className="mt-1 min-h-11 text-[15px] font-bold text-[#1557c4] hover:underline">Ver más</button>}
    </section>
  );
}
