# Letras del sitio

Figtree (texto) y Unbounded (titulares), servidas desde el propio dominio desde el 19 dic 2026.
Antes se pedían a Google Fonts en cada visita: una conexión más a otro servidor antes de poder pintar la página.

- Son **exactamente los mismos archivos** que entrega Google (Figtree v9, Unbounded v12; huella SHA-256 comprobada), así que el sitio se ve igual.
- Origen: paquetes `@fontsource-variable/figtree` y `@fontsource-variable/unbounded` 5.3.1.
- Licencia: SIL Open Font License 1.1 (se pueden usar y redistribuir).
- Las reglas `@font-face` están al inicio de `src/styles.css`; los dos archivos «latin» se precargan en `src/routes/__root.tsx`.
- «latin-ext» solo se descarga si una página trae letras que no están en el grupo básico (casi nunca).
- De Unbounded no se trajeron los grupos de cirílico ni vietnamita (Google los ofrecía, pero el sitio no usa esas letras).

Si algún día se cambia la letra del sitio, hay que traer aquí los archivos nuevos o volver a enlazar Google Fonts.
