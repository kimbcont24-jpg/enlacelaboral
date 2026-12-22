import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, ExternalLink, Megaphone, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Interruptor, Kpi, Tarjeta, campo, rotulo } from "@/components/admin/comun";
import { TarjetaMarca, TarjetaRecluta, LogoMarca } from "@/components/site/EspacioMarca";
import { esDolor, nombreDolor, PIEZAS_GH } from "@/lib/aliado-gh";
import { areas } from "@/lib/data";
import {
  ESPACIOS, NST_EJEMPLO, anuncioRecluta, destinoVacio, enPrueba, ganchoVacio, enlaceCon, marcaVacia, marcasPorDefecto, ponerPrueba, slug, useConfigMarcas, useGuardarMarcas, useMetricasMarcas, vigente,
  type ConfigMarcas, type Destino, type Gancho, type Marca, type Publico, type TipoMarca,
} from "@/lib/espacios-marcas";

const PUBLICO: Record<Publico, string> = { candidatos: "Quienes buscan empleo", empresas: "Empresas y GH", ambos: "Ambos públicos" };
const pct = (c: number, v: number) => (v > 0 ? `${((c / v) * 100).toFixed(1)} %` : "—");

/* ---------- Estado general y vista previa ---------- */

function Encabezado({ config, guardar, guardando }: { config: ConfigMarcas; guardar: (c: ConfigMarcas, aviso: string) => void; guardando: boolean }) {
  const [prueba, setPrueba] = useState(false);
  useEffect(() => { setPrueba(enPrueba()); }, []);
  const activas = config.marcas.filter(vigente).length;
  const espaciosOn = ESPACIOS.filter((e) => config.espacios[e.id]).length;
  const cambiarPrueba = (v: boolean) => { ponerPrueba(v); setPrueba(v); toast.success(v ? "Vista previa encendida: solo tú ves las marcas en el sitio" : "Vista previa apagada"); };

  return (
    <section className="relative overflow-hidden rounded-2xl bg-[#0a2f5c] p-6 text-white">
      <span aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-[#1d6ff2]/40 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-white/60"><Megaphone className="size-4" /> Espacios de marcas</p>
          <h2 className="mt-2 text-2xl font-extrabold">Impulsa tus marcas con el tráfico de Enlace</h2>
          <p className="mt-1.5 text-sm text-white/75">Agrega marcas con su enlace, elige dónde salen y enciéndelas o apágalas con un botón. Hoy son tus proyectos; mañana, espacios que puedes vender.</p>
          <p className="mt-3 text-sm text-white/85"><strong>{activas}</strong> {activas === 1 ? "marca activa" : "marcas activas"} · <strong>{espaciosOn}</strong> de {ESPACIOS.length} espacios encendidos</p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/60">En el sitio</p>
            <p className={`text-lg font-extrabold ${config.activo ? "text-[#7dffb8]" : "text-[#ffd84d]"}`}>{config.activo ? "Encendido" : "Apagado"}</p>
          </div>
          <Interruptor activo={config.activo} etiqueta="Mostrar marcas en el sitio" deshabilitado={guardando} onCambio={(v) => guardar({ ...config, activo: v }, v ? "Marcas encendidas en el sitio" : "Marcas apagadas: ya no sale ninguna")} />
        </div>
      </div>

      <div className="relative mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-white/[0.07] p-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-bold">{prueba ? <Eye className="size-4" /> : <EyeOff className="size-4" />} Vista previa solo para ti</p>
          <p className="mt-0.5 text-sm text-white/70">Mira cómo se ven en el sitio aunque estén apagadas. Solo en este navegador; no cuenta vistas ni clics.</p>
        </div>
        <Interruptor activo={prueba} etiqueta="Vista previa solo para mí" onCambio={cambiarPrueba} />
      </div>
      {(prueba || config.activo) && (
        <div className="relative mt-3 flex flex-wrap gap-2 text-sm">
          {[["/vacantes", "Listado de vacantes"], ["/gestion-humana", "Gestión Humana"], ["/empresas", "Página para empresas"], ["/blog", "Blog"]].map(([h, t]) => (
            <a key={h} href={h} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-2 font-bold text-[#0a2f5c] hover:bg-[#e8eef6]">{t} <ExternalLink className="size-3.5" /></a>
          ))}
          <span className="self-center text-white/70">Para ver «Después de aplicar», abre una vacante y aplica de prueba.</span>
        </div>
      )}
    </section>
  );
}

/* ---------- Números ---------- */

function Numeros({ config }: { config: ConfigMarcas }) {
  const [dias, setDias] = useState(30);
  const q = useMetricasMarcas(dias);
  // Lo que tocan en la radiografía de /gestion-humana no es una visita a la marca: va en su propia tabla.
  const filas = (q.data ?? []).filter((f) => !esDolor(f.marca));
  const dolores = new Map<string, number>();
  for (const f of q.data ?? []) if (esDolor(f.marca)) dolores.set(nombreDolor(f.marca), (dolores.get(nombreDolor(f.marca)) ?? 0) + f.clics);
  // Las líneas por área se cuentan como «marca--línea».
  const nombre = (id: string) => {
    // «…--emp» son los clics de la puerta de empresas (reclutadores); «…--g-xxx» es un gancho.
    const partes = id.split("--");
    const emp = partes.length > 1 && partes[partes.length - 1] === "emp";
    if (emp) partes.pop();
    const [mid, lid] = partes;
    const cola = emp ? " → clics de reclutadores" : "";
    const m = config.marcas.find((x) => x.id === mid);
    if (!m) return id;
    if (!lid) return (m.destinos.length ? `${m.nombre} · mensaje general` : m.nombre) + cola;
    if (lid.startsWith("g-")) return `${m.nombre} · gancho «${m.ganchos.find((g) => g.id === lid.slice(2))?.boton || lid.slice(2)}»`;
    return `${m.nombre} · ${m.destinos.find((d) => d.id === lid)?.nombre ?? PIEZAS_GH[lid] ?? lid}${cola}`;
  };
  const espacioNombre = (id: string) => ESPACIOS.find((e) => e.id === id)?.nombre ?? id;
  const sumar = (clave: "marca" | "espacio") => {
    const m = new Map<string, { vistas: number; clics: number }>();
    for (const f of filas) { const x = m.get(f[clave]) ?? { vistas: 0, clics: 0 }; x.vistas += f.vistas; x.clics += f.clics; m.set(f[clave], x); }
    return [...m.entries()].sort((a, b) => b[1].clics - a[1].clics || b[1].vistas - a[1].vistas);
  };
  const v = filas.reduce((a, f) => a + f.vistas, 0);
  const c = filas.reduce((a, f) => a + f.clics, 0);

  return (
    <Tarjeta titulo="Cómo les va" ayuda="Vistas: veces que la marca apareció en pantalla (una por visita). Clics: veces que alguien tocó el botón. Las filas «clics de reclutadores» son los toques en la puerta de empresas; no tienen vistas propias porque comparten la tarjeta. Cada enlace lleva su seguimiento (utm_source=enlacelaboral) para verlo también en la analítica de cada marca.">
      <div className="flex flex-wrap gap-2">
        {[7, 30, 90].map((d) => <Button key={d} size="sm" variant={dias === d ? "secondary" : "ghost"} onClick={() => setDias(d)}>{d} días</Button>)}
      </div>
      {q.isError ? (
        <p className="mt-4 rounded-xl bg-[#ffd84d]/20 p-3 text-sm">El contador todavía no está listo en la base de datos. Las marcas funcionan igual; los números empiezan a contar cuando se active.</p>
      ) : (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Kpi titulo="Vistas" valor={v.toLocaleString("es-DO")} />
            <Kpi titulo="Clics" valor={c.toLocaleString("es-DO")} tono={c > 0 ? "bien" : "normal"} />
            <Kpi titulo="De cada 100 que la ven, tocan" valor={pct(c, v)} nota="Arriba de 1 % ya es bueno en anuncios" />
          </div>
          {filas.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{config.activo ? "Todavía no hay vistas en este período." : "Aún no hay números: las marcas están apagadas en el sitio."}</p>
          ) : (
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              {([["marca", "Por marca y línea", nombre], ["espacio", "Por espacio", espacioNombre]] as const).map(([k, t, fn]) => (
                <div key={k}>
                  <p className={rotulo}>{t}</p>
                  <table className="mt-2 w-full text-sm">
                    <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1.5 font-semibold"> </th><th className="py-1.5 text-right font-semibold">Vistas</th><th className="py-1.5 text-right font-semibold">Clics</th><th className="py-1.5 text-right font-semibold">%</th></tr></thead>
                    <tbody className="divide-y divide-border">
                      {sumar(k).map(([id, x]) => <tr key={id}><td className="py-2 font-semibold">{fn(id)}</td><td className="py-2 text-right tabular-nums">{x.vistas}</td><td className="py-2 text-right tabular-nums">{x.clics}</td><td className="py-2 text-right tabular-nums text-muted-foreground">{pct(x.clics, x.vistas)}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              ))}
              {dolores.size > 0 && (
                <div>
                  <p className={rotulo}>Dónde le duele a Gestión Humana</p>
                  <p className="mt-1 text-sm text-muted-foreground">Lo que más tocan en la radiografía de /gestion-humana. No se suma a los clics.</p>
                  <table className="mt-2 w-full text-sm">
                    <tbody className="divide-y divide-border">
                      {[...dolores].sort((x, y) => y[1] - x[1]).map(([t, cuantos]) => <tr key={t}><td className="py-2 font-semibold">{t}</td><td className="py-2 text-right tabular-nums">{cuantos}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Tarjeta>
  );
}

/* ---------- Espacios ---------- */

function Espacios({ config, guardar, guardando }: { config: ConfigMarcas; guardar: (c: ConfigMarcas, aviso: string) => void; guardando: boolean }) {
  const [etiqueta, setEtiqueta] = useState(config.etiqueta);
  useEffect(() => setEtiqueta(config.etiqueta), [config.etiqueta]);
  const publicoTxt = { candidatos: "Candidatos", empresas: "Empresas", todos: "Todos" } as const;
  return (
    <Tarjeta titulo="Dónde salen" ayuda="Cada espacio se enciende o apaga por separado. Nunca se pone nada dentro del formulario de aplicar ni tapando una vacante.">
      <ul className="grid gap-3 md:grid-cols-2">
        {ESPACIOS.map((e) => (
          <li key={e.id} className={`rounded-2xl border p-4 transition ${config.espacios[e.id] ? "border-primary/30 bg-primary/[0.03]" : "border-border"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold">{e.nombre} <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">{publicoTxt[e.publico]}</span></p>
                <p className="mt-0.5 text-xs font-semibold text-primary">{e.donde}</p>
                <p className="mt-1 text-sm text-muted-foreground">{e.por}</p>
              </div>
              <Interruptor activo={config.espacios[e.id]} etiqueta={e.nombre} deshabilitado={guardando} onCambio={(v) => guardar({ ...config, espacios: { ...config.espacios, [e.id]: v } }, `${e.nombre}: ${v ? "encendido" : "apagado"}`)} />
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap items-end gap-2">
        <label className="block w-64"><span className={rotulo}>Etiqueta que se ve en cada marca</span><input className={campo} maxLength={30} value={etiqueta} onChange={(e) => setEtiqueta(e.target.value)} /></label>
        <Button variant="outline" disabled={guardando || !etiqueta.trim() || etiqueta.trim() === config.etiqueta} onClick={() => guardar({ ...config, etiqueta: etiqueta.trim() }, "Etiqueta guardada")}><Save /> Guardar</Button>
        <p className="w-full text-xs text-muted-foreground">Siempre debe decir que es un aliado o patrocinio (por ejemplo «Proyecto aliado» o «Patrocinado»): la transparencia es lo que hace confiable a Enlace.</p>
      </div>
    </Tarjeta>
  );
}

/* ---------- Editor de una marca ---------- */

function Editor({ inicial, existentes, onGuardar, onCerrar }: { inicial: Marca; existentes: string[]; onGuardar: (m: Marca) => Promise<boolean>; onCerrar: () => void }) {
  const [m, setM] = useState<Marca>(inicial);
  const [guardando, setGuardando] = useState(false);
  const nueva = !inicial.id;
  const poner = <K extends keyof Marca>(k: K, v: Marca[K]) => setM((x) => ({ ...x, [k]: v }));
  const urlOk = /^https?:\/\/\S+\.\S+/.test(m.url);
  const logoOk = !m.logo || /^https?:\/\//.test(m.logo);
  const id = nueva ? slug(m.nombre) : m.id;
  const repetida = nueva && existentes.includes(id);
  const [areaVista, setAreaVista] = useState("");
  const esUrl = (u: string) => /^https?:\/\/\S+\.\S+/.test(u);
  const destinoOk = (d: Destino) => d.nombre.trim().length >= 2 && d.areas.length > 0 && (esUrl(d.url) || esUrl(d.urlEmpresas)) && (!d.url || esUrl(d.url)) && (!d.urlEmpresas || esUrl(d.urlEmpresas));
  const destinosOk = m.destinos.every(destinoOk);
  const ganchoOk = (g: Gancho) => g.titulo.trim().length >= 8 && esUrl(g.url);
  const ganchosOk = m.ganchos.every(ganchoOk);
  const ponerGancho = (i: number, cambio: Partial<Gancho>) => poner("ganchos", m.ganchos.map((g, j) => (j === i ? { ...g, ...cambio } : g)));
  const ponerDestino = (i: number, cambio: Partial<Destino>) => poner("destinos", m.destinos.map((d, j) => (j === i ? { ...d, ...cambio } : d)));
  // Un área solo puede estar en una línea: al marcarla en una, se quita de las demás.
  const alternarArea = (i: number, a: string) => poner("destinos", m.destinos.map((d, j) => (j === i ? { ...d, areas: d.areas.includes(a) ? d.areas.filter((x) => x !== a) : [...d.areas, a] } : { ...d, areas: d.areas.filter((x) => x !== a) })));
  const listo = m.nombre.trim().length >= 2 && urlOk && logoOk && (m.frase.trim() || m.fraseEmpresas.trim()) && !repetida && destinosOk && ganchosOk;

  const guardar = async () => {
    if (!listo) return;
    setGuardando(true);
    const usados = new Set<string>();
    const destinos = m.destinos.map((d) => {
      let did = d.id || slug(d.nombre).slice(0, 16) || "linea";
      while (usados.has(did)) did = `${did.slice(0, 14)}-${usados.size}`;
      usados.add(did);
      return { ...d, id: did, nombre: d.nombre.trim(), frase: d.frase.trim(), boton: d.boton.trim(), url: d.url.trim(), fraseEmpresas: d.fraseEmpresas.trim(), botonEmpresas: d.botonEmpresas.trim(), urlEmpresas: d.urlEmpresas.trim() };
    });
    const usadosG = new Set<string>();
    const ganchos = m.ganchos.map((g) => {
      let gid = g.id || slug(g.boton || g.titulo).slice(0, 12) || "gancho";
      while (usadosG.has(gid)) gid = `${gid.slice(0, 10)}-${usadosG.size}`;
      usadosG.add(gid);
      return { id: gid, titulo: g.titulo.trim(), boton: g.boton.trim(), url: g.url.trim() };
    });
    const ok = await onGuardar({ ...m, ganchos, id, nombre: m.nombre.trim(), frase: m.frase.trim(), fraseEmpresas: m.fraseEmpresas.trim(), boton: m.boton.trim() || "Conocer más", url: m.url.trim(), logo: m.logo.trim(), destinos });
    setGuardando(false);
    if (ok) onCerrar();
  };

  const vista = { ...m, id: id || "vista-previa", nombre: m.nombre || "Nombre de la marca", frase: m.frase || "Aquí va el mensaje para candidatos", fraseEmpresas: m.fraseEmpresas || "Aquí va el mensaje para empresas", url: urlOk ? m.url : "https://enlacelaboralrd.com" };

  return (
    <section className="rounded-2xl border-2 border-primary/40 bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-extrabold">{nueva ? "Agregar marca" : `Editar ${inicial.nombre}`}</h2>
        <Button size="sm" variant="ghost" onClick={onCerrar}><X /> Cerrar</Button>
      </div>
      <div className="mt-4 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className={rotulo}>Nombre *</span><input className={campo} maxLength={60} value={m.nombre} onChange={(e) => poner("nombre", e.target.value)} placeholder="Ej. Perfila" /></label>
          <label className="block"><span className={rotulo}>Enlace de su página *</span><input className={campo} value={m.url} onChange={(e) => poner("url", e.target.value)} placeholder="https://…" />{m.url.length > 8 && !urlOk && <span className="mt-1 block text-xs text-destructive">Debe empezar con https:// y ser una dirección completa.</span>}</label>
          <label className="block sm:col-span-2"><span className={rotulo}>Mensaje para quien busca empleo</span><input className={campo} maxLength={120} value={m.frase} onChange={(e) => poner("frase", e.target.value)} placeholder="Máx. 120 letras. Que ofrezca algo útil, no que venda." /><span className="mt-1 block text-right text-xs text-muted-foreground">{m.frase.length}/120</span></label>
          <label className="block sm:col-span-2"><span className={rotulo}>Mensaje para empresas</span><input className={campo} maxLength={120} value={m.fraseEmpresas} onChange={(e) => poner("fraseEmpresas", e.target.value)} placeholder="Lo que resuelve para un equipo de Gestión Humana" /><span className="mt-1 block text-right text-xs text-muted-foreground">{m.fraseEmpresas.length}/120</span></label>
          <label className="block"><span className={rotulo}>Texto del botón</span><input className={campo} maxLength={30} value={m.boton} onChange={(e) => poner("boton", e.target.value)} /></label>
          <label className="block"><span className={rotulo}>Logo (enlace de la imagen, opcional)</span><input className={campo} value={m.logo} onChange={(e) => poner("logo", e.target.value)} placeholder="https://…/logo.png" /><span className="mt-1 block text-xs text-muted-foreground">Sin logo salen las iniciales con su color.</span></label>
          <div className="flex gap-3">
            <label className="block flex-1"><span className={rotulo}>Color principal</span><span className="mt-1 flex items-center gap-2"><input type="color" value={m.color} onChange={(e) => poner("color", e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-border" /><input className={campo + " mt-0"} value={m.color} onChange={(e) => poner("color", e.target.value)} /></span></label>
            <label className="block flex-1"><span className={rotulo}>Acento</span><span className="mt-1 flex items-center gap-2"><input type="color" value={m.color2} onChange={(e) => poner("color2", e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-border" /><input className={campo + " mt-0"} value={m.color2} onChange={(e) => poner("color2", e.target.value)} /></span></label>
          </div>
          <label className="block"><span className={rotulo}>A quién le habla</span><select className={campo} value={m.publico} onChange={(e) => poner("publico", e.target.value as Publico)}>{Object.entries(PUBLICO).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          <label className="block"><span className={rotulo}>Tipo</span><select className={campo} value={m.tipo} onChange={(e) => poner("tipo", e.target.value as TipoMarca)}><option value="propia">Marca propia o colaborativa</option><option value="patrocinada">Patrocinada (anunciante que paga)</option></select></label>
          <label className="block"><span className={rotulo}>Se apaga sola el (opcional)</span><input type="date" className={campo} value={m.hasta} onChange={(e) => poner("hasta", e.target.value)} /><span className="mt-1 block text-xs text-muted-foreground">Ideal para espacios vendidos por un tiempo.</span></label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-[#1d6ff2]" checked={m.prioridad} onChange={(e) => poner("prioridad", e.target.checked)} /> Darle prioridad sobre las demás</label>
          <div className="sm:col-span-2">
            <p className={rotulo}>Sale primero en vacantes de estas áreas (opcional)</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {areas.map((a) => {
                const on = m.areas.includes(a);
                return <button key={a} type="button" onClick={() => poner("areas", on ? m.areas.filter((x) => x !== a) : [...m.areas, a])} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>{a}</button>;
              })}
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-muted/40 p-4 sm:col-span-2">
            <p className="text-sm font-extrabold">Mensajes y enlaces por área</p>
            <p className="mt-1 text-xs text-muted-foreground">Si la vacante es de una de estas áreas, la marca cambia el mensaje y lleva a otra página. Cada línea tiene dos puertas: quien busca empleo y la empresa que contrata ese perfil. Las áreas sin línea usan el mensaje general de arriba.</p>
            <div className="mt-3 space-y-3">
              {m.destinos.map((d, i) => (
                <div key={i} className={`rounded-xl border bg-surface p-3 ${destinoOk(d) ? "border-border" : "border-destructive/50"}`}>
                  <div className="flex items-end gap-2">
                    <label className="block flex-1"><span className={rotulo}>Nombre de la línea *</span><input className={campo} maxLength={40} value={d.nombre} onChange={(e) => ponerDestino(i, { nombre: e.target.value })} placeholder="Ej. Perfiles tecnológicos" /></label>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => poner("destinos", m.destinos.filter((_, j) => j !== i))}><Trash2 /> Quitar</Button>
                  </div>
                  <p className={rotulo + " mt-3"}>Áreas de vacantes donde sale *</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {areas.map((a) => {
                      const on = d.areas.includes(a);
                      return <button key={a} type="button" onClick={() => alternarArea(i, a)} className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>{a}</button>;
                    })}
                  </div>
                  <div className="mt-3 grid gap-3 lg:grid-cols-2">
                    <div className="space-y-2 rounded-xl bg-muted/50 p-3">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Para la empresa que contrata</p>
                      <input className={campo} maxLength={120} value={d.fraseEmpresas} onChange={(e) => ponerDestino(i, { fraseEmpresas: e.target.value })} placeholder="Mensaje para empresas (máx. 120)" aria-label="Mensaje para empresas" />
                      <input className={campo} value={d.urlEmpresas} onChange={(e) => ponerDestino(i, { urlEmpresas: e.target.value })} placeholder="https://… página de esa línea" aria-label="Enlace para empresas" />
                      <input className={campo} maxLength={30} value={d.botonEmpresas} onChange={(e) => ponerDestino(i, { botonEmpresas: e.target.value })} placeholder="Texto del botón" aria-label="Botón para empresas" />
                    </div>
                    <div className="space-y-2 rounded-xl bg-muted/50 p-3">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Para quien busca empleo</p>
                      <input className={campo} maxLength={120} value={d.frase} onChange={(e) => ponerDestino(i, { frase: e.target.value })} placeholder="Mensaje para candidatos (vacío = el general)" aria-label="Mensaje para candidatos" />
                      <input className={campo} value={d.url} onChange={(e) => ponerDestino(i, { url: e.target.value })} placeholder="https://… página para candidatos" aria-label="Enlace para candidatos" />
                      <input className={campo} maxLength={30} value={d.boton} onChange={(e) => ponerDestino(i, { boton: e.target.value })} placeholder="Texto del botón" aria-label="Botón para candidatos" />
                    </div>
                  </div>
                  {!destinoOk(d) && <p className="mt-2 text-xs text-destructive">Falta el nombre, al menos un área o un enlace completo (https://…).</p>}
                </div>
              ))}
            </div>
            {m.destinos.length < 8 && <Button size="sm" variant="outline" className="mt-3" onClick={() => poner("destinos", [...m.destinos, destinoVacio()])}><Plus /> Agregar línea por área</Button>}
          </div>
          <div className="rounded-2xl border border-border bg-muted/40 p-4 sm:col-span-2">
            <p className="text-sm font-extrabold">Ganchos para reclutadores</p>
            <p className="mt-1 text-xs text-muted-foreground">Mensajes cortos con su propio enlace (una muestra, una guía, una garantía). En /vacantes se alternan con las líneas por área para que no salga siempre lo mismo, y cada uno se cuenta aparte en «Cómo les va»: así ves cuál provoca más entradas. Funcionan mejor los que enseñan algo concreto que los que solo describen el servicio.</p>
            <div className="mt-3 space-y-3">
              {m.ganchos.map((g, i) => (
                <div key={i} className={`grid gap-2 rounded-xl border bg-surface p-3 sm:grid-cols-[minmax(0,1fr)_11rem_auto] ${ganchoOk(g) ? "border-border" : "border-destructive/50"}`}>
                  <input className={campo + " sm:col-span-3"} maxLength={120} value={g.titulo} onChange={(e) => ponerGancho(i, { titulo: e.target.value })} placeholder="Mensaje para quien recluta (máx. 120)" aria-label="Mensaje del gancho" />
                  <input className={campo} value={g.url} onChange={(e) => ponerGancho(i, { url: e.target.value })} placeholder="https://… página a la que lleva" aria-label="Enlace del gancho" />
                  <input className={campo} maxLength={30} value={g.boton} onChange={(e) => ponerGancho(i, { boton: e.target.value })} placeholder="Texto del botón" aria-label="Botón del gancho" />
                  <Button size="sm" variant="ghost" className="self-end text-destructive" onClick={() => poner("ganchos", m.ganchos.filter((_, j) => j !== i))}><Trash2 /> Quitar</Button>
                </div>
              ))}
            </div>
            {m.ganchos.length < 4 && <Button size="sm" variant="outline" className="mt-3" onClick={() => poner("ganchos", [...m.ganchos, ganchoVacio()])}><Plus /> Agregar gancho</Button>}
          </div>
          {repetida && <p className="text-sm text-destructive sm:col-span-2">Ya existe una marca con ese nombre.</p>}
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button disabled={!listo || guardando} onClick={() => void guardar()}><Save /> {nueva ? "Agregar marca" : "Guardar cambios"}</Button>
            <Button variant="outline" onClick={onCerrar}>Cancelar</Button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={rotulo}>Así se verá</p>
            {m.destinos.length > 0 && (
              <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">En una vacante de
                <select className="h-8 rounded-lg border border-border bg-surface px-2 text-xs" value={areaVista} onChange={(e) => setAreaVista(e.target.value)}><option value="">(sin línea)</option>{areas.map((a) => <option key={a} value={a}>{a}</option>)}</select>
              </label>
            )}
          </div>
          <div><p className="mb-1.5 text-xs font-semibold text-muted-foreground">En la vacante</p><TarjetaMarca marca={vista} espacio="ficha" area={areaVista || undefined} etiqueta="Proyecto aliado" variante="destacada" /></div>
          <div className="space-y-2"><p className="mb-1.5 text-xs font-semibold text-muted-foreground">Dentro del listado de vacantes (alterna línea y ganchos)</p>
            {(() => {
              const vistos = new Set<string>();
              const tarjetas = [0, 1, 3].map((t) => anuncioRecluta(vista, "listado", areaVista || undefined, t)).filter((a) => a && !vistos.has(a.clave) && vistos.add(a.clave));
              return tarjetas.length ? tarjetas.map((a) => <TarjetaRecluta key={a!.clave} marca={vista} a={a!} etiqueta="Proyecto aliado" />) : <TarjetaMarca marca={vista} espacio="listado" area={areaVista || undefined} etiqueta="Proyecto aliado" variante="fila" />;
            })()}
          </div>
          <div><p className="mb-1.5 text-xs font-semibold text-muted-foreground">Al publicar una vacante (panel de empresa)</p><TarjetaMarca marca={vista} espacio="publicar" area={areaVista || undefined} etiqueta="Proyecto aliado" variante="fila" /></div>
          <div className="max-w-xs"><p className="mb-1.5 text-xs font-semibold text-muted-foreground">Página para empresas</p><TarjetaMarca marca={vista} espacio="empresas" etiqueta="Proyecto aliado" variante="tarjeta" /></div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Lista de marcas ---------- */

function Marcas({ config, guardar, guardando, onEditar }: { config: ConfigMarcas; guardar: (c: ConfigMarcas, aviso: string) => Promise<boolean>; guardando: boolean; onEditar: (m: Marca) => void }) {
  const [borrar, setBorrar] = useState<string | null>(null);
  const hoy = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);
  const mover = (i: number, d: -1 | 1) => { const l = [...config.marcas]; const j = i + d; if (!l[j]) return; [l[i], l[j]] = [l[j]!, l[i]!]; void guardar({ ...config, marcas: l }, "Orden guardado"); };
  const cambiar = (m: Marca, cambio: Partial<Marca>, aviso: string) => void guardar({ ...config, marcas: config.marcas.map((x) => (x.id === m.id ? { ...x, ...cambio } : x)) }, aviso);
  const copiar = (m: Marca) => { void navigator.clipboard?.writeText(enlaceCon(m, "listado")).then(() => toast.success("Enlace con seguimiento copiado")); };

  return (
    <Tarjeta titulo="Marcas" ayuda="Cada marca tiene su propio botón para encenderla o apagarla. Si hay varias para un mismo espacio, rotan solas; las de prioridad o las que coinciden con el área de la vacante salen primero. En Editar puedes darle a cada marca mensajes y enlaces distintos por área.">
      {config.marcas.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No hay marcas. <button className="font-semibold text-primary underline" onClick={() => void guardar({ ...config, marcas: [NST_EJEMPLO] }, "Neuro STEM Talent agregada")}>Agregar Neuro STEM Talent de ejemplo</button>
        </div>
      )}
      <ul className="space-y-3">
        {config.marcas.map((m, i) => {
          const vencida = !!m.hasta && m.hasta < hoy;
          const estado = !m.activa ? { t: "Apagada", c: "bg-muted text-muted-foreground" } : vencida ? { t: "Venció", c: "bg-destructive/10 text-destructive" } : { t: "Activa", c: "bg-success/10 text-success" };
          return (
            <li key={m.id} className="relative overflow-hidden rounded-2xl border border-border p-4" style={{ opacity: m.activa && !vencida ? 1 : 0.75 }}>
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5" style={{ background: `linear-gradient(${m.color}, ${m.color2})` }} />
              <div className="flex flex-wrap items-center gap-4 pl-2">
                <div className="grid h-14 w-36 shrink-0 place-items-center rounded-xl bg-white ring-1 ring-border"><LogoMarca marca={m} className="h-8 max-w-[8rem]" /></div>
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold">{m.nombre}
                    <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${estado.c}`}>{estado.t}</span>
                    <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">{m.tipo === "patrocinada" ? "Patrocinada" : "Propia"}</span>
                    {m.prioridad && <span className="ml-1 rounded-full bg-[#ffd84d]/40 px-2 py-0.5 text-[11px] font-bold text-[#6b4a00]">Prioridad</span>}
                  </p>
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">{m.frase || m.fraseEmpresas}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{PUBLICO[m.publico]}{m.areas.length ? ` · Primero en: ${m.areas.join(", ")}` : ""}{m.hasta ? ` · Hasta el ${m.hasta}` : ""}{m.destinos.length ? ` · ${m.destinos.length} ${m.destinos.length === 1 ? "línea" : "líneas"} por área: ${m.destinos.map((d) => d.nombre).join(", ")}` : ""} · <a href={m.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">{m.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></p>
                </div>
                <Interruptor activo={m.activa} etiqueta={`Mostrar ${m.nombre}`} deshabilitado={guardando} onCambio={(v) => cambiar(m, { activa: v }, v ? `${m.nombre}: encendida` : `${m.nombre}: apagada`)} />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1 pl-2">
                <Button size="sm" variant="outline" onClick={() => onEditar(m)}><Pencil /> Editar</Button>
                <Button size="sm" variant="ghost" onClick={() => copiar(m)}><Copy /> Copiar enlace con seguimiento</Button>
                {i > 0 && <Button size="sm" variant="ghost" disabled={guardando} onClick={() => mover(i, -1)} aria-label="Subir"><ArrowUp /></Button>}
                {i < config.marcas.length - 1 && <Button size="sm" variant="ghost" disabled={guardando} onClick={() => mover(i, 1)} aria-label="Bajar"><ArrowDown /></Button>}
                <span className="flex-1" />
                {borrar === m.id ? (
                  <span className="flex items-center gap-2 text-sm"><span className="font-semibold">¿Eliminar {m.nombre}?</span>
                    <Button size="sm" variant="destructive" disabled={guardando} onClick={() => { setBorrar(null); void guardar({ ...config, marcas: config.marcas.filter((x) => x.id !== m.id) }, `${m.nombre} eliminada`); }}>Sí, eliminar</Button>
                    <Button size="sm" variant="outline" onClick={() => setBorrar(null)}>No</Button></span>
                ) : <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setBorrar(m.id)}><Trash2 /> Eliminar</Button>}
              </div>
            </li>
          );
        })}
      </ul>
    </Tarjeta>
  );
}

/* ---------- Módulo completo ---------- */

export function EspaciosMarcas() {
  const { config, cargando } = useConfigMarcas();
  const guardarConfig = useGuardarMarcas();
  const [guardando, setGuardando] = useState(false);
  const [editando, setEditando] = useState<Marca | null>(null);

  const guardar = async (c: ConfigMarcas, aviso: string) => {
    setGuardando(true);
    const ok = await guardarConfig(c);
    setGuardando(false);
    if (ok) toast.success(aviso); else toast.error("No se pudo guardar el cambio");
    return ok;
  };

  const existentes = useMemo(() => config.marcas.map((m) => m.id), [config.marcas]);
  const guardarMarca = async (m: Marca) => {
    const hay = config.marcas.some((x) => x.id === m.id);
    const marcas = hay ? config.marcas.map((x) => (x.id === m.id ? m : x)) : [...config.marcas, m];
    return guardar({ ...config, marcas }, hay ? `${m.nombre}: cambios guardados` : `${m.nombre} agregada`);
  };

  if (cargando) return <p className="p-6 text-sm text-muted-foreground">Cargando…</p>;

  return (
    <div className="space-y-6">
      <Encabezado config={config} guardar={(c, a) => void guardar(c, a)} guardando={guardando} />
      {editando ? (
        <Editor key={editando.id || "nueva"} inicial={editando} existentes={existentes} onGuardar={guardarMarca} onCerrar={() => setEditando(null)} />
      ) : (
        <div className="flex justify-end"><Button onClick={() => setEditando(marcaVacia())}><Plus /> Agregar marca</Button></div>
      )}
      <Marcas config={config} guardar={guardar} guardando={guardando} onEditar={(m) => { setEditando(m); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
      <Espacios config={config} guardar={(c, a) => void guardar(c, a)} guardando={guardando} />
      <Numeros config={config} />
      <p className="text-xs text-muted-foreground">Las marcas nunca reciben datos de candidatos ni de empresas: solo se cuentan vistas y clics. Valores de fábrica: {marcasPorDefecto.marcas.length} marca de ejemplo, todo apagado en el sitio.</p>
    </div>
  );
}


