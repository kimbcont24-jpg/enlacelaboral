// Enlace Laboral: solo avisos en el teléfono (no guarda páginas ni funciona sin internet).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { cuerpo: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titulo || "Enlace Laboral", {
    body: d.cuerpo || "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: d.etiqueta || undefined,
    data: { url: d.url || "/guardadas" },
    lang: "es",
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/guardadas", self.location.origin).href;
  e.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const v of ventanas) { if (v.url.startsWith(self.location.origin) && "focus" in v) { await v.navigate(url).catch(() => {}); return v.focus(); } }
    return self.clients.openWindow(url);
  })());
});
