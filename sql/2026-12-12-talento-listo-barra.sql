-- Talento Listo · calculadora con barra (12 dic 2026, noche). Aplicada como migración talento_listo_barra_cantidades.
-- Operativos de 5 a 30, profesionales de 3 a 10 (antes 20 y 5). Precio en src/lib/talento-listo.ts (precioDe, curva por tramos).
alter table public.ternas drop constraint if exists ternas_cantidad_check;
alter table public.ternas add constraint ternas_cantidad_check check (cantidad between 1 and 30);
-- terna_solicitar y terna_repetir: el tope pasó a least(greatest(v,3),10) profesionales y least(greatest(v,5),30) operativos.

-- Pedido a la medida (migraciones talento_listo_extras_plan, talento_listo_ver_extras, talento_listo_expres_limite):
--  ternas.extras text[] (urgente | entrevistas | destacada | radar), ternas.frecuencia ('unico' | 'mensual'), ternas.total_cotizado int.
--  terna_solicitar guarda extras (filtra valores desconocidos y quita «urgente» si son más de 10 operativos o 5 profesionales),
--  frecuencia y total (0 a 500,000). terna_ver devuelve extras, frecuencia y total_cotizado.

-- Conexión total (migraciones talento_listo_conexion_total y talento_listo_mi_empresa):
--  banco_elegibles + salario_esperado, turnos[], ingles, licencia, vehiculo, otros_puestos; banco_inscribir los guarda.
--  terna_solicitar exige cuenta: sin sesión → sin_cuenta; sin empresa (dueña o miembro activo) → sin_empresa (el admin puede probar).
--  ternas.empresa_id; el pedido toma nombre, RNC y verificación de la cuenta de empresa; primer pedido gratis uno por empresa.
--  mi_empresa_id(), tl_mi_empresa() (empresa de quien entra) y mis_ternas() (pedidos para el panel de la empresa, sin notas internas).

-- Centro con carácter (13 dic 2026; migraciones centro_talento_avisos_cobros y centro_talento_aviso_texto):
--  privado.avisos_equipo + triggers: pedido nuevo (ternas), dijo sí y reemplazo (terna_invitaciones), persona nueva (banco_elegibles).
--  avisos_equipo_pendientes / avisos_equipo_marcar (clave 'avisos'): /api/avisos-candidato los envía por Web Push a las cuentas admin.
--  equipo_tiene_push(). Cobros: ternas.cobro (pendiente|facturado|pagado|cortesia), cobro_monto, cobro_at, comprobante.

-- Piloto automático (13 dic 2026; migraciones talento_listo_piloto_automatico, _plazo_fix, _textos, _push_banco, _estado_push_banco):
--  ternas.auto; terna_invitaciones.auto y recordado_at; privado.tl_puntaje, tl_autoarmar, tl_piloto (cron 'talento-listo-piloto' :35 cada hora),
--  tl_resumen_diario (cron 'talento-listo-resumen' 8:05 a. m. RD); trigger piloto_terna (al pedir, al verificar, al entregar avisa a la empresa);
--  oportunidad_responder mete en la lista a quien dice sí y busca a otro si dice no; avisos a equipo, empresas (para_user) y Banco (para_banco).
--  banco_push / banco_tiene_push: la persona del Banco activa avisos con su enlace privado. tl_piloto_ahora / tl_piloto_estado para el Centro.
