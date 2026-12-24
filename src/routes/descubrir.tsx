import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Bookmark, Check, Flame, Loader2, Send, SlidersHorizontal, Sparkles, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AlertaForm } from "@/components/site/AlertaForm";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { useApply } from "@/components/site/apply-context";
import { ClaridadPill } from "@/components/site/JobCard";
import { areas, nivelesExperiencia, provincias } from "@/lib/data";
import { aprender, encaja, guardarPerfil, leer, leerPerfil, PERFIL_VACIO, perfilListo, type Lectura, type Perfil } from "@/lib/descubrir";
import { useGuardados } from "@/lib/guardados";
import { viaAplicar } from "@/lib/mensajes";
import { usePostulaciones } from "@/lib/postulaciones";
import { diaRD, useVacantes, type Vacante } from "@/lib/vacantes";

export const Route = createFileRoute("/descubrir")({
  head: () => ({ meta: [{ title: "Descubrir: vacantes que encajan contigo | Enlace Laboral" }, ...metaImagen(imagenPagina("descubrir"), "Una vacante a la vez"), { name: "description", content: "Dinos dónde estás, qué sabes hacer y cuánta experiencia tienes. Te mostramos una vacante a la vez y te decimos por qué encaja." }], links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/descubrir" }] }),
  component: Descubrir,
});

const CLAVE_PASADAS = "enlace-pasadas";
const leerPasadas = (): string[] => { try { const v = JSON.parse(localStorage.getItem(CLAVE_PASADAS) ?? "[]") as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []; } catch { return []; } };
const guardarPasadas = (l: string[]) => { try { localStorage.setItem(CLAVE_PASADAS, JSON.stringify(l.slice(0, 500))); } catch { /* sin almacenamiento */ } };

const UMBRAL = 90;
const SALARIOS = [0, 20000, 30000, 50000] as const;
const pesos = (n: number) => `RD$${n.toLocaleString("es-DO")}`;
const sinParentesis = (s: string) => s.replace(/\s*\(.*\)/, "");
const esDeHoy = (iso: string) => diaRD(iso) === diaRD(Date.now());

/** Fondo azul de la parte de arriba: el mismo lenguaje del bloque azul de la portada, con cuadrícula y brillo. */
function Banda({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden bg-gradient-to-br from-primary via-[#0d3d78] to-cta text-white">
      <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-40 [background-image:linear-gradient(rgb(255_255_255/.07)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.07)_1px,transparent_1px)] [background-size:40px_40px] [mask-image:radial-gradient(80%_100%_at_50%_0%,#000_30%,transparent_100%)]" />
      <div aria-hidden="true" className="absolute -right-24 -top-24 -z-10 size-72 rounded-full bg-[#ffd84d]/20 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-32 -left-20 -z-10 size-72 rounded-full bg-[#8ec1ff]/25 blur-3xl" />
      <div className="mx-auto max-w-lg px-4 pb-24 pt-8 sm:pt-10">{children}</div>
    </div>
  );
}

/** Número que sube o baja con suavidad (sin animación si la persona pidió menos movimiento). */
function Cifra({ valor }: { valor: number }) {
  const [vista, setVista] = useState(valor);
  const desde = useRef(valor);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setVista(valor); desde.current = valor; return; }
    const a = desde.current; const t0 = performance.now(); let raf = 0;
    const paso = (t: number) => { const k = Math.min(1, (t - t0) / 450); const v = Math.round(a + (valor - a) * (1 - (1 - k) ** 3)); setVista(v); if (k < 1) raf = requestAnimationFrame(paso); else desde.current = valor; };
    raf = requestAnimationFrame(paso);
    return () => { cancelAnimationFrame(raf); desde.current = valor; };
  }, [valor]);
  return <>{vista.toLocaleString("es-DO")}</>;
}

function Descubrir() {
  const { jobs, cargando } = useVacantes();
  const { ids, alternar } = useGuardados();
  const { yaAplico } = usePostulaciones();
  const aplicar = useApply();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [editando, setEditando] = useState(false);
  const [pasadas, setPasadas] = useState<string[]>([]);
  const [listo, setListo] = useState(false);
  const [historial, setHistorial] = useState<{ id: string; accion: "pasar" | "guardar" }[]>([]);
  const [sesion, setSesion] = useState<{ vistas: number; guardadas: Vacante[] }>({ vistas: 0, guardadas: [] });
  const [aviso, setAviso] = useState<{ n: number; texto: string; guardada?: boolean } | null>(null);
  const [dx, setDx] = useState(0);
  const [volando, setVolando] = useState(false);
  const inicio = useRef<number | null>(null);
  const reducido = useRef(false);

  useEffect(() => {
    setPasadas(leerPasadas());
    const p = leerPerfil();
    setPerfil(p ?? PERFIL_VACIO);
    setEditando(!p || !perfilListo(p));
    setListo(true);
    reducido.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => { if (!aviso) return; const t = window.setTimeout(() => setAviso(null), 2600); return () => window.clearTimeout(t); }, [aviso]);

  const aprendido = useMemo(() => aprender(jobs, ids, pasadas), [jobs, ids, pasadas]);

  const cola = useMemo(() => {
    const p = perfil ?? PERFIL_VACIO;
    const vistas = new Set([...pasadas, ...ids]);
    return jobs
      .filter((j) => !vistas.has(j.id) && !yaAplico(j.id))
      .map((job) => ({ job, lectura: leer(job, p, aprendido) }))
      .sort((a, b) => b.lectura.puntos - a.lectura.puntos || Number(b.job.destacada) - Number(a.job.destacada) || new Date(b.job.creado).getTime() - new Date(a.job.creado).getTime());
  }, [jobs, pasadas, ids, yaAplico, perfil, aprendido]);
  const actual = cola[0];
  const encajan = useMemo(() => cola.filter((c) => encaja(c.lectura)).length, [cola]);
  const nuevasHoy = useMemo(() => cola.filter((c) => esDeHoy(c.job.creado)).length, [cola]);

  const decidir = useCallback((accion: "pasar" | "guardar") => {
    if (!actual || volando) return;
    const job = actual.job;
    const terminar = () => {
      if (accion === "pasar") { const n = [job.id, ...leerPasadas()]; guardarPasadas(n); setPasadas(n); }
      else if (!ids.includes(job.id)) alternar(job.id);
      setHistorial((h) => [{ id: job.id, accion }, ...h].slice(0, 20));
      const vistas = sesion.vistas + 1;
      const guardadas = accion === "guardar" ? [job, ...sesion.guardadas] : sesion.guardadas;
      setSesion({ vistas, guardadas });
      if (accion === "guardar") setAviso({ n: vistas, texto: guardadas.length === 1 ? "Tu primera guardada. Queda en Mis guardadas." : `Guardada. Llevas ${guardadas.length} en esta vuelta.`, guardada: true });
      else if (vistas % 10 === 0) setAviso({ n: vistas, texto: `¡Vas por ${vistas}! Cada decisión afina las que siguen.` });
      setDx(0); setVolando(false);
    };
    if (reducido.current) { terminar(); return; }
    setVolando(true);
    setDx(accion === "guardar" ? 720 : -720);
    window.setTimeout(terminar, 220);
  }, [actual, volando, ids, alternar, sesion]);

  const deshacer = () => {
    const ultimo = historial[0];
    if (!ultimo) return;
    if (ultimo.accion === "pasar") { const n = leerPasadas().filter((x) => x !== ultimo.id); guardarPasadas(n); setPasadas(n); }
    else if (ids.includes(ultimo.id)) alternar(ultimo.id);
    setHistorial((h) => h.slice(1));
    setSesion((s) => ({ vistas: Math.max(0, s.vistas - 1), guardadas: ultimo.accion === "guardar" ? s.guardadas.filter((j) => j.id !== ultimo.id) : s.guardadas }));
  };

  const reiniciar = () => { guardarPasadas([]); setPasadas([]); setHistorial([]); };

  // Teclado en toda la página (no solo cuando el foco está en la tarjeta), salvo si se escribe o hay un diálogo abierto.
  useEffect(() => {
    if (editando) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input,textarea,select,[contenteditable=true]") || document.querySelector("[role=dialog]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); decidir("pasar"); }
      else if (e.key === "ArrowRight") { e.preventDefault(); decidir("guardar"); }
      else if (e.key === "Enter" && actual && !t?.closest("a,button")) { e.preventDefault(); aplicar(actual.job); }
      else if ((e.key === "Backspace" || e.key.toLowerCase() === "z") && historial.length) { e.preventDefault(); deshacer(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const guardarYVer = (p: Perfil) => { guardarPerfil(p); setPerfil(p); setEditando(false); window.scrollTo({ top: 0, behavior: reducido.current ? "auto" : "smooth" }); };

  const prog = Math.min(1, Math.abs(dx) / UMBRAL);
  const meta = Math.max(1, sesion.vistas + Math.min(cola.length, encajan || 10));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main>
        {(cargando || !listo || !perfil) && <div className="flex justify-center p-16"><Loader2 className="size-6 animate-spin text-primary" /></div>}

        {listo && perfil && editando && !cargando && <Cuestionario inicial={perfil} jobs={jobs} onListo={guardarYVer} />}

        {listo && !cargando && perfil && !editando && (
          <>
            <Banda>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[.12em] text-[#0a2f5c]"><Sparkles className="size-3.5" aria-hidden="true" /> Descubrir</p>
                  <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Para ti</h1>
                </div>
                <button type="button" onClick={() => setEditando(true)} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-white/30 backdrop-blur transition hover:bg-white/20"><SlidersHorizontal className="size-3.5" aria-hidden="true" /> Ajustar</button>
              </div>
              <p className="mt-2 text-[15px] text-white/85">
                {encajan > 0 ? <><span className="font-extrabold text-[#ffd84d]"><Cifra valor={encajan} /></span> {encajan === 1 ? "vacante encaja" : "vacantes encajan"} con lo que nos dijiste. Luego siguen las demás.</> : cola.length > 0 ? "Ninguna encaja del todo todavía; te mostramos las más cercanas." : "Ya las viste todas."}
              </p>
              <Resumen p={perfil} />

              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                <Contador valor={sesion.vistas} texto="vistas ahora" />
                <Contador valor={sesion.guardadas.length} texto="guardadas" acento />
                <Contador valor={nuevasHoy} texto="nuevas de hoy" icono={<Flame className="size-3.5 text-[#ffd84d]" aria-hidden="true" />} />
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-label="Avance de esta vuelta" aria-valuemin={0} aria-valuemax={meta} aria-valuenow={sesion.vistas}>
                <div className="h-full rounded-full bg-gradient-to-r from-[#ffd84d] to-[#ffe98f] transition-[width] duration-500" style={{ width: `${Math.max(3, (sesion.vistas / meta) * 100)}%` }} />
              </div>
            </Banda>

            <div className="mx-auto -mt-16 max-w-lg px-4 pb-24">
              {actual && (
                <>
                  <div className="relative select-none">
                    {/* Las de atrás: se asoman y suben a medida que arrastras la de arriba. */}
                    {cola[2] && <div aria-hidden="true" className="absolute inset-x-6 top-0 h-full rounded-[1.75rem] border border-border bg-surface/70 shadow-[var(--shadow-soft)]" style={{ transform: `translateY(${22 - 10 * prog}px) scale(${0.9 + 0.04 * prog})` }} />}
                    {cola[1] && <div aria-hidden="true" className="absolute inset-x-3 top-0 h-full rounded-[1.75rem] border border-border bg-surface shadow-[var(--shadow-soft)]" style={{ transform: `translateY(${12 - 12 * prog}px) scale(${0.95 + 0.05 * prog})`, transition: inicio.current === null ? "transform 220ms var(--ease-out-expo)" : "none" }} />}
                    <div
                      key={actual.job.id}
                      role="group"
                      aria-label={`Vacante ${actual.job.titulo}`}
                      onPointerDown={(e) => { if ((e.target as HTMLElement).closest("a,button")) return; inicio.current = e.clientX; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
                      onPointerMove={(e) => { if (inicio.current !== null && !volando) setDx(e.clientX - inicio.current); }}
                      onPointerUp={() => { if (inicio.current === null) return; inicio.current = null; if (dx > UMBRAL) decidir("guardar"); else if (dx < -UMBRAL) decidir("pasar"); else setDx(0); }}
                      onPointerCancel={() => { inicio.current = null; setDx(0); }}
                      style={{ transform: `translateX(${dx}px) rotate(${dx / 26}deg)`, transition: inicio.current === null ? "transform 220ms var(--ease-out-expo, ease-out)" : "none", touchAction: "pan-y" }}
                      className="carta-entra relative cursor-grab active:cursor-grabbing"
                    >
                      <Tarjeta job={actual.job} lectura={actual.lectura} onAplicar={() => aplicar(actual.job)} />
                      {/* Color que tiñe la tarjeta mientras decides */}
                      <span aria-hidden="true" style={{ opacity: Math.max(0, dx / UMBRAL) * 0.9 }} className="pointer-events-none absolute inset-0 rounded-[1.75rem] bg-gradient-to-r from-success/0 to-success/25 ring-4 ring-success/60" />
                      <span aria-hidden="true" style={{ opacity: Math.max(0, -dx / UMBRAL) * 0.9 }} className="pointer-events-none absolute inset-0 rounded-[1.75rem] bg-gradient-to-l from-destructive/0 to-destructive/20 ring-4 ring-destructive/50" />
                      <span aria-hidden="true" style={{ opacity: Math.min(1, Math.max(0, dx / UMBRAL)), transform: `rotate(-14deg) scale(${0.8 + 0.25 * Math.min(1, Math.max(0, dx / UMBRAL))})` }} className="pointer-events-none absolute left-6 top-8 rounded-xl border-[3px] border-success bg-surface/95 px-3.5 py-1.5 font-display text-lg font-extrabold tracking-wide text-success shadow-lg">GUARDAR</span>
                      <span aria-hidden="true" style={{ opacity: Math.min(1, Math.max(0, -dx / UMBRAL)), transform: `rotate(14deg) scale(${0.8 + 0.25 * Math.min(1, Math.max(0, -dx / UMBRAL))})` }} className="pointer-events-none absolute right-6 top-8 rounded-xl border-[3px] border-destructive bg-surface/95 px-3.5 py-1.5 font-display text-lg font-extrabold tracking-wide text-destructive shadow-lg">PASAR</span>
                    </div>
                  </div>

                  <div className="relative mt-7 flex items-start justify-center gap-3 sm:gap-5">
                    <Accion etiqueta="Deshacer" onClick={deshacer} disabled={historial.length === 0} className="mt-2 size-11 border border-border bg-surface text-muted-foreground"><Undo2 className="size-5" /></Accion>
                    <Accion etiqueta="Pasar" onClick={() => decidir("pasar")} className="size-[3.75rem] border-2 border-destructive/30 bg-surface text-destructive shadow-[var(--shadow-soft)] hover:border-destructive hover:bg-destructive hover:text-white"><X className="size-7" strokeWidth={2.6} /></Accion>
                    <div className="flex flex-col items-center gap-1.5">
                      <button type="button" onClick={() => aplicar(actual.job)} className="btn-aplicar inline-flex h-[3.75rem] items-center gap-2 rounded-full px-8 text-base"><Send className="size-4" /> Aplicar</button>
                      <span className="text-[11px] font-bold text-muted-foreground">{viaAplicar(actual.job).texto}</span>
                    </div>
                    <Accion etiqueta="Guardar" onClick={() => decidir("guardar")} className="size-[3.75rem] border-2 border-success/30 bg-surface text-success shadow-[var(--shadow-soft)] hover:border-success hover:bg-success hover:text-white"><Bookmark className="size-6" strokeWidth={2.4} /></Accion>

                    {aviso && (
                      <div key={aviso.n} role="status" className="aviso-sube absolute -top-16 left-1/2 z-10 flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-[var(--shadow-lift)]">
                        {aviso.guardada ? <Bookmark className="size-4 shrink-0 fill-[#ffd84d] text-[#ffd84d]" aria-hidden="true" /> : <Sparkles className="size-4 shrink-0 text-[#ffd84d]" aria-hidden="true" />}
                        <span>{aviso.texto}</span>
                      </div>
                    )}
                  </div>

                  <p className="mt-4 text-center text-xs text-muted-foreground">
                    <span className="font-bold text-foreground tabular-nums">{(cola.length - 1).toLocaleString("es-DO")}</span> más por ver · Lo que guardas o pasas afina las siguientes.
                  </p>
                  <p className="mt-2 hidden items-center justify-center gap-3 text-[11px] font-semibold text-muted-foreground sm:flex">
                    <span><Tecla>←</Tecla> Pasar</span><span><Tecla>Enter</Tecla> Aplicar</span><span><Tecla>→</Tecla> Guardar</span><span><Tecla>Z</Tecla> Deshacer</span>
                  </p>
                </>
              )}

              {!actual && (
                <div className="carta-entra rounded-[1.75rem] border border-border bg-surface p-8 text-center shadow-[var(--shadow-soft)]">
                  <span className="mx-auto grid size-14 place-items-center rounded-full bg-success/10"><Check className="size-7 text-success" aria-hidden="true" /></span>
                  <p className="mt-4 font-display text-xl font-extrabold">{jobs.length === 0 ? "Aún no hay vacantes publicadas" : "¡Las viste todas!"}</p>
                  <p className="mt-1 text-sm text-muted-foreground">Cuando entren nuevas que encajen contigo, te aparecen aquí primero.</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <Link to="/guardadas" className="btn-aplicar rounded-xl px-5 py-3 text-sm">Ver mis guardadas</Link>
                    {pasadas.length > 0 && <button type="button" onClick={reiniciar} className="rounded-xl border border-border px-5 py-3 text-sm font-bold text-primary">Volver a ver las que pasé</button>}
                  </div>
                  <div className="mt-6 text-left"><AlertaForm compacta areaInicial={perfil.areas[0] ?? ""} provinciaInicial={perfil.provincias[0] ?? ""} /></div>
                </div>
              )}

              {sesion.guardadas.length > 0 && (
                <Link to="/guardadas" className="group mt-8 flex items-center gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-[var(--shadow-soft)] transition hover:border-primary/40">
                  <div className="flex -space-x-3">
                    {sesion.guardadas.slice(0, 4).map((j) => <EmpresaAvatar key={j.id} nombre={j.empresa} className="size-10 text-base ring-2 ring-surface" />)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold">{sesion.guardadas.length === 1 ? "1 guardada en esta vuelta" : `${sesion.guardadas.length} guardadas en esta vuelta`}</p>
                    <p className="truncate text-xs text-muted-foreground">{sesion.guardadas.slice(0, 2).map((j) => j.titulo).join(" · ")}</p>
                  </div>
                  <ArrowRight className="size-5 shrink-0 text-primary transition group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

function Contador({ valor, texto, acento, icono }: { valor: number; texto: string; acento?: boolean; icono?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white/10 px-2 py-2.5 ring-1 ring-white/15 backdrop-blur">
      <p className={`flex items-center justify-center gap-1 font-display text-xl font-extrabold tabular-nums ${acento ? "text-[#ffd84d]" : "text-white"}`}>{icono}<Cifra valor={valor} /></p>
      <p className="mt-0.5 text-[11px] font-semibold text-white/75">{texto}</p>
    </div>
  );
}

function Accion({ etiqueta, onClick, disabled, className, children }: { etiqueta: string; onClick: () => void; disabled?: boolean; className: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button type="button" onClick={onClick} disabled={disabled} aria-label={etiqueta} className={`grid place-items-center rounded-full transition duration-200 hover:-translate-y-0.5 active:scale-90 disabled:pointer-events-none disabled:opacity-40 ${className}`}>{children}</button>
      <span className="text-[11px] font-bold text-muted-foreground">{etiqueta}</span>
    </div>
  );
}

function Tecla({ children }: { children: React.ReactNode }) {
  return <kbd className="mr-1 rounded-md border border-border bg-surface px-1.5 py-0.5 font-sans text-[11px] font-bold text-foreground shadow-[0_1px_0_var(--border)]">{children}</kbd>;
}

function Resumen({ p }: { p: Perfil }) {
  const partes = [
    p.provincias.length ? (p.provincias.length > 2 ? `${p.provincias.length} provincias` : p.provincias.map(sinParentesis).join(" y ")) : "Todo el país",
    p.areas.length ? p.areas.join(", ") : "Cualquier área",
    p.experiencia || "Cualquier experiencia",
    p.salarioMin > 0 ? `Desde ${pesos(p.salarioMin)}` : null,
  ].filter(Boolean);
  return <p className="mt-3 flex flex-wrap gap-1.5">{partes.map((t) => <span key={t} className="rounded-full bg-white/12 px-2.5 py-1 text-xs font-bold text-white ring-1 ring-white/20">{t}</span>)}</p>;
}

function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={activo} onClick={onClick} className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-2 text-sm font-semibold transition duration-200 active:scale-95 ${activo ? "border-primary bg-primary text-primary-foreground shadow-[0_6px_14px_-8px_rgb(10_47_92/.8)]" : "border-border bg-surface text-foreground hover:border-primary/60"}`}>{activo && <Check className="size-3.5" aria-hidden="true" />}{children}</button>;
}

function Paso({ n, hecho, titulo, nota, children }: { n: number; hecho: boolean; titulo: string; nota?: string; children: React.ReactNode }) {
  return (
    <div className="relative pl-11">
      <span aria-hidden="true" className={`absolute left-0 top-0 grid size-8 place-items-center rounded-full text-sm font-extrabold transition-colors duration-300 ${hecho ? "bg-success text-white" : "bg-secondary text-primary"}`}>{hecho ? <Check className="size-4" strokeWidth={3} /> : n}</span>
      <h2 className="text-base font-extrabold leading-8">{titulo} {nota && <span className="font-normal text-muted-foreground">{nota}</span>}</h2>
      <div className="mt-2.5">{children}</div>
    </div>
  );
}

function Cuestionario({ inicial, jobs, onListo }: { inicial: Perfil; jobs: Vacante[]; onListo: (p: Perfil) => void }) {
  const [p, setP] = useState<Perfil>(inicial);
  const [todas, setTodas] = useState(false);
  const alternar = (campo: "provincias" | "areas", v: string, max: number) => setP((x) => {
    const l = x[campo];
    if (l.includes(v)) return { ...x, [campo]: l.filter((y) => y !== v) };
    if (l.length >= max) return x;
    return { ...x, [campo]: [...l, v] };
  });
  const lista = todas ? provincias.slice(1) : provincias.slice(1, 10);
  const vacio = useMemo(() => ({ areas: {}, empresas: {} }), []);
  // Cuántas encajan con lo que va eligiendo: la recompensa se ve en cada toque.
  const encajan = useMemo(() => (perfilListo(p) ? jobs.filter((j) => encaja(leer(j, p, vacio))).length : jobs.length), [jobs, p, vacio]);
  const hechos = [p.provincias.length > 0, p.areas.length > 0, p.experiencia !== "", p.salarioMin > 0].filter(Boolean).length;

  return (
    <section aria-labelledby="t-cuestionario">
      <Banda>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold text-[#3d2f00]"><Sparkles className="size-3.5" aria-hidden="true" /> {jobs.length.toLocaleString("es-DO")} vacantes activas</p>
        <h1 id="t-cuestionario" className="mt-4 text-balance font-display text-[1.9rem] font-extrabold leading-[1.1] tracking-tight sm:text-4xl">Tres toques y te mostramos lo tuyo</h1>
        <p className="mt-3 text-[15px] text-white/85">Una vacante a la vez, con el porqué de cada una. Desliza a la derecha para guardar y a la izquierda para pasar. Sin cuenta: queda en este celular.</p>
      </Banda>

      <div className="mx-auto -mt-16 max-w-lg px-4 pb-10">
        <div className="carta-entra rounded-[1.75rem] border border-border bg-surface p-5 shadow-[var(--shadow-lift)] sm:p-6">
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-cta/[.08] to-[#ffd84d]/20 p-4" aria-live="polite">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{perfilListo(p) ? "Encajan contigo" : "Para ver"}</p>
              <p className="font-display text-3xl font-extrabold tabular-nums text-primary"><Cifra valor={encajan} /></p>
            </div>
            <div className="flex gap-1" aria-label={`${hechos} de 4 respuestas`}>
              {[0, 1, 2, 3].map((i) => <span key={i} className={`h-2 w-6 rounded-full transition-colors duration-300 ${i < hechos ? "bg-primary" : "bg-primary/15"}`} />)}
            </div>
          </div>

          <div className="mt-6 space-y-7">
            <Paso n={1} hecho={p.provincias.length > 0} titulo="¿Dónde puedes trabajar?" nota="(hasta 3)">
              <div className="flex flex-wrap gap-2">
                {lista.map((v) => <Chip key={v} activo={p.provincias.includes(v)} onClick={() => alternar("provincias", v, 3)}>{v}</Chip>)}
                {!todas && <button type="button" onClick={() => setTodas(true)} className="px-2 text-sm font-bold text-primary hover:underline">Más provincias</button>}
              </div>
            </Paso>

            <Paso n={2} hecho={p.areas.length > 0} titulo="¿En qué área?" nota="(hasta 3)">
              <div className="flex flex-wrap gap-2">{areas.map((a) => <Chip key={a} activo={p.areas.includes(a)} onClick={() => alternar("areas", a, 3)}>{a}</Chip>)}</div>
            </Paso>

            <Paso n={3} hecho={p.experiencia !== ""} titulo="¿Cuánta experiencia tienes?">
              <div className="flex flex-wrap gap-2">{nivelesExperiencia.map((n) => <Chip key={n} activo={p.experiencia === n} onClick={() => setP((x) => ({ ...x, experiencia: x.experiencia === n ? "" : n }))}>{n}</Chip>)}</div>
            </Paso>

            <Paso n={4} hecho={p.salarioMin > 0} titulo="¿Salario mínimo?" nota="(opcional)">
              <div className="flex flex-wrap gap-2">{SALARIOS.map((s) => <Chip key={s} activo={p.salarioMin === s} onClick={() => setP((x) => ({ ...x, salarioMin: s }))}>{s === 0 ? "Sin mínimo" : `Desde ${pesos(s)}`}</Chip>)}</div>
              <p className="mt-2 text-xs text-muted-foreground">Las vacantes sin salario también te las mostramos; te avisamos cuando una paga menos de lo que pediste.</p>
            </Paso>
          </div>
        </div>

        <div className="sticky bottom-3 z-20 mt-6">
          <button type="button" onClick={() => onListo(p)} className="btn-aplicar flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base shadow-[0_14px_30px_-12px_rgb(29_111_242/.8)]">
            {perfilListo(p) ? <>Ver mis <span className="tabular-nums">{encajan.toLocaleString("es-DO")}</span> {encajan === 1 ? "vacante" : "vacantes"}</> : "Ver todas sin filtrar"}
            <ArrowRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

/** Anillo con el porcentaje de encaje: qué tanto cumple lo que la persona eligió. */
function Anillo({ valor }: { valor: number }) {
  const r = 22; const c = 2 * Math.PI * r;
  const color = valor >= 80 ? "var(--success)" : valor >= 50 ? "#1d6ff2" : "#b45309";
  return (
    <div className="relative grid size-[3.6rem] shrink-0 place-items-center" title="Qué tanto encaja con lo que elegiste">
      <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="26" cy="26" r={r} fill="none" stroke="var(--secondary)" strokeWidth="5" />
        <circle cx="26" cy="26" r={r} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - valor / 100)} className="anillo-llena" style={{ ["--anillo-c" as string]: `${c}` }} />
      </svg>
      <p className="text-center leading-none"><span className="block text-[13px] font-extrabold tabular-nums" style={{ color }}>{valor}%</span><span className="mt-0.5 block text-[8px] font-bold uppercase tracking-wide text-muted-foreground">encaje</span></p>
    </div>
  );
}

function Tarjeta({ job, lectura, onAplicar }: { job: Vacante; lectura: Lectura; onAplicar: () => void }) {
  const conSueldo = job.salarioMin > 0;
  const via = viaAplicar(job);
  const match = encaja(lectura);
  const hoy = esDeHoy(job.creado);
  return (
    <article className={`relative overflow-hidden rounded-[1.75rem] border bg-surface shadow-[0_24px_48px_-28px_rgb(10_47_92/.55)] ${job.destacada ? "border-[#ffd84d]" : "border-border"}`}>
      <div aria-hidden="true" className={`h-1.5 ${job.destacada ? "bg-[#ffd84d]" : "bg-gradient-to-r from-primary to-cta"}`} />
      <div className="p-5 sm:p-6">
        {(hoy || job.destacada) && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {hoy && <span className="inline-flex items-center gap-1 rounded-full bg-[#ffd84d] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#0a2f5c]"><Flame className="size-3" aria-hidden="true" /> Nueva hoy</span>}
            {job.destacada && <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white"><Sparkles className="size-3" aria-hidden="true" /> Destacada</span>}
          </div>
        )}
        <div className="flex items-start gap-3.5">
          <EmpresaAvatar nombre={job.empresa} className="size-14 text-2xl" />
          <div className="min-w-0 flex-1">
            <h2 className="text-balance text-xl font-extrabold leading-snug">{job.titulo}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{job.empresa} · {sinParentesis(job.provincia)}</p>
          </div>
          {lectura.encaje !== null && <Anillo key={job.id} valor={lectura.encaje} />}
        </div>

        {conSueldo && (
          <p className="mt-4 flex items-baseline gap-1.5 rounded-2xl bg-success/[.07] px-4 py-2.5">
            <span className="text-[1.6rem] font-extrabold leading-tight tabular-nums text-success">{job.salario}</span><span className="text-sm font-semibold text-muted-foreground">al mes</span>
          </p>
        )}

        {(lectura.razones.length > 0 || lectura.avisos.length > 0) && (
          <div className={`mt-4 rounded-2xl p-3.5 ${match ? "bg-success/[.07] ring-1 ring-success/15" : "bg-secondary"}`}>
            {lectura.razones.length > 0 && (
              <>
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-success">{match ? "Por qué encaja contigo" : "A tu favor"}</p>
                <ul className="mt-1.5 space-y-1 text-sm">{lectura.razones.map((r, i) => <li key={r} className="razon-entra flex items-start gap-2" style={{ animationDelay: `${120 + i * 70}ms` }}><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /><span>{r}</span></li>)}</ul>
              </>
            )}
            {lectura.avisos.length > 0 && (
              <ul className={`space-y-1 text-sm ${lectura.razones.length > 0 ? "mt-2.5 border-t border-border/60 pt-2.5" : ""}`}>{lectura.avisos.map((r) => <li key={r} className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#b45309]" aria-hidden="true" /><span>{r}</span></li>)}</ul>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-1.5 text-xs font-semibold text-muted-foreground">
          <span className="rounded-full bg-secondary px-2.5 py-1">{job.modalidad}</span>
          <span className="rounded-full bg-secondary px-2.5 py-1">{job.tipo}</span>
          {job.experiencia !== "No indica" && <span className="rounded-full bg-secondary px-2.5 py-1">{job.experiencia}</span>}
          <span className="rounded-full bg-secondary px-2.5 py-1">{via.texto}</span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2"><ClaridadPill job={job} /><span>{job.publicado}</span></span>
          <Link to="/vacantes/$id" params={{ id: job.id }} className="inline-flex items-center gap-1 font-bold text-primary hover:underline">Ver completa <ArrowRight className="size-3.5" aria-hidden="true" /></Link>
        </div>
      </div>
      <button type="button" onClick={onAplicar} className="sr-only">Aplicar a {job.titulo}</button>
    </article>
  );
}
