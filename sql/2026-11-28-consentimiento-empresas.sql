-- 28 nov 2026 · La casilla de consentimiento del registro de empresas no era obligatoria en la práctica
-- (el formulario /auth usa noValidate y la casilla solo tenía `required`). Kim creó una cuenta sin marcarla.
-- Arreglo en el sitio: Consentimiento.tsx detiene el envío del formulario si no está marcada (todos los formularios).
-- Constancia en la base: cuándo y qué versión aceptó cada empresa nueva.
alter table public.empresas add column if not exists consentimiento_at timestamptz;
alter table public.empresas add column if not exists consentimiento_version text;
alter table public.empresas alter column consentimiento_at set default now();
alter table public.empresas alter column consentimiento_version set default 'empresa-2026-11-28';
-- Las 13 empresas que existían quedan en null (registradas antes de que la casilla fuera obligatoria).
