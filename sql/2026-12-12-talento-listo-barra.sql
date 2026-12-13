-- Talento Listo · calculadora con barra (12 dic 2026, noche). Aplicada como migración talento_listo_barra_cantidades.
-- Operativos de 5 a 30, profesionales de 3 a 10 (antes 20 y 5). Precio en src/lib/talento-listo.ts (precioDe, curva por tramos).
alter table public.ternas drop constraint if exists ternas_cantidad_check;
alter table public.ternas add constraint ternas_cantidad_check check (cantidad between 1 and 30);
-- terna_solicitar y terna_repetir: el tope pasó a least(greatest(v,3),10) profesionales y least(greatest(v,5),30) operativos.
