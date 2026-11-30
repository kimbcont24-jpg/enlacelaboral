export type Talento = { id: string; nombre: string; puesto: string | null; ciudad: string | null; resumen: string | null; habilidades: string | null; idiomas: string | null; disponibilidad: string | null; licencia: string | null; experiencia: { puesto: string; empresa: string; desde: string; hasta: string }[]; educacion: { titulo: string; centro: string }[]; actualizado: string; invitado: boolean };
export type MiInvitacion = { id: string; estado: string; created_at: string; mensaje: string | null; empresa: string; verificada: boolean; vacante_id: string; titulo: string; provincia: string; salario_min: number; salario_max: number | null };
export type Database = {
  __InternalSupabase: { PostgrestVersion: "14.5" };
  public: {
    Tables: {
      aplicaciones: {
        Row: { contacto: string; created_at: string; id: string; mensaje: string | null; nombre: string; vacante_id: string; enviada_at: string | null; etapa: string; nota: string | null; etapa_at: string | null; puntaje: number | null; entrevista_at: string | null; entrevista_lugar: string | null; historial: unknown; respuestas: unknown };
        Insert: { contacto: string; created_at?: string; id?: string; mensaje?: string | null; nombre: string; vacante_id: string; respuestas?: unknown };
        Update: { [k: string]: unknown };
        Relationships: [{ foreignKeyName: "aplicaciones_vacante_id_fkey"; columns: ["vacante_id"]; isOneToOne: false; referencedRelation: "vacantes"; referencedColumns: ["id"] }];
      };
      borradores: {
        Row: { id: string; created_at: string; origen: string; estado: string; texto: string; titulo: string | null; empresa: string | null; provincia: string | null; contacto_nombre: string | null; contacto_email: string | null; contacto_telefono: string | null; fuente: string | null; fuente_url: string | null; datos: Record<string, unknown> | null };
        Insert: { texto: string; [k: string]: unknown };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      blog_articulos: {
        Row: { id: string; slug: string; titulo: string; bajada: string; contenido: string; categoria: string; etiquetas: string[]; portada: string | null; autor: string; autor_cargo: string; estado: string; destacado: boolean; publicado_at: string | null; created_at: string; updated_at: string };
        Insert: { slug: string; titulo: string; [k: string]: unknown };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      contenido_sitio: {
        Row: { clave: string; updated_at: string; valor: string };
        Insert: { clave: string; updated_at?: string; valor?: string };
        Update: { clave?: string; updated_at?: string; valor?: string };
        Relationships: [];
      };
      empresas: {
        Row: { contacto_email: string | null; contacto_nombre: string | null; contacto_telefono: string | null; created_at: string; id: string; nombre: string; owner_id: string; provincia: string | null; rnc: string; sector: string | null; verificada: boolean; plantillas: unknown; plan: string; plan_hasta: string | null; descripcion: string | null; sitio_web: string | null; prueba_usada: boolean };
        Insert: { owner_id: string; nombre: string; rnc: string; [k: string]: unknown };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      candidatos: {
        Row: { user_id: string; cv: unknown; plantilla: string | null; guardadas: unknown; postulaciones: unknown; versiones: unknown; updated_at: string; created_at: string; visible: boolean; visible_at: string | null };
        Insert: { user_id: string; cv?: unknown; plantilla?: string | null; guardadas?: unknown; postulaciones?: unknown; versiones?: unknown; updated_at?: string };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      alianzas: {
        Row: { id: string; tipo: string; institucion: string; contacto_nombre: string; contacto_cargo: string | null; correo: string; telefono: string | null; provincia: string | null; interes: string[]; mensaje: string | null; estado: string; created_at: string };
        Insert: { tipo: string; institucion: string; contacto_nombre: string; correo: string; [k: string]: unknown };
        Update: { estado?: string };
        Relationships: [];
      };
      solicitudes_datos: {
        Row: { id: string; tipo: string; nombre: string; contacto: string; detalle: string | null; vacante: string | null; cuenta: string | null; estado: string; created_at: string };
        Insert: { tipo: string; nombre: string; contacto: string; detalle?: string | null; vacante?: string | null; cuenta?: string | null };
        Update: { estado?: string };
        Relationships: [];
      };
      jornadas: {
        Row: { id: string; empresa_id: string; owner_id: string; titulo: string; descripcion: string | null; fecha: string; hasta: string | null; lugar: string; provincia: string; puestos: string[]; llevar: string | null; cupo: number | null; estado: string; created_at: string };
        Insert: { empresa_id: string; titulo: string; fecha: string; lugar: string; provincia: string; [k: string]: unknown };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      inscripciones_jornada: {
        Row: { id: string; jornada_id: string; nombre: string; contacto: string; puesto: string | null; mensaje: string | null; asistio: boolean | null; created_at: string };
        Insert: { [k: string]: unknown };
        Update: { asistio?: boolean | null };
        Relationships: [];
      };
      invitaciones: {
        Row: { id: string; empresa_id: string; owner_id: string; candidato_id: string; vacante_id: string; mensaje: string | null; estado: string; created_at: string; respondida_at: string | null };
        Insert: { [k: string]: unknown };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      solicitudes_empresa: {
        Row: { id: string; empresa_id: string; owner_id: string; tipo: string; vacante_id: string | null; estado: string; created_at: string; detalle: string | null };
        Insert: { empresa_id: string; tipo: string; owner_id?: string; vacante_id?: string | null; estado?: string; detalle?: string | null };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      pedidos_servicios: {
        Row: { id: string; codigo: string; paquete: string; precio: number; nombre: string; contacto: string; correo: string | null; puesto: string | null; cv_texto: string | null; notas: string | null; estado: string; avisado_at: string | null; pagado_at: string | null; entregado_at: string | null; created_at: string };
        Insert: { [k: string]: unknown };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      hojas_vacantes: {
        Row: { id: string; nombre: string; url: string; activa: boolean; ultima_sync: string | null; resultado: string | null; created_at: string; preguntas: unknown };
        Insert: { nombre: string; url: string; activa?: boolean };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      reportes: {
        Row: { id: string; vacante_id: string; motivo: string; detalle: string | null; estado: string; created_at: string };
        Insert: { [k: string]: unknown };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      registro_actividad: {
        Row: { id: number; at: string; usuario: string | null; tabla: string; accion: string; detalle: Record<string, unknown> | null };
        Insert: { [k: string]: unknown };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      user_roles: {
        Row: { id: string; role: "admin" | "user"; user_id: string };
        Insert: { id?: string; role: "admin" | "user"; user_id: string };
        Update: { [k: string]: unknown };
        Relationships: [];
      };
      vacantes: {
        Row: { area: string; beneficios: string[]; created_at: string; descripcion: string; destacada: boolean; empresa_id: string; estado: string; etiquetas: string[]; experiencia: string; id: string; modalidad: string; owner_id: string; provincia: string; requisitos: string[]; salario_max: number | null; salario_min: number; tipo: string; titulo: string };
        Insert: { empresa_id: string; owner_id: string; titulo: string; [k: string]: unknown };
        Update: { [k: string]: unknown };
        Relationships: [{ foreignKeyName: "vacantes_empresa_id_fkey"; columns: ["empresa_id"]; isOneToOne: false; referencedRelation: "empresas"; referencedColumns: ["id"] }];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      jornadas_publicas: { Args: { p_id?: string | null }; Returns: unknown[] };
      inscribirse_jornada: { Args: { p_jornada: string; p_nombre: string; p_contacto: string; p_puesto?: string | null; p_mensaje?: string | null }; Returns: number };
      mi_dueno: { Args: Record<string, never>; Returns: string | null };
      equipo_aceptar: { Args: Record<string, never>; Returns: string | null };
      equipo_lista: { Args: Record<string, never>; Returns: { id: string; email: string; nombre: string | null; estado: string; created_at: string; soy_yo: boolean; dueno: boolean }[] };
      equipo_invitar: { Args: { p_email: string; p_nombre?: string | null }; Returns: string };
      equipo_quitar: { Args: { p_id: string }; Returns: undefined };
      talento_buscar: { Args: { p_q?: string | null; p_provincia?: string | null }; Returns: Talento[] };
      invitar_candidato: { Args: { p_candidato: string; p_vacante: string; p_mensaje?: string | null }; Returns: number };
      responder_invitacion: { Args: { p_id: string; p_acepta: boolean; p_mensaje?: string | null }; Returns: undefined };
      mis_invitaciones: { Args: Record<string, never>; Returns: MiInvitacion[] };
      iniciar_prueba: { Args: Record<string, never>; Returns: string };
      registrar_vista: { Args: { p_vacante: string }; Returns: undefined };
      vistas_mis_vacantes: { Args: { p_dias?: number }; Returns: { vacante_id: string; dia: string; n: number }[] };
      empresa_publica: { Args: { p_empresa?: string | null; p_vacante?: string | null }; Returns: { id: string; nombre: string; sector: string | null; provincia: string | null; descripcion: string | null; sitio_web: string | null; verificada: boolean; activas: number; pro: boolean; responde_pct: number | null; responde_horas: number | null; contratados: number }[] };
      suscribir_alerta: { Args: { p_email: string; p_area?: string | null; p_provincia?: string | null; p_coleccion?: string | null }; Returns: string };
      total_alertas_estado: { Args: Record<string, never>; Returns: number };
      crear_pedido: { Args: { p_paquete: string; p_nombre: string; p_contacto: string; p_correo: string | null; p_puesto: string | null; p_cv: string | null; p_notas: string | null }; Returns: { codigo: string; precio: number } };
      importar_vacantes_admin: { Args: { p_filas: unknown }; Returns: { creadas: number; actualizadas: number; cerradas: number; omitidas: { fila: number; motivo: string }[] } };
      renovar_vacante: { Args: { p_renov: string; p_cerrar?: boolean }; Returns: { accion: "renovada" | "cerrada" | "vencida"; titulo?: string } };
      panel_admin: { Args: Record<string, never>; Returns: unknown };
      usuarios_admin: { Args: Record<string, never>; Returns: { id: string; email: string; nombre: string | null; creado: string; ultimo_acceso: string | null; es_admin: boolean }[] };
      alertas_admin: { Args: Record<string, never>; Returns: { email: string; area: string | null; provincia: string | null; activa: boolean; created_at: string; ultimo_envio: string | null }[] };
      cambiar_admin: { Args: { p_user: string; p_admin: boolean }; Returns: undefined };
      reportar_vacante: { Args: { p_id: string; p_motivo: string; p_detalle?: string | null }; Returns: undefined };
      baja_alerta: { Args: { p_token: string }; Returns: string };
    };
    Enums: { app_role: "admin" | "user" };
    CompositeTypes: { [_ in never]: never };
  };
};
