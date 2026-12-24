import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Loader2, MapPin, Plus, X } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnPrimario, btnTexto, campoLista, campoPanel, Chip, hoja, Interruptor, rotulo, Titulo } from "@/components/panel/comun";
import { OpcionesCompartir } from "@/components/panel/Compartir";
import { usePanel, type CampoVacante } from "@/components/panel/contexto";
import { DesdeFlyer, type Leido } from "@/components/panel/DesdeFlyer";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { FormFichaConfidencial } from "@/components/site/FichaConfidencial";
import { supabase } from "@/integrations/supabase/client";
import { almacen } from "@/integrations/supabase/extras";
import { borrarAMedias, guardarAMedias, leerAMedias } from "@/lib/borrador-vacante";
import { claridad } from "@/lib/claridad";
import { areaPorTitulo } from "@/lib/clasificacion";
import { faltaEnFicha, fichaVacia, guardarFicha, leerFicha, nombreEnTexto, porVerificar, type Ficha } from "@/lib/confidencial";
import { areas, modalidades, opcionesExperiencia, provincias, tiposEmpleo } from "@/lib/data";
import { borradorVacio, type Borrador } from "@/lib/extraer";
import { COMPROMISOS, etiquetaCompromiso, revisarDiscriminacion, type Compromiso } from "@/lib/inclusion";
import { salarioMercado } from "@/lib/mercado";
import { marcaDe } from "@/lib/motivar-empresas";
import { PLANTILLAS_VACANTE } from "@/lib/plantillas-vacante";
import { nuevaId, SUGERIDAS, type Pregunta } from "@/lib/preguntas";
import { filaDesde } from "@/lib/publicar";
import { rowToVacante, SELECT, useVacantes, type Vacante, type VacanteRow } from "@/lib/vacantes";

const FUENTE = "Publicada por la empresa";
const PROVINCIAS = provincias.filter((p) => p !== "Toda República Dominicana");
const REQUISITOS = ["Bachiller", "Licenciatura en el área", "1 año de experiencia", "Manejo de Excel", "Licencia de conducir", "Disponibilidad de horario", "Residir cerca del trabajo"];
const en = (xs: readonly string[], v: string) => xs.includes(v);
const rd = (n: number) => `RD$${n.toLocaleString("es-DO")}`;

export function borradorDe(v: Vacante): Borrador {
  return {
    ...borradorVacio, titulo: v.titulo, empresa: v.empresa, provincia: v.provincia, modalidad: v.modalidad, tipo: v.tipo, experiencia: v.experiencia, area: v.area,
    salarioMin: v.salarioMin > 0 ? String(v.salarioMin) : "", salarioMax: v.salarioMax ? String(v.salarioMax) : "",
    descripcion: v.descripcion, requisitos: v.requisitos.join("\n"), fuente: FUENTE,
    ...(v.confidencial ? { confidencial: { ...v.confidencial } } : {}),
  };
}

type Paso = 1 | 2 | 3;
/** Lo que falta para seguir y en qué campo está. */
type Falta = { t: string; campo?: string };
const TITULOS: Record<Paso, string> = { 1: "¿Qué puesto buscas?", 2: "Cuéntanos del trabajo", 3: "Últimos detalles" };

/**
 * Publicar una vacante en tres pasos, con la vacante armándose al lado (igual que en la página de empresas).
 * Lo escrito se guarda solo: si se cierra la página, sigue donde iba. Para editar, todo está en una sola pantalla.
 */
export function PublicarEmpresa({ base, duplicar, campo }: { base: Vacante | null; duplicar: boolean; campo?: CampoVacante }) {
  const p = usePanel();
  const { empresa } = p;
  const qc = useQueryClient();
  const editar = duplicar ? null : base;
  const nueva = !base;
  const [medias] = useState(() => (nueva && !p.demo ? leerAMedias(empresa.id) : null));
  const inicial = (): Borrador => ({ ...borradorVacio, empresa: empresa.nombre, fuente: FUENTE, provincia: en(PROVINCIAS, empresa.provincia ?? "") ? empresa.provincia! : borradorVacio.provincia });
  const [b, setB] = useState<Borrador>(() => (base ? borradorDe(base) : { ...inicial(), ...medias?.b, area: medias?.b.area ?? (areaPorTitulo(medias?.b.titulo ?? "") || borradorVacio.area) }));
  const [preguntas, setPreguntas] = useState<Pregunta[]>(() => base?.preguntas ?? medias?.preguntas ?? []);
  const [compromisos, setCompromisos] = useState<Compromiso[]>(() => medias?.compromisos ?? COMPROMISOS.filter((c) => base?.categorias.includes(etiquetaCompromiso(c.id))).map((c) => c.id));
  const [paso, setPaso] = useState<Paso>(() => (duplicar ? 2 : medias?.b.descripcion ? medias.paso ?? 2 : 1));
  const [areaPropia, setAreaPropia] = useState(!!base);
  const [seguimos, setSeguimos] = useState(!!medias?.b.descripcion);
  const [guardando, setGuardando] = useState(false);
  const [mal, setMal] = useState<Falta | null>(null);
  const [listo, setListo] = useState<{ v: Vacante; estado: string } | null>(null);
  const [dudas, setDudas] = useState<Set<keyof Borrador>>(new Set());
  const [avisos, setAvisos] = useState<string[]>([]);
  const [varias, setVarias] = useState<Borrador[]>([]);
  const [flyer, setFlyer] = useState<{ blob: Blob; url: string } | null>(null);
  const [conFoto, setConFoto] = useState(true);
  const tituloPaso = useRef<HTMLHeadingElement>(null);
  const sueldo = useRef<HTMLInputElement>(null);
  // Confidencial: la ficha privada se llena con los datos de la cuenta y la persona los ajusta.
  const [conf, setConf] = useState(!!base?.confidencial);
  const [ficha, setFicha] = useState<Ficha>(() => ({ ...fichaVacia, empresa_real: empresa.nombre, responsable: empresa.contacto_nombre ?? "", correo_corporativo: empresa.contacto_email ?? "", telefono: empresa.contacto_telefono ?? "", sector: base?.confidencial?.sector ?? "", tamano: base?.confidencial?.tamano ?? "" }));

  useEffect(() => { if (editar?.confidencial) void leerFicha(editar.id).then((f) => { if (f) setFicha((x) => ({ ...x, ...f })); }); }, [editar?.id, editar?.confidencial]);
  // Viene de una sugerencia («Agregar sueldo», «Haz una pregunta»): cae justo en ese campo.
  useEffect(() => { const x = campo === "sueldo" ? sueldo.current : campo ? document.getElementById(campo) : null; x?.scrollIntoView({ block: "center" }); x?.focus({ preventScroll: true }); }, [campo]);
  // Se guarda sola mientras escribe (solo las nuevas, y nunca la ficha confidencial).
  useEffect(() => {
    if (!nueva || listo || p.demo) return;
    const t = window.setTimeout(() => guardarAMedias(empresa.id, { b, preguntas, compromisos, paso }), 400);
    return () => window.clearTimeout(t);
  }, [nueva, listo, p.demo, empresa.id, b, preguntas, compromisos, paso]);

  const { jobs } = useVacantes();
  const mercado = b.titulo.trim().length >= 4 ? salarioMercado(b.titulo, b.provincia, jobs, editar?.id) : null;
  const min = Number(b.salarioMin) || 0, max = Number(b.salarioMax) || 0;
  const oferta = min && max ? (min + max) / 2 : min;
  const excluye = revisarDiscriminacion(`${b.titulo}\n${b.descripcion}\n${b.requisitos}\n${preguntas.map((q) => q.texto).join("\n")}`);
  const revelan = conf ? nombreEnTexto(`${b.titulo}\n${b.descripcion}\n${b.requisitos}`, [empresa.nombre, ficha.empresa_real, ficha.consultora]) : [];
  const listaReq = b.requisitos.split("\n").map((r) => r.trim()).filter(Boolean);

  const pon = <K extends keyof Borrador>(k: K, v: Borrador[K]) => {
    setMal(null);
    setB((x) => ({ ...x, [k]: v, ...(k === "titulo" && !areaPropia ? { area: areaPorTitulo(String(v)) || x.area } : {}) }));
    setDudas((d) => { if (!d.has(k)) return d; const n = new Set(d); n.delete(k); return n; });
  };
  /** Lo que el lector dedujo del flyer se marca hasta que la empresa lo toque. */
  const duda = (k: keyof Borrador) => (dudas.has(k) ? " !border-[#e0a800] !bg-[#fff8dc]" : "");
  const llenar = (x: Borrador) => setB((a) => ({
    ...a, titulo: x.titulo || a.titulo, area: en(areas, x.area) ? x.area : a.area,
    provincia: en(PROVINCIAS, x.provincia) ? x.provincia : a.provincia, modalidad: en(modalidades, x.modalidad) ? x.modalidad : a.modalidad, tipo: en(tiposEmpleo, x.tipo) ? x.tipo : a.tipo,
    experiencia: en(opcionesExperiencia, x.experiencia) ? x.experiencia : a.experiencia, salarioMin: x.salarioMin || a.salarioMin, salarioMax: x.salarioMax || a.salarioMax,
    descripcion: x.descripcion || a.descripcion, requisitos: x.requisitos || a.requisitos,
  }));
  const alLeer = (l: Leido) => {
    llenar(l.b);
    setDudas(new Set(l.dudas));
    setAvisos(l.avisos);
    setVarias(l.varias.length > 1 ? l.varias : []);
    if (l.foto) { setFlyer((f) => { if (f) URL.revokeObjectURL(f.url); return l.foto; }); setConFoto(true); }
    toast.success("Listo. Compara los datos con tu flyer.");
    irA(2);
  };
  const usarEjemplo = (t: (typeof PLANTILLAS_VACANTE)[number]) => { setB((x) => ({ ...x, titulo: t.puesto, area: t.area, descripcion: t.descripcion, requisitos: t.requisitos.join("\n") })); irA(2); };
  const irA = (n: Paso) => { setMal(null); setPaso(n); window.scrollTo({ top: 0 }); requestAnimationFrame(() => tituloPaso.current?.focus({ preventScroll: true })); };
  const deCero = () => { borrarAMedias(empresa.id); setB(inicial()); setPreguntas([]); setCompromisos([]); setAreaPropia(false); setSeguimos(false); setFlyer(null); setAvisos([]); setVarias([]); setDudas(new Set()); setConf(false); setListo(null); irA(1); };

  /** null = todo bien. */
  const falta = (n: Paso): Falta | null => {
    if (n === 1) return b.titulo.trim().length < 3 ? { t: "Escribe el nombre del puesto.", campo: "p-titulo" } : null;
    if (n === 2) {
      if (max && min && max < min) return { t: "El sueldo «hasta» no puede ser menor que el «desde».", campo: "p-max" };
      if (b.descripcion.trim().length < 30) return { t: "Cuenta un poco más: con dos o tres líneas basta.", campo: "p-desc" };
      return excluye.length ? { t: "", campo: "p-excluye" } : null;
    }
    if (conf) {
      const f = faltaEnFicha(ficha, { sinContacto: true });
      if (f.length) return { t: `Para publicarla sin tu nombre falta ${f[0]}.` };
      if (revelan.length) return { t: `El texto dice «${revelan[0]}». Quítalo para no revelar la empresa.` };
    }
    return excluye.length ? { t: `Quita «${excluye[0]!.frase}»: ${excluye[0]!.motivo}` } : null;
  };
  /** Lleva a la persona al campo que falta y se lo dice ahí mismo, no en un aviso que desaparece. */
  const avisarFalta = (f: Falta) => {
    setMal(f);
    if (!f.campo) return void toast.error(f.t, { id: "publicar" });
    window.setTimeout(() => { const x = document.getElementById(f.campo!); x?.scrollIntoView({ block: "center", behavior: "smooth" }); x?.focus({ preventScroll: true }); }, 60);
  };
  const malDe = (campo: string) => (mal?.campo === campo ? <p role="alert" className="mt-1.5 text-[15px] font-semibold text-destructive">{mal.t}</p> : null);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const pasos: Paso[] = editar ? [1, 2, 3] : [paso];
    for (const n of pasos) { const f = falta(n); if (f) return avisarFalta(f); }
    if (!editar && paso < 3) return irA((paso + 1) as Paso);
    for (const n of [1, 2] as Paso[]) { const f = falta(n); if (f) { if (!editar) irA(n); return avisarFalta(f); } }
    setGuardando(true);
    // Sin «cómo aplicar»: la gente aplica en Enlace y llega a este panel.
    const limpias = preguntas.map((q) => ({ ...q, texto: q.texto.trim().slice(0, 200) })).filter((q) => q.texto.length >= 5);
    // Si vino de un flyer, la foto se guarda en la carpeta de la empresa y sale en la vacante.
    let imagen = "";
    if (flyer && conFoto && !editar && !conf && !p.demo) {
      const ruta = `${empresa.id}/flyer-${Date.now()}.jpg`;
      const { error } = await (await almacen()).from("empresas").upload(ruta, flyer.blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (!error) imagen = (await almacen()).from("empresas").getPublicUrl(ruta).data.publicUrl;
    }
    const confidencial = conf ? { sector: ficha.sector, tamano: ficha.tamano, verificada: !!editar?.confidencial?.verificada } : undefined;
    const basica = filaDesde({ ...b, empresa: empresa.nombre, fuente: FUENTE, fuenteUrl: "", aplicar: "", redes: false, imagen, confidencial });
    const fila = { ...basica, etiquetas: [...basica.etiquetas, ...compromisos.map(etiquetaCompromiso)], preguntas: limpias };
    const { data, error } = editar
      ? await supabase.from("vacantes").update(fila).eq("id", editar.id).select(SELECT).single()
      : await supabase.from("vacantes").insert({ ...fila, empresa_id: empresa.id, owner_id: p.uid, estado: conf && porVerificar(ficha) ? "revision" : "publicada" }).select(SELECT).single();
    if (error || !data) { setGuardando(false); return void toast.error(error?.message.includes("confidencial") ? error.message : "No se pudo guardar. Revisa tu internet e intenta otra vez. Lo que escribiste sigue aquí."); }
    const v = rowToVacante(data as unknown as VacanteRow);
    if (conf) {
      const { error: eFicha } = await guardarFicha(v.id, ficha);
      if (eFicha) {
        // Sin ficha no se publica: se deshace para no dejar una confidencial sin saber quién la publica.
        if (!editar) await supabase.from("vacantes").delete().eq("id", v.id);
        setGuardando(false);
        return void toast.error(eFicha.message.includes("correo_corporativo") ? "Usa el correo de tu empresa en la ficha confidencial." : "No se pudo guardar la ficha confidencial. Intenta otra vez.");
      }
    }
    await p.recargar();
    void qc.invalidateQueries({ queryKey: ["vacantes"] });
    setGuardando(false);
    if (v.estado === "rechazada") return void toast.error("No se publicó: no cumple las reglas de Enlace Laboral.", { description: "Por ejemplo, avisos de agencias de reclutamiento. Si crees que es un error, escríbenos a info@enlacelaboralrd.com.", duration: 12_000 });
    if (editar) { toast.success(v.estado === "revision" ? "Cambios guardados. Los revisamos y sale otra vez." : "Cambios guardados"); p.ir("vacantes", { vacante: v.id, etapa: "" }); return; }
    if (!p.demo) borrarAMedias(empresa.id);
    setListo({ v, estado: conf && porVerificar(ficha) ? "verificar" : v.estado });
    window.scrollTo({ top: 0 });
  };

  if (listo) return <Publicada {...listo} onOtra={deCero} />;

  /* ───── Las tres partes del formulario ───── */

  const partePuesto = (
    <div>
      {editar && <label htmlFor="p-titulo" className={rotulo}>Puesto</label>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input id="p-titulo" value={b.titulo} onChange={(e) => pon("titulo", e.target.value)} maxLength={120} aria-label="Puesto" placeholder="Ej.: Auxiliar de almacén" className={editar ? campoPanel : `min-h-14 w-full min-w-0 rounded-2xl border-2 border-[#14213a]/20 bg-surface px-5 text-lg font-semibold outline-none placeholder:font-normal focus:border-[#1d6ff2]${duda("titulo")}`} />
        {!editar && <button type="submit" className={`${btnPrimario} min-h-14 rounded-2xl px-8 text-lg`}>Continuar</button>}
      </div>
      {malDe("p-titulo")}
      {!editar && (
        <>
          <p className="mt-4 text-[15px] text-muted-foreground">O empieza con un ejemplo y cámbialo a tu gusto:</p>
          <div className="mt-2 flex flex-wrap gap-2">{PLANTILLAS_VACANTE.slice(0, 7).map((t) => <button key={t.puesto} type="button" onClick={() => usarEjemplo(t)} className="min-h-10 rounded-full border border-[#14213a]/20 px-3.5 text-[15px] font-semibold hover:border-[#1d6ff2] hover:text-[#1557c4]">{t.puesto}</button>)}</div>
          {p.vacantes.length > 0 && (
            <label className="mt-5 block"><span className={rotulo}>Repetir una que ya publicaste</span>
              <select value="" onChange={(e) => { const v = p.vacante(e.target.value); if (v) p.editarVacante(v, { duplicar: true }); }} className={campoLista}><option value="">Elige una</option>{p.vacantes.slice(0, 60).map((v) => <option key={v.id} value={v.id}>{v.titulo}</option>)}</select>
            </label>
          )}
          <p className="my-6 flex items-center gap-4 text-[15px] font-semibold text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">o más rápido</p>
          <DesdeFlyer onLeido={alLeer} />
        </>
      )}
    </div>
  );

  const parteTrabajo = (
    <div className="space-y-6">
      {(avisos.length > 0 || dudas.size > 0 || varias.length > 1) && (
        <div className="rounded-2xl bg-[#fff6d1] p-4 text-[15px] text-[#3d2f00]">
          <div className="flex gap-4">
            {flyer && <a href={flyer.url} target="_blank" rel="noopener noreferrer" className="shrink-0"><img src={flyer.url} alt="Tu flyer (tócalo para verlo grande)" className="h-24 w-20 rounded-lg object-cover" /></a>}
            <div className="min-w-0 flex-1">
              <p className="font-extrabold">Compara con tu flyer</p>
              {dudas.size > 0 && <p className="mt-0.5">Lo que está en amarillo lo dedujimos: confírmalo o cámbialo.</p>}
              {avisos.length > 0 && <ul className="mt-1 list-disc space-y-0.5 pl-5">{avisos.slice(0, 4).map((a) => <li key={a}>{a}</li>)}</ul>}
            </div>
          </div>
          {varias.length > 1 && <div className="mt-3 border-t border-[#3d2f00]/15 pt-3"><p className="font-bold">Tu flyer trae {varias.length} puestos. Publica uno a la vez:</p><div className="mt-2 flex flex-wrap gap-2">{varias.map((v, i) => <button key={`${v.titulo}-${i}`} type="button" aria-pressed={b.titulo === v.titulo} onClick={() => llenar(v)} className={`min-h-10 rounded-full px-4 font-bold ${b.titulo === v.titulo ? "bg-[#0a2f5c] text-white" : "bg-white"}`}>{v.titulo}</button>)}</div></div>}
        </div>
      )}
      <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
        <Sel id="p-prov" t="Dónde" v={b.provincia} f={(v) => pon("provincia", v)} op={PROVINCIAS} extra={duda("provincia")} />
        <Sel id="p-area" t="Área" v={b.area} f={(v) => { setAreaPropia(true); pon("area", v); }} op={areas} extra={duda("area")} />
      </div>
      <Grupo t="Modalidad" v={b.modalidad} f={(v) => pon("modalidad", v)} op={modalidades} duda={dudas.has("modalidad")} />
      <Grupo t="Jornada" v={b.tipo} f={(v) => pon("tipo", v)} op={tiposEmpleo} duda={dudas.has("tipo")} />
      <Grupo t="Experiencia" v={b.experiencia} f={(v) => pon("experiencia", v)} op={opcionesExperiencia} duda={dudas.has("experiencia")} />

      <fieldset>
        <legend className={rotulo}>Sueldo al mes</legend>
        <div className="grid grid-cols-2 gap-3">
          {([["salarioMin", "Desde", b.salarioMin], ["salarioMax", "Hasta", b.salarioMax]] as const).map(([k, t, v]) => (
            <label key={k} className="relative block"><span className="sr-only">{t}</span><span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">RD$</span><input ref={k === "salarioMin" ? sueldo : undefined} id={k === "salarioMin" ? "p-min" : "p-max"} inputMode="numeric" value={v ? Number(v).toLocaleString("en-US") : ""} onChange={(e) => pon(k, e.target.value.replace(/\D/g, "").slice(0, 7))} placeholder={k === "salarioMin" ? "desde" : "hasta"} className={`${campoPanel} pl-13 tabular-nums${duda(k)}`} /></label>
          ))}
        </div>
        {malDe("p-max")}
        {mercado ? (
          <p className="mt-2 text-[15px]">Puestos parecidos{mercado.provincia ? ` en ${b.provincia}` : ""} pagan entre <strong>{rd(mercado.bajo)}</strong> y <strong>{rd(mercado.alto)}</strong>.{" "}
            {oferta > 0 ? <span className={oferta < mercado.bajo ? "font-semibold text-[#8a5200]" : "font-semibold text-success"}>{oferta < mercado.bajo ? "Tu oferta está por debajo: puede que aplique menos gente." : oferta > mercado.alto ? "Tu oferta está por encima: atrae a los mejores." : "Tu oferta está dentro de lo normal."}</span> : <span className="text-muted-foreground">Según {mercado.n} vacantes publicadas en Enlace.</span>}</p>
        ) : <p className="mt-2 text-[15px] text-muted-foreground">Es lo primero que la gente busca. Con sueldo aplican personas que sí aceptan la oferta.</p>}
      </fieldset>

      <div>
        <label className={rotulo} htmlFor="p-desc">Qué hará la persona</label>
        <textarea id="p-desc" value={b.descripcion} onChange={(e) => pon("descripcion", e.target.value)} rows={6} maxLength={4000} placeholder="Escríbelo como se lo contarías a alguien: sus tareas, el horario y lo que ofreces." className={`${campoPanel} !h-auto py-3 leading-relaxed${duda("descripcion")}`} />
        {malDe("p-desc")}
      </div>
      <div>
        <label className={rotulo} htmlFor="p-req">Qué necesita tener <span className="font-normal text-muted-foreground">(una cosa por línea)</span></label>
        <textarea id="p-req" value={b.requisitos} onChange={(e) => pon("requisitos", e.target.value)} rows={Math.max(3, Math.min(8, listaReq.length + 1))} maxLength={3000} className={`${campoPanel} !h-auto py-3 leading-relaxed${duda("requisitos")}`} />
        <div className="mt-2 flex flex-wrap gap-2">{REQUISITOS.filter((r) => !listaReq.some((x) => x.toLowerCase().includes(r.toLowerCase()))).slice(0, 5).map((r) => <button key={r} type="button" onClick={() => pon("requisitos", [...listaReq, r].join("\n"))} className="inline-flex min-h-10 items-center gap-1 rounded-full border border-dashed border-[#1d6ff2]/50 px-3 text-[15px] font-semibold text-[#1557c4] hover:bg-[#1d6ff2]/5"><Plus className="size-4" aria-hidden="true" /> {r}</button>)}</div>
        {excluye.length > 0 && (
          <div id="p-excluye" tabIndex={-1} role="alert" className={`mt-3 rounded-xl border bg-destructive/5 p-4 text-[15px] outline-none ${mal?.campo === "p-excluye" ? "border-2 border-destructive" : "border-destructive/30"}`}>
            <p className="font-extrabold text-destructive">Cambia esto antes de publicar</p>
            <ul className="mt-1 space-y-1">{excluye.map((x) => <li key={x.frase}><strong>«{x.frase}»</strong>: {x.motivo}</li>)}</ul>
            <p className="mt-2 text-sm text-muted-foreground">El Código de Trabajo (Principio VII) prohíbe excluir por sexo, edad, raza, origen, religión u opinión. Pide lo que el puesto necesita de verdad.</p>
          </div>
        )}
      </div>
    </div>
  );

  const parteDetalles = (
    <div className="space-y-7">
      <fieldset id="p-preguntas" tabIndex={-1} className="outline-none">
        <legend className={rotulo}>Pregúntales algo al aplicar <span className="font-normal text-muted-foreground">(hasta 3)</span></legend>
        <p className="text-[15px] text-muted-foreground">Así sabes de una vez quién cumple lo indispensable.</p>
        {preguntas.length > 0 && (
          <ul className="mt-3 space-y-3">
            {preguntas.map((q, i) => {
              const cambia = (x: Partial<Pregunta>) => setPreguntas((ps) => ps.map((y) => (y.id === q.id ? { ...y, ...x } : y)));
              return (
                <li key={q.id} className="rounded-xl bg-background p-3">
                  <div className="flex items-start gap-1">
                    <input value={q.texto} onChange={(e) => cambia({ texto: e.target.value })} maxLength={200} placeholder="Escribe tu pregunta" aria-label={`Pregunta ${i + 1}`} className={campoPanel} />
                    <button type="button" onClick={() => setPreguntas((ps) => ps.filter((x) => x.id !== q.id))} aria-label="Quitar esta pregunta" className="grid size-12 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted"><X className="size-5" /></button>
                  </div>
                  <label className="mt-2 flex flex-wrap items-center gap-2 text-[15px]">Busco que responda
                    <select value={q.tipo === "texto" ? "texto" : q.esperada ?? "igual"} onChange={(e) => { const v = e.target.value; cambia(v === "texto" ? { tipo: "texto", esperada: undefined } : { tipo: "si_no", esperada: v === "igual" ? undefined : (v as "si" | "no") }); }} className="pnl-lista min-h-11 rounded-lg border border-[#14213a]/20 bg-surface pl-3 font-bold"><option value="si">Sí</option><option value="no">No</option><option value="igual">Sí o no, me da igual</option><option value="texto">Con sus palabras</option></select>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        {preguntas.length < 3 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGERIDAS.filter((s) => !preguntas.some((q) => q.texto === s.texto)).slice(0, 4).map((s) => <button key={s.texto} type="button" onClick={() => setPreguntas((ps) => [...ps, { id: nuevaId(), ...s }])} className="inline-flex min-h-10 items-center gap-1 rounded-2xl border border-dashed border-[#1d6ff2]/50 px-3 py-1.5 text-left text-[15px] font-semibold text-[#1557c4] hover:bg-[#1d6ff2]/5"><Plus className="size-4 shrink-0" aria-hidden="true" /> {s.texto}</button>)}
            <button type="button" onClick={() => setPreguntas((ps) => [...ps, { id: nuevaId(), texto: "", tipo: "si_no", esperada: "si" }])} className={`${btnTexto} min-h-10 px-2`}>Escribir la mía</button>
          </div>
        )}
      </fieldset>

      <fieldset className="border-t border-border pt-6">
        <legend className="sr-only">A quién quieres animar a aplicar</legend>
        <p className={rotulo}>¿A quién quieres animar a aplicar? <span className="font-normal text-muted-foreground">(opcional)</span></p>
        <p className="text-[15px] text-muted-foreground">Sale en tu vacante, y quien busca con estos filtros la encuentra.</p>
        <div className="mt-3 flex flex-wrap gap-2">{COMPROMISOS.map((c) => { const si = compromisos.includes(c.id); return <Chip key={c.id} activa={si} onClick={() => setCompromisos((xs) => (si ? xs.filter((x) => x !== c.id) : [...xs, c.id]))}>{c.t}</Chip>; })}</div>
      </fieldset>

      {flyer && !conf && !editar && <div className="border-t border-border pt-5"><Interruptor activo={conFoto} onCambio={setConFoto} t="Mostrar la foto del flyer en la vacante" /></div>}
      <div className="border-t border-border pt-5">
        <Interruptor activo={conf} onCambio={setConf} t="Publicar sin mostrar el nombre de mi empresa" d="Los candidatos no lo ven. Enlace sí necesita saber quién publica, para protegerlos de estafas." />
        {conf && (
          <div className="mt-4">
            <FormFichaConfidencial f={ficha} set={(c) => setFicha((x) => ({ ...x, ...c }))} conContacto={false} />
            <p className="mt-2 text-sm text-muted-foreground">Las personas aplican aquí y te llegan a Candidatos. Tú decides cuándo decirles el nombre, por ejemplo al invitarlas a la entrevista.</p>
            {revelan.length > 0 && <p role="alert" className="mt-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-[15px] font-semibold text-destructive">El texto dice «{revelan.join("», «")}». Quítalo para no revelar la empresa.</p>}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <Titulo titulo={editar ? "Editar vacante" : duplicar ? "Nueva vacante a partir de otra" : "Publicar vacante"} sub={editar ? undefined : "Gratis. Las personas aplican sin crear cuenta y te llegan a este panel."} />
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-10">
        <form onSubmit={(e) => void enviar(e)} noValidate className={`${hoja} p-5 sm:p-8`}>
          {editar ? <div className="space-y-8">{partePuesto}{parteTrabajo}<div className="border-t border-border pt-7">{parteDetalles}</div></div> : (
            <>
              <div className="flex items-center gap-3">
                <div className="flex flex-1 gap-1.5" aria-hidden="true">{[1, 2, 3].map((n) => <span key={n} className="h-2 flex-1 overflow-hidden rounded-full bg-[#14213a]/10"><span className={`block h-full origin-left rounded-full bg-[#1d6ff2] transition-transform duration-500 ${n <= paso ? "scale-x-100" : "scale-x-0"}`} /></span>)}</div>
                <p className="text-[15px] font-bold text-muted-foreground">Paso {paso} de 3</p>
              </div>
              {seguimos && <p role="status" className="mt-4 flex flex-wrap items-center justify-between gap-x-4 rounded-xl bg-[#1d6ff2]/[0.08] px-4 py-1.5 text-[15px]">Seguimos donde ibas. <button type="button" onClick={deCero} className={btnTexto}>Empezar de cero</button></p>}
              <h2 ref={tituloPaso} tabIndex={-1} className="mb-5 mt-5 text-2xl font-extrabold leading-tight tracking-tight outline-none">{TITULOS[paso]}</h2>
              <div key={paso} className="vista-entra">{paso === 1 ? partePuesto : paso === 2 ? parteTrabajo : parteDetalles}</div>
            </>
          )}
          {(editar || paso > 1) && (
            <div className="mt-8 flex gap-3">
              <button type="button" disabled={guardando} onClick={() => (editar ? p.ir("vacantes", { vacante: editar.id, etapa: "" }) : irA((paso - 1) as Paso))} className={`${btnLinea} min-h-14 rounded-2xl px-5`}>{editar ? "Cancelar" : <><ArrowLeft className="size-5" aria-hidden="true" /> Atrás</>}</button>
              <button type="submit" disabled={guardando} className={`${btnPrimario} min-h-14 flex-1 rounded-2xl text-lg`}>{guardando && <Loader2 className="size-5 animate-spin" />}{editar ? "Guardar cambios" : paso === 2 ? "Continuar" : guardando ? "Publicando…" : "Publicar gratis"}</button>
            </div>
          )}
        </form>
        <VistaPrevia b={b} conf={conf} sector={ficha.sector} />
      </div>
    </>
  );
}

/** Así la verá la gente. Se arma mientras la empresa escribe y dice qué dato le falta. */
function VistaPrevia({ b, conf, sector }: { b: Borrador; conf: boolean; sector: string }) {
  const { empresa } = usePanel();
  const logo = marcaDe(empresa.marca).logo;
  const min = Number(b.salarioMin) || 0, max = Number(b.salarioMax) || 0;
  const req = b.requisitos.split("\n").map((r) => r.trim()).filter(Boolean);
  const c = claridad({ salarioMin: min, empresa: conf ? "Empresa no indicada" : empresa.nombre, requisitos: req, descripcion: b.descripcion, aplicar: "", fuente: FUENTE, fuenteUrl: "" } as unknown as Vacante);
  const resumen = b.descripcion.split("\n").map((l) => l.replace(/^\s*[-•*]\s*/, "").trim()).find((l) => l.length > 12);
  const DICE: Record<string, string> = { "Salario publicado": "el sueldo", "Empresa identificada": "quién contrata", "Requisitos claros": "lo que pides", "Funciones u horario": "qué hará la persona" };
  const falta = c.falta.map((f) => DICE[f] ?? f.toLowerCase());
  return (
    <aside aria-label="Vista previa de tu vacante" className={`lg:sticky lg:top-24 ${b.titulo.trim() ? "" : "hidden lg:block"}`}>
      <p className="mb-2.5 text-[15px] font-bold">Así la verá la gente</p>
      <div className="overflow-hidden rounded-[1.25rem] border border-border bg-surface shadow-[0_18px_40px_-28px_rgb(7_26_51/0.55)]">
        <div className="h-1.5 bg-[#ffd84d]" aria-hidden="true" />
        <div className="p-5">
          <div className="flex items-start gap-3.5">
            {!conf && logo ? <img src={logo} alt="" className="size-12 shrink-0 rounded-full border border-border bg-white object-contain" /> : <EmpresaAvatar nombre={conf ? "" : empresa.nombre} className="size-12 text-xl" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] text-muted-foreground">{conf ? `Empresa confidencial${sector ? `, ${sector.toLowerCase()}` : ""}` : empresa.nombre}</p>
              <p className={`line-clamp-3 break-words text-xl font-extrabold leading-tight ${b.titulo.trim() ? "" : "text-muted-foreground"}`}>{b.titulo.trim() || "Tu puesto aquí"}</p>
            </div>
          </div>
          <p className={`mt-4 text-lg font-extrabold ${min ? "text-success" : "text-muted-foreground"}`}>{min ? (max > min ? `${rd(min)} a ${rd(max)}` : rd(min)) : "Sin sueldo publicado"}</p>
          <p className="mt-1.5 flex items-start gap-1.5 text-[15px]"><MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" /> {b.provincia}, {b.modalidad.toLowerCase()}, {b.tipo.toLowerCase()}</p>
          {resumen ? <p className="mt-3 line-clamp-3 break-words text-[15px] leading-relaxed text-muted-foreground">{resumen}</p> : <div className="mt-4 space-y-2" aria-hidden="true"><span className="block h-2.5 rounded-full bg-[#14213a]/[0.08]" /><span className="block h-2.5 w-4/5 rounded-full bg-[#14213a]/[0.08]" /></div>}
        </div>
        <div className="border-t border-border bg-background px-5 py-4">
          <div className="flex gap-1.5" role="img" aria-label={`${c.puntos} de ${c.total} datos clave`}>{Array.from({ length: c.total }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full transition-colors duration-500 ${i < c.puntos ? "bg-success" : "bg-[#14213a]/15"}`} />)}</div>
          <p className="mt-2 text-[15px]">{falta.length === 0 ? <span className="flex items-start gap-1.5 font-bold text-success"><Check className="mt-0.5 size-5 shrink-0" strokeWidth={3} aria-hidden="true" /> Lleva el sello «Vacante clara» y sale primero entre las de su día.</span> : <>Dile a la gente <strong>{falta.length > 1 ? `${falta.slice(0, -1).join(", ")} y ${falta[falta.length - 1]}` : falta[0]}</strong> para ganar el sello «Vacante clara».</>}</p>
        </div>
      </div>
    </aside>
  );
}

/** Publicada: lo que más candidatos trae ahora es compartirla, así que eso es lo que se ofrece. */
function Publicada({ v, estado, onOtra }: { v: Vacante; estado: string; onOtra: () => void }) {
  const p = usePanel();
  const visible = estado === "publicada";
  return (
    <div className="mx-auto max-w-xl py-4 text-center sm:py-8">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-success text-white"><svg viewBox="0 0 24 24" className="size-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className="fx-check" d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
      <h1 className="mt-5 text-balance font-display text-[1.6rem] font-extrabold leading-tight tracking-tight sm:text-[2rem]">{visible ? "Tu vacante ya se ve" : "Recibimos tu vacante"}</h1>
      <p className="mx-auto mt-2 max-w-md text-muted-foreground">{visible ? `«${v.titulo}» está publicada por 30 días. Cuando alguien aplique, llega a Candidatos.`
        : estado === "verificar" ? "Como el correo es personal, te llamamos o te escribimos por WhatsApp para confirmar la empresa. Sale publicada al confirmarlo."
        : "La revisamos y sale publicada cuando la aprobemos, casi siempre en menos de 24 horas."}</p>
      {visible && <div className={`${hoja} mt-7 p-5 text-left sm:p-6`}><h2 className="mb-4 text-lg font-extrabold">Ahora compártela: así llega gente desde hoy</h2><OpcionesCompartir v={v} /></div>}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => p.ir("inicio")} className={visible ? btnLinea : btnPrimario}>Ir al inicio</button>
        <button type="button" onClick={onOtra} className={btnLinea}>Publicar otra</button>
      </div>
    </div>
  );
}

function Sel({ id, t, v, f, op, extra = "" }: { id: string; t: string; v: string; f: (v: string) => void; op: readonly string[]; extra?: string }) {
  return (
    <div>
      <label className={rotulo} htmlFor={id}>{t}</label>
      <select id={id} value={v} onChange={(e) => f(e.target.value)} className={campoLista + extra}>{!op.includes(v) && v && <option value={v}>{v}</option>}{op.map((o) => <option key={o} value={o}>{o}</option>)}</select>
    </div>
  );
}

function Grupo({ t, v, f, op, duda }: { t: string; v: string; f: (v: string) => void; op: readonly string[]; duda?: boolean }) {
  return (
    <fieldset className={duda ? "-m-2 rounded-xl bg-[#fff8dc] p-2" : ""}>
      <legend className={rotulo}>{t}</legend>
      <div className="flex flex-wrap gap-2">{[...(v && !op.includes(v) ? [v] : []), ...op].map((o) => <Chip key={o} activa={v === o} onClick={() => f(o)}>{o === "No indica" ? "No la pido" : o}</Chip>)}</div>
    </fieldset>
  );
}
