/**
 * Motor de efectos de página (catálogo de efectos de Kim), sin librerías.
 * - .fx-reveal → aparece al entrar en pantalla (recibe .is-in).
 * - [data-fx-seen] → recibe .is-seen al entrar (para pausar animaciones hasta que se vean).
 * - [data-scrub] → recibe --p de 0 a 1 mientras se baja ("steps" = a lo largo de todo el elemento).
 * - [data-count] → número que cuenta al entrar.
 * - .fx-tilt → se inclina con el cursor (solo ratón).
 * - [data-fx-depth] → pone --mx / --my con el cursor (profundidad de la portada).
 * - [data-fx-stack-first] + [data-fx-stack] → la segunda sección se monta sobre la primera.
 * - [data-fx-progreso] → barra de avance (scaleX con el scroll de la página).
 * Sin JavaScript o con movimiento reducido todo queda visible y quieto.
 */
export function iniciarFx(root: HTMLElement): () => void {
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const limpiar: (() => void)[] = [];
  const on = <K extends keyof WindowEventMap>(t: Window | HTMLElement, ev: K, fn: (e: WindowEventMap[K]) => void, opt?: AddEventListenerOptions) => {
    t.addEventListener(ev, fn as EventListener, opt);
    limpiar.push(() => t.removeEventListener(ev, fn as EventListener, opt));
  };

  // ---------- Alto del menú fijo (para lo que se pega debajo) ----------
  const menu = document.querySelector<HTMLElement>("nav.sticky");
  const altoMenu = () => (menu ? menu.offsetHeight : 0);
  const ponerMenu = () => root.style.setProperty("--hdr", `${altoMenu()}px`);
  ponerMenu();
  if (menu) { const roM = new ResizeObserver(ponerMenu); roM.observe(menu); limpiar.push(() => roM.disconnect()); }

  // ---------- Barra de avance (también con movimiento reducido: no es animación) ----------
  const barras = [...root.querySelectorAll<HTMLElement>("[data-fx-progreso]")];
  let rafProg = 0;
  const progreso = () => {
    rafProg = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const k = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    barras.forEach((b) => { b.style.transform = `scaleX(${k.toFixed(4)})`; });
  };
  if (barras.length) {
    progreso();
    on(window, "scroll", () => { if (!rafProg) rafProg = requestAnimationFrame(progreso); }, { passive: true });
  }

  // ---------- Números que cuentan ----------
  const numeros = [...root.querySelectorAll<HTMLElement>("[data-count]")];
  if (quieto) {
    numeros.forEach((el) => { el.textContent = el.dataset.fmt === "miles" ? Number(el.dataset.count).toLocaleString("en-US") : (el.dataset.count ?? el.textContent); });
  } else if (numeros.length) {
    const ioN = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      ioN.unobserve(e.target);
      const el = e.target as HTMLElement;
      const meta = Number(el.dataset.count) || 0;
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400);
        const n = Math.round(meta * (1 - (1 - k) ** 3));
        el.textContent = el.dataset.fmt === "miles" ? n.toLocaleString("en-US") : String(n);
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: .4 });
    numeros.forEach((el) => { el.textContent = "0"; ioN.observe(el); });
    limpiar.push(() => { ioN.disconnect(); numeros.forEach((el) => { el.textContent = el.dataset.fmt === "miles" ? Number(el.dataset.count).toLocaleString("en-US") : (el.dataset.count ?? ""); }); });
  }

  if (quieto) {
    root.querySelectorAll<HTMLElement>("[data-scrub]").forEach((el) => { el.style.setProperty("--p", "1"); el.classList.add("is-seen"); });
    root.querySelectorAll<HTMLElement>("[data-fx-seen]").forEach((el) => el.classList.add("is-seen"));
    return () => limpiar.forEach((f) => f());
  }

  // ---------- Aparecer al bajar ----------
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add(e.target.classList.contains("fx-reveal") ? "is-in" : "is-seen");
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -8% 0px", threshold: .08 });
  const observar = (scope: ParentNode) => {
    scope.querySelectorAll<HTMLElement>(".fx-reveal:not(.is-in), [data-fx-seen]:not(.is-seen)").forEach((el) => io.observe(el));
  };
  observar(root);
  root.classList.add("fx-anim");
  // Contenido que aparece después (por ejemplo, al cambiar de puesto) también se observa.
  const mo = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
    if (!(n instanceof HTMLElement)) return;
    if (n.matches(".fx-reveal:not(.is-in), [data-fx-seen]:not(.is-seen)")) io.observe(n);
    observar(n);
  })));
  mo.observe(root, { childList: true, subtree: true });
  limpiar.push(() => { io.disconnect(); mo.disconnect(); });

  // ---------- Motor de scroll ----------
  let rafS = 0;
  const dibujar = () => {
    rafS = 0;
    const vh = window.innerHeight;
    root.querySelectorAll<HTMLElement>("[data-scrub]").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      const p = el.dataset.scrub === "steps" ? (vh * .85 - r.top) / (r.height * .9 + vh * .15) : (vh - r.top) / (vh * .7);
      const k = Math.max(0, Math.min(1, p));
      el.style.setProperty("--p", k.toFixed(3));
      if (k > .55) el.classList.add("is-seen");
    });
  };
  root.classList.add("fx-scrubbing");
  const pedir = () => { if (!rafS) rafS = requestAnimationFrame(dibujar); };
  dibujar();
  on(window, "scroll", pedir, { passive: true });
  on(window, "resize", pedir);

  // ---------- Inclinación con el cursor ----------
  on(root, "pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const card = (e.target as HTMLElement).closest<HTMLElement>(".fx-tilt");
    if (!card) return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    card.style.setProperty("--ry", `${((x - .5) * 10).toFixed(2)}deg`);
    card.style.setProperty("--rx", `${((.5 - y) * 10).toFixed(2)}deg`);
    card.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    card.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
  });
  on(root, "pointerout", (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>(".fx-tilt");
    if (card && !card.contains(e.relatedTarget as Node | null)) { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); }
  });

  // ---------- Profundidad en la portada ----------
  if (window.matchMedia("(pointer: fine)").matches) {
    root.querySelectorAll<HTMLElement>("[data-fx-depth]").forEach((zona) => {
      on(zona, "pointermove", (e) => {
        const r = zona.getBoundingClientRect();
        zona.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        zona.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
      });
      on(zona, "pointerleave", () => { zona.style.setProperty("--mx", "0"); zona.style.setProperty("--my", "0"); });
    });
  }

  // ---------- Una sección se monta sobre otra ----------
  const hero = root.querySelector<HTMLElement>("[data-fx-stack-first]");
  const next = root.querySelector<HTMLElement>("[data-fx-stack]");
  if (hero && next) {
    hero.classList.add("fx-stack-first");
    next.classList.add("fx-stack");
    const pintar = () => {
      const p = Math.max(0, Math.min(1, (window.innerHeight - next.getBoundingClientRect().top) / window.innerHeight));
      hero.style.setProperty("--fx-cover", p.toFixed(3));
      hero.style.transform = p ? `scale(${(1 - p * .06).toFixed(4)})` : "";
    };
    const ubicar = () => {
      hero.style.position = "sticky";
      hero.style.top = `${Math.min(altoMenu(), window.innerHeight - hero.offsetHeight)}px`;
      pintar();
    };
    const ro = new ResizeObserver(ubicar);
    ro.observe(hero);
    let rafH = 0;
    on(window, "scroll", () => { if (!rafH) rafH = requestAnimationFrame(() => { rafH = 0; pintar(); }); }, { passive: true });
    on(window, "resize", ubicar);
    ubicar();
    limpiar.push(() => {
      ro.disconnect();
      hero.classList.remove("fx-stack-first"); next.classList.remove("fx-stack");
      hero.style.position = ""; hero.style.top = ""; hero.style.transform = "";
    });
  }

  return () => { limpiar.forEach((f) => f()); root.classList.remove("fx-anim", "fx-scrubbing"); };
}
