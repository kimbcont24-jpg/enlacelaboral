-- 21 dic 2026 · Restaurar el texto completo de las vacantes que enviaron las empresas.
-- Copia de respaldo antes de cambiar nada.
create table if not exists privado.respaldo_texto_21dic as select id, descripcion, requisitos, etiquetas, now() as guardado from public.vacantes where false;
insert into privado.respaldo_texto_21dic select id, descripcion, requisitos, etiquetas, now() from public.vacantes where id in ('ac6fe5f8-9929-43d6-8c19-b5e08c10f9e1','997c7593-3884-408c-ae9e-c24cded910de','5d1b4599-6552-4f4b-8ba0-02707b9987d0','2d52f1e2-d4bc-4981-8c9e-1221483e70ab','813fee69-96e8-432b-9009-af2e5dd1239e','9a10cee5-b176-4736-9122-7fc1b7135627','bec1aa7a-f973-40ec-b427-7e4b3b9fa4a8','b8422f67-7566-464d-9a36-1a76a09abe69','8597650f-780e-49f2-b9d1-64bb1d079926','4aab238d-a75a-49e7-a3d4-c731dced5d6a','4b730526-db03-4a1a-85bb-55d19b0ea8df','8e847be5-ac8d-490e-8ec9-60f211852e72','12340f96-bd78-45d8-9580-b059bbabe9f6','f2be1816-1206-4be5-807c-e3ad303a5ec1','b1afbca0-002c-4a9d-9512-7c89b7c6167a','779033f8-33f3-48c0-8aab-7dc51a79c257','df7b6c23-f038-40f4-901e-69ec82c3a314','c3d4ac00-dd3b-41f3-a0be-ae1b919980e1','1d2c4fc0-e88c-412c-ad69-aa06bd3486cc','88cc3d31-5da1-4dee-877d-8eeba81ddde1','c84d7256-368b-4639-911b-171cad2b24e7','27df7ede-a6ee-493e-b77e-c801b2571741','cdfe8fb1-62b0-4d48-b3e3-a4be41473236','0624b572-e93f-481a-b463-c9878a898d5e','10d02278-4ff0-4b15-9c37-ce476c4409d1','9485acb9-2254-4b6e-b46a-7515e6c5b554','8a60f435-2ca3-49cb-b4dc-5b693bdacbd3');

-- AGENTE DE CALL CENTER | DRC CENTER
update public.vacantes set descripcion = $TXT$-Habilidades de comunicación y competencias de servicio al cliente.
-Manejo de objeciones.
-Hablar con fluidez
-Puntual
-Trabajar bajo presion.

 -  Nuestro horario de trabajo es de lunes a viernes de 7:00 AM A 4:00 PM, y dos sabados al mes
     -  tiene disponibilidad de horario?
     -  tiene experiencia en call center, en cual?
Seguro de salud cubierto por la empresa y no se descuenta al empleado.
-Pago de Afp cubierto por la empresa y no se descuenta al empleado.
-Comisiones por ventas.
-Bonificaciones por cumplimiento

envía tu hoja de vida y luego de llamamos  aqui: mgulap@outlook.com$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = 'ac6fe5f8-9929-43d6-8c19-b5e08c10f9e1';
-- Corredor | Consultoría Zaltiel
update public.vacantes set descripcion = $TXT$Recoger los cuadres diariamente de las agencias que tenga asignadas y entregarlos a caja.
2. Asegurar que todos los cuadres recibidos cuenten con los recibos que respaldan los mismos
debidamente llenados y firmados, cuidando que no existan faltantes no reportados con anterioridad y
siendo responsable de esto en caso de existir hallazgos en la revisión en caja.
3. Entregar el dinero de las pérdidas a tiempo a las agencias y al momento de hacerlo cada vendedora que
reciba algún cuadre deberá firmar de recibido, ese reporte deberá ser entregado a caja a final del día
con los cuadres.
4. Llamar al departamento de Gestión Humana en caso de cualquier eventualidad, (sucursales cerradas,
faltantes, cajas fuertes cerradas, entre otros) para que dicho departamento pueda proceder bajo las
medidas de lugar.
5. Atender ante cualquier siniestro a los pasajeros y autoridades y seguir el procedimiento en caso de
siniestro.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '997c7593-3884-408c-ae9e-c24cded910de';
-- Técnico de refrigeración | CSP Chiller Service Provide SRL
update public.vacantes set descripcion = $TXT$Objetivo general del puesto:
Realizar trabajos de instalación, mantenimiento preventivo y correctivo, diagnóstico y reparación de equipos y sistemas de refrigeración comercial, garantizando su funcionamiento eficiente y el cumplimiento de los estándares de calidad y seguridad establecidos por la empresa.

Requisitos:
-Técnico graduado en Refrigeración.
-Experiencia mínima de 1 a 2 años en instalación, mantenimiento y reparación de equipos de refrigeración.
-Conocimientos de refrigeración comercial y diagnóstico de fallas.
-Manejo de herramientas y equipos de medición.
-Conocimientos básicos de electricidad y controles eléctricos.
-Capacidad para identificar y solucionar problemas técnicos.
-Responsabilidad, puntualidad, organización y disposición para trabajar en equipo.
-Disponibilidad para realizar trabajos en distintas localidades, según las necesidades de la empresa.
-Licencia de conducir vigente (preferible, según las funciones del puesto).$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '5d1b4599-6552-4f4b-8ba0-02707b9987d0';
-- Ayudante de Instalador de Proyecto | CSP Chiller Service Provide SRL
update public.vacantes set descripcion = $TXT$Objetivo general del puesto:
Brindar apoyo en el ensamblaje, instalación y montaje de equipos y sistemas de refrigeración industrial (Chillers), garantizando la correcta ejecución de los trabajos asignados, el uso adecuado de herramientas y materiales, y el cumplimiento de los estándares de calidad y seguridad establecidos por la empresa.

Función del puesto:
-Apoyar en el ensamblaje y armado de equipos de refrigeración y sistemas Chiller.
-Colaborar en el montaje e instalación de componentes mecánicos de los equipos.
-Asistir en la instalación de tuberías, conexiones, soportes y estructuras.
-Preparar materiales, herramientas y equipos necesarios para los proyectos.
-Apoyar en trabajos de mantenimiento preventivo y correctivo de equipos de refrigeración.
-Realizar cortes, ajustes, perforaciones y trabajos básicos de ensamblaje según las instrucciones técnicas.
-Mantener el área de trabajo organizada y cumplir con las normas de seguridad.
-Brindar apoyo al personal técnico durante las instalaciones y servicios en las instalaciones de los clientes.

Requisitos:
-Bachillerato concluido (preferiblemente).
-Conocimientos básicos de refrigeración, climatización o mecánica.
-Experiencia o conocimientos en armado, ensamblaje y montaje de equipos.
-Habilidad para utilizar herramientas manuales y eléctricas.
-Conocimientos básicos en instalación de tuberías, conexiones y estructuras metálicas.
-Capacidad para seguir instrucciones técnicas y trabajar en equipo.
-Disponibilidad para realizar trabajos de instalación en diferentes localidades.
-Responsabilidad, disposición para aprender, iniciativa y buena actitud de trabajo.
DISPONIBILIDAD INMEDIATA-$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '2d52f1e2-d4bc-4981-8c9e-1221483e70ab';
-- Ayudante de Refrigeración | CSP Chillerservice Provide SRL
update public.vacantes set descripcion = $TXT$Objetivo del Puesto:
Brindar soporte técnico y logístico al técnico principal en las labores de instalación, mantenimiento y reparación de sistemas de refrigeración y Chiller, asegurando la eficiencia operativa y el cumplimiento de los estándares de la empresa.

Funciones del Puesto:
-Asistir en la instalación, puesta en marcha y pruebas de equipos.
-Apoyar en tareas de mantenimiento preventivo y correctivo bajo supervisión.
-Manejo adecuado de herramientas, transporte de equipos y materiales.
-Limpieza y organización del área de trabajo.
-Cumplir con los procedimientos de seguridad establecidos.

Requisitos:
-Educación secundaria o Bachillerato completado.
-Conocimientos básicos deseables en refrigeración o electricidad.
-Proactividad, responsabilidad y capacidad para seguir instrucciones.
-Disponibilidad para trabajar a tiempo completo y en horarios flexibles.
-Capacidad para el trabajo en equipo.

Aplicar:
Whatsapp: (809) 982-9564 
Correo Electrónico: recursos.humanoscsp2@gmail.com
¡Únete a nuestro equipo!$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '813fee69-96e8-432b-9009-af2e5dd1239e';
-- Coordinador(a) de Ventas y Promociones | Rojo Gas
update public.vacantes set descripcion = $TXT$ROJO GAS
¡Estamos en
búsqueda de talento!
Coordinador(a) de
Ventas y Promociones
db Perfil del Puesto
Buscamos un(a) profesional dinámico(a), con habilidades () Requisitos
comerciales, analíticas y de liderazgo, para coordinar y
supervisar las estrategias de ventas y promociones de V Licenciatura en Mercadeo, Administración
nuestra empresa. de Empresas o carreras afines.
Principales Responsabilidades v Experiencia en ventas y promociones.
Habilidades de comunicación,
Conectar con clientes y desarrollar oportunidades comerciales. negociación y liderazgo.
Diseñar y ejecutar estrategias promocionales. Y Capacidad analítica y organización.
Elaborar presupuestos y dar seguimiento a su ejecución. Y Disponibilidad para trabajo de campo.
Analizar reportes y evaluar resultados. v Vehículo propio.
Supervisar al equipo de ventas y promociones. v Marketing Digital.
¿Cómo Aplicar?
Envía tu currículum actualizado a:
reclutamiento@rojogas.com
Asunto: Coordinador(a) de Ventas y Promociones.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '9a10cee5-b176-4736-9122-7fc1b7135627';
-- Auxiliar de Almacén | Omegatech
update public.vacantes set descripcion = $TXT$¡OPORTUNIDAD DE EMPLEO EN OMEGATECH! 

Estamos buscando talento para unirse a nuestro equipo.

En Omegatech, empresa del sector tecnológico, nos encontramos en la búsqueda de personal para el área de Operaciones, para ocupar la posición de:

AUXILIAR DE ALMACÉN

Requisitos:
- Ser estudiante universitario activo de las carreras de Administración de Empresas, Mercadeo, Ingeniería en Sistemas o Ingeniería Industrial.
- Residir en Santo Domingo, con fácil acceso a la zona de Herrera.
- Ser una persona proactiva, organizada y con capacidad de planificación.
- Tener habilidades para el trabajo en equipo.
- Poseer conocimientos sobre gestión integral de almacenes.

Ofrecemos:
- Salario mensual: RD$29,988.00
- Beneficios de ley.
- Beneficios marginales.
- Oportunidades de crecimiento y desarrollo profesional.

¿Te interesa formar parte de nuestro equipo?

Envía tu currículum actualizado al siguiente correo electrónico:

📩 reclutamiento@omega.com.do

¡Únete a Omegatech y desarrolla tu potencial profesional con nosotros!$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = 'bec1aa7a-f973-40ec-b427-7e4b3b9fa4a8';
-- Vendedora o Cajera de tienda | Zona Women
update public.vacantes set descripcion = $TXT$*Buscamos talentos como Vendedores o cajeros de tienda en Santiago

Requisitos:

Residir en Santiago
Bachiller
Disponibilidad para laborar en horario de lunes a  sábado (9:00am./6:00pm.)

Beneficios:

Sueldo mensual RD$18,421.20, más pago de horas extras,
sueldo de navidad, vacaciones, seguro médico/ plan básico.

Interesados/as, remitir sus currículums a la dirección de correo reclutamientozonawomen@gmail.com, o vía flota No. 809 952-6914$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = 'b8422f67-7566-464d-9a36-1a76a09abe69';
-- Mercaderista | Velvety
update public.vacantes set descripcion = $TXT$Velvety, empresa dominicana de manufactura de productos higiénicos, busca Mercaderistas para Santo Domingo, Santiago y San Francisco de Macorís.

Funciones:
- Visitar los puntos de venta asignados (supermercados, colmados y farmacias).
- Mantener los productos Velvety exhibidos, surtidos y con precio visible.
- Revisar inventario en tienda, rotar productos y reportar faltantes.
- Aplicar las exhibiciones y promociones de la marca.

Requisitos:
- Bachiller.
- Disponibilidad para trasladarse entre puntos de venta.
- Residir en la zona a la que aplica (Santo Domingo, Santiago o San Francisco de Macorís).

Cómo aplicar: enviar el currículum a reclutamientos@velvety.do indicando en el asunto «Mercaderista – [ciudad]».$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '8597650f-780e-49f2-b9d1-64bb1d079926';
-- Mercaderista | Velvety
update public.vacantes set descripcion = $TXT$Velvety, empresa dominicana de manufactura de productos higiénicos, busca Mercaderistas para Santo Domingo, Santiago y San Francisco de Macorís.

Funciones:
- Visitar los puntos de venta asignados (supermercados, colmados y farmacias).
- Mantener los productos Velvety exhibidos, surtidos y con precio visible.
- Revisar inventario en tienda, rotar productos y reportar faltantes.
- Aplicar las exhibiciones y promociones de la marca.

Requisitos:
- Bachiller.
- Disponibilidad para trasladarse entre puntos de venta.
- Residir en la zona a la que aplica (Santo Domingo, Santiago o San Francisco de Macorís).

Cómo aplicar: enviar el currículum a reclutamientos@velvety.do indicando en el asunto «Mercaderista – [ciudad]».$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '4aab238d-a75a-49e7-a3d4-c731dced5d6a';
-- Mercaderista | Velvety
update public.vacantes set descripcion = $TXT$Velvety, empresa dominicana de manufactura de productos higiénicos, busca Mercaderistas para Santo Domingo, Santiago y San Francisco de Macorís.

Funciones:
- Visitar los puntos de venta asignados (supermercados, colmados y farmacias).
- Mantener los productos Velvety exhibidos, surtidos y con precio visible.
- Revisar inventario en tienda, rotar productos y reportar faltantes.
- Aplicar las exhibiciones y promociones de la marca.

Requisitos:
- Bachiller.
- Disponibilidad para trasladarse entre puntos de venta.
- Residir en la zona a la que aplica (Santo Domingo, Santiago o San Francisco de Macorís).

Cómo aplicar: enviar el currículum a reclutamientos@velvety.do indicando en el asunto «Mercaderista – [ciudad]».$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '4b730526-db03-4a1a-85bb-55d19b0ea8df';
-- Utility | Confidencial
update public.vacantes set descripcion = $TXT$Responsable de velar por la vigilancia y seguridad de las instalaciones del taller durante el turno nocturno, así como brindar apoyo en las diferentes actividades y tareas operativas que se desarrollan durante el día. El puesto requiere disponibilidad para trabajar en horario rotativo y disposición para realizar labores diversas.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '8e847be5-ac8d-490e-8ec9-60f211852e72';
-- Mecánico Vehiculos | NR Talentos
update public.vacantes set descripcion = $TXT$Estamos en la búsqueda de talento con formación técnica en mecánica para incorporarse a proyectos dinámicos y de alto rendimiento.
Requisitos principales:

Formación técnica culminada en Mecánica Automotriz o afines.

Orientación a la calidad, seguridad industrial y trabajo en equipo.

Capacidad de adaptación y resolución rápida de incidencias técnicas$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '12340f96-bd78-45d8-9580-b059bbabe9f6';
-- Ejecutivo Ventas Sector Bancario | Acurat
update public.vacantes set descripcion = $TXT$Buscamos un/a Ejecutivo/a de Negocios para integrarse a nuestro equipo y potenciar nuestras alianzas estratégicas y colocaciones.

Si te apasiona la prospección activa, la negociación B2B y el desarrollo de relaciones comerciales duraderas, ¡esta oportunidad es para ti!

Funciones Principales:

Búsqueda activa de oportunidades: Prospectar nuevos negocios e identificar oportunidades de venta para incrementar las colocaciones.
Gestión de alianzas: Visitar constantemente a constructoras e inmobiliarias para crear alianzas comerciales enfocadas en referimientos de créditos.
Atención personalizada: Atender los requerimientos de proyectos y participar en eventos del segmento para afianzar la red de contactos.
Acompañamiento comercial: Colaborar con los líderes de sucursal y canales de venta en gestiones comerciales del entorno.

Requisitos del Puesto:

Formación: Licenciatura en Mercadeo, Administración de Empresas o carreras afines.
Experiencia: Mínimo 1 año de experiencia comprobable en ventas o funciones similares en entidades bancarias o instituciones financieras.
Competencias: Orientación al servicio de calidad, capacidad de negociación y orientación a resultados.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = 'f2be1816-1206-4be5-807c-e3ad303a5ec1';
-- Ejecutivo/a de Ventas- (Santiago) | RR.HH G.E
update public.vacantes set descripcion = $TXT$-Licenciatura en mercadeo, comunicación, negocios o áreas afines
-Experiencia mínima de 1año en ventas , manejo de cartera
-Administrar y dar seguimiento a cartera de clientes asignadas
-Excelente  comunicación, proactividad y actitud de servicio
-Disponibilidad para visitar a clientes
-Conocimientos de Office (Excel ,Word y Power Point)
-Vehículo propio (preferible)
-Amplio conocimiento de la Zona a la cual está aplicando.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = 'b1afbca0-002c-4a9d-9512-7c89b7c6167a';
-- Camareras | Jomil
update public.vacantes set descripcion = $TXT$Estamos buscando Camareras para trabajar en un Bar and Lounge, ubicado en La Romana. Personas resposables, puntuales y proactivas.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '779033f8-33f3-48c0-8aab-7dc51a79c257';
-- Auditor y encuestadores | Data campo
update public.vacantes set descripcion = $TXT$Para realización de recorrido y levantamiento de negocios$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = 'df7b6c23-f038-40f4-901e-69ec82c3a314';
-- Chofer Temporal | Laesa LTD
update public.vacantes set descripcion = $TXT$Licencia de conducir categoría 03.
Experiencia en conducción (preferible).
Disponibilidad inmediata.
Responsabilidad y compromiso.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = 'c3d4ac00-dd3b-41f3-a0be-ae1b919980e1';
-- Delivery | Colmado Nelly
update public.vacantes set descripcion = $TXT$Estamos buscando delivery para trabajar en un colmado ubicado en Los Mina.
Interesado comunicarce al 849 206 7010$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '1d2c4fc0-e88c-412c-ad69-aa06bd3486cc';
-- Operador de simuladores de carreras | GP Experiences
update public.vacantes set descripcion = $TXT$Vacante: Operador de simuladores de carreras

Ubicación: SD Karting, Santo Domingo.

Horario: martes a jueves, de 6:00 p. m. a 10:00 p. m.

Remuneración: RD$6,500 mensuales.

No requiere experiencia previa.

Ofrecemos entrenamiento.

Funciones: operación de simuladores, atención a participantes y cuidado de equipos.

Los interesados pueden remitir su currículum a logistica@softgrouprd.com o escribir al número: +18299906610$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '88cc3d31-5da1-4dee-877d-8eeba81ddde1';
-- Personal de limpieza Temporal | Empresa en Santiago (confidencial)
update public.vacantes set descripcion = $TXT$- Período: 14 de diciembre al 5 de enero.
- Modalidad: temporal por cobertura de vacaciones.
- Feriados libres: 25 de diciembre y 1 de enero.
- Ubicación: Santiago.
- Funciones: limpieza de instalaciones de la empresa.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = 'c84d7256-368b-4639-911b-171cad2b24e7';
-- Auxiliar Contable | Corporación Ladylee
update public.vacantes set descripcion = $TXT$Encargado(a) de brindar soporte en los procesos contables y administrativos de la empresa, realizando registros, revisión y control de documentos financieros, facturas, comprobantes y conciliaciones bancarias.

Elaboración, revisión y procesamiento de planillas, incluyendo el registro de incidencias del personal, horas extras,
incapacidades, vacaciones, deducciones y demás movimientos salariales.

Apoyo en los procesos de crédito y cobro mediante el seguimiento de cuentas por cobrar, gestión de cobros a clientes, aplicación y registro de pagos, revisión de saldos pendientes y elaboración de reportes de antigüedad de cuentas.

Retención de la información contable y administrativa, velando por la exactitud de los registros, el cumplimiento de los procedimientos internos y el adecuado seguimiento de las operaciones del departamento.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '27df7ede-a6ee-493e-b77e-c801b2571741';
-- Ayudante de almacén en Jarabacoa | DH Asociados (firma reclutadora)
update public.vacantes set descripcion = $TXT$DH Asociados gestiona la selección para dos plazas presenciales en Jarabacoa. El puesto apoya la recepción y verificación de mercancía, su organización en almacén y la preparación de despachos. Se valora la experiencia en almacén, inventario o despacho. Indica tu disponibilidad para trabajar de forma presencial en Jarabacoa. Para postularte, envía tu CV a Gestión Humana al WhatsApp 849-875-8734 e indica tu nombre completo, el puesto y la ciudad. No se cobra por postularse.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = 'cdfe8fb1-62b0-4d48-b3e3-a4be41473236';
-- Vendedor de tienda en Santiago de los Caballeros | DH Asociados (firma reclutadora)
update public.vacantes set descripcion = $TXT$DH Asociados gestiona la selección para tres plazas presenciales de ventas en Santiago de los Caballeros. El puesto consiste en atender y orientar a clientes, presentar productos, dar seguimiento a cotizaciones y apoyar el cierre de ventas. Se valora experiencia en ventas de tienda o servicio al cliente. Indica tu disponibilidad para trabajar de forma presencial en Santiago de los Caballeros. Para postularte, envía tu CV por WhatsApp al 849-875-8734 con tu nombre completo, el puesto y la ciudad. No se cobra por postularse.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '0624b572-e93f-481a-b463-c9878a898d5e';
-- Vendedor de tienda en La Vega | DH Asociados (firma reclutadora)
update public.vacantes set descripcion = $TXT$DH Asociados gestiona la selección para tres plazas presenciales de ventas en La Vega. El puesto consiste en atender y orientar a clientes, presentar productos, dar seguimiento a cotizaciones y apoyar el cierre de ventas. Se valora experiencia en ventas de tienda o servicio al cliente. Indica tu disponibilidad para trabajar de forma presencial en La Vega. Para postularte, envía tu CV por WhatsApp al 849-875-8734 con tu nombre completo, el puesto y la ciudad. No se cobra por postularse.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '10d02278-4ff0-4b15-9c37-ce476c4409d1';
-- Cocinero | Camp David Ranch
update public.vacantes set descripcion = $TXT$Requisitos:
1) Experiencia previa en cocina.
2) Conocimiento básico de manipulación de alimentos.
3) Disponibilidad para horarios rotativos, fines de semana y días festivos.

Beneficios:
1) Estabilidad laboral.
2) Alimentación.
3) Transporte.
4) Seguros básico y complementario.
5) Todos los beneficios de ley.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '9485acb9-2254-4b6e-b46a-7515e6c5b554';
-- Auxiliar de Seguridad Industrial | Laesa LTD
update public.vacantes set descripcion = $TXT$- Realizar inspecciones de seguridad en las áreas de trabajo.
- Verificar el uso adecuado de los equipos de protección personal (EPP).
- Identificar y reportar condiciones y actos inseguros.
- Apoyar en charlas y capacitaciones de seguridad.
- Dar seguimiento a permisos de trabajo.
- Reportar incidentes y accidentes laborales.
- Verificar el cumplimiento de las normas de seguridad y orden en las instalaciones.$TXT$, requisitos = '{}', etiquetas = case when 'm:texto:empresa' = any(etiquetas) then etiquetas else etiquetas || 'm:texto:empresa' end where id = '8a60f435-2ca3-49cb-b4dc-5b693bdacbd3';
