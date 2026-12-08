export type TipoDocumento = 'SolicitudSimple' | 'ConstanciaLegalizada' | 'CopiaDni' | 'VoucherPago';

export function nombreDocumento(tipo: TipoDocumento): string {
  const nombres: Record<TipoDocumento, string> = {
    SolicitudSimple: 'Solicitud simple',
    ConstanciaLegalizada: 'Fotocopia de la constancia de trabajo legalizada',
    CopiaDni: 'Fotocopia del DNI',
    VoucherPago: 'Voucher de pago del tributo 08967 (Banco de la Nación o caja de la UNTELS)',
  };
  return nombres[tipo] ?? tipo;
}

export type EstadoExpediente =
  | 'Borrador'
  | 'Presentado'
  | 'Recibido'
  | 'Derivado'
  | 'Asignado'
  | 'EnVerificacionPresidente'
  | 'Observado'
  | 'Aprobado'
  | 'Concluido';

export type ResultadoPuntoValor = 'Correcto' | 'Observado';

export interface ExpedienteResumen {
  id: string;
  estado: EstadoExpediente;
  esReiterativo: boolean;
  fechaRegistro: string;
  fechaPresentacion: string | null;
  estudianteCodigo: string | null;
  estudianteNombre: string | null;
  // Observado y la Secretaria aun no notifico la devolucion al estudiante (cambio #39).
  devolucionPorNotificar: boolean;
}

export interface DocumentoExpediente {
  id: string;
  tipo: TipoDocumento;
  nombreOriginal: string;
  tamanoBytes: number;
  fechaCarga: string;
}

export interface ExpedienteDetalle {
  id: string;
  estado: EstadoExpediente;
  esReiterativo: boolean;
  fechaRegistro: string;
  fechaPresentacion: string | null;
  documentos: DocumentoExpediente[];
  entregaInforme: number;
  estudianteCodigo: string | null;
  estudianteNombre: string | null;
  // Observado y la Secretaria aun no notifico la devolucion al estudiante (cambio #39).
  devolucionPorNotificar: boolean;
  // Cambio #49: Secretaria y presidente siempre; el estudiante solo mientras corrige (sin el id).
  docenteEvaluadorId?: string | null;
  docenteEvaluadorNombre?: string | null;
  // Cambio #59: memorandum de derivacion; no llega al estudiante.
  memorandumNombre?: string | null;
  memorandumTamanoBytes?: number | null;
}

// Cambio #30: el expediente se identifica por el practicante (nombre y codigo), ya no por la empresa.
export function nombreExpediente(expediente: { estudianteNombre: string | null; estudianteCodigo: string | null }): string {
  const nombre = expediente.estudianteNombre ?? 'Estudiante';
  return expediente.estudianteCodigo ? `${nombre} (${expediente.estudianteCodigo})` : nombre;
}

export interface RequisitosTramite {
  documentos: TipoDocumento[];
  duracionMinimaMeses: number;
  horasMinimas: number;
  tamanoMaximoMb: number;
}

export type Severidad = 'Error' | 'Advertencia' | 'Sugerencia';

export interface ReglaResultado {
  codigo: string;
  descripcion: string;
  evaluable: boolean;
  cumple: boolean;
  severidad: Severidad | null;
  ocurrencias: number;
  detalle: string[];
}

export interface SugerenciaIA {
  origen: string;
  ubicacion: string;
  descripcion: string;
  severidad: Severidad;
}

export interface Prerrevision {
  modalidad: 'Automatica' | 'Manual';
  motivoManual: string | null;
  fecha: string;
  formatoAprobado: boolean;
  reglasCumplidas: number;
  reglasEvaluables: number;
  reglas: ReglaResultado[];
  sugerenciasIA: SugerenciaIA[];
}

export interface CargaDocente {
  docenteId: string;
  expedientesActivos: number;
  nombre: string | null;
}

// Especializacion de las practicas (cambio #29): catalogo, clasificacion del informe y lista ordenada de docentes.
export interface AreaEspecializacion {
  codigo: string;
  nombre: string;
  descripcion: string;
}

// Area del catalogo tal como la administra el presidente (cambio #38): incluye las desactivadas.
export interface AreaCatalogo extends AreaEspecializacion {
  activa: boolean;
  esOtro: boolean;
}

export interface ClasificacionInforme {
  areaPrincipal: string;
  areaSecundaria: string | null;
  justificacion: string | null;
  origen: 'IA' | 'Presidente';
  areaPrincipalIA: string;
  fecha: string;
  // Solo cuando el area es OTRO: area nueva que la IA sugiere agregar al catalogo (cambio #38).
  areaSugeridaNombre: string | null;
  areaSugeridaDescripcion: string | null;
}

export type CoincidenciaArea = 'SinClasificar' | 'Ninguna' | 'Secundaria' | 'Principal';

export interface DocenteSugerido {
  docenteId: string;
  nombre: string;
  areas: string[];
  coincidencia: CoincidenciaArea;
  expedientesActivos: number;
  sugerido: boolean;
}

export interface SugerenciaDocentes {
  clasificacion: ClasificacionInforme | null;
  docentes: DocenteSugerido[];
}

export interface DocenteComision {
  id: string;
  nombre: string;
  codigo: string | null;
  areas: string[];
}

export interface AsignacionPropuesta {
  esReiterativo: boolean;
  docentePropuestoId: string | null;
}

export interface PuntoGuia {
  id: string;
  codigo: string;
  titulo: string;
  orden: number;
  obligatorio: boolean;
  // Cambio #56: como revisa la IA el punto. 'Caratula' nunca va a la IA (RN-16).
  revisionIA?: 'Seccion' | 'DocumentoCompleto' | 'Caratula';
}

export interface ResultadoPuntoPeticion {
  puntoEstructuraId: string;
  resultado: ResultadoPuntoValor;
  justificacion: string | null;
  asistidoPorIA: boolean;
}

export interface SugerenciaPunto {
  resultado: ResultadoPuntoValor;
  justificacion: string | null;
  seccionEncontrada: boolean;
}

export interface Reporte {
  estado: string;
  cantidad: number;
}

// Panel de monitoreo de la Secretaria de la Escuela (cambio #48): cifras calculadas en el servidor.
export interface PanelMonitoreo {
  generadoEn: string;
  indicadores: {
    total: number;
    enBorrador: number;
    accionSecretaria: number;
    enComision: number;
    enSubsanacion: number;
    concluidos: number;
  };
  porEstado: { estado: EstadoExpediente; cantidad: number }[];
  pendientesSecretaria: { accion: string; cantidad: number }[];
  presentacionesPorMes: { anio: number; mes: number; cantidad: number }[];
  cargaDocentes: { docente: string; enEvaluacion: number; evaluados: number }[];
  tiempos: { aprobados: number; promedioDiasHastaAprobacion: number | null; aprobadosSinObservaciones: number };
}

export interface HistorialItem {
  accion: string;
  estadoAnterior: string | null;
  estadoNuevo: string;
  fechaHora: string;
  detalle: string | null;
}

// Informe de evaluacion del docente con cada punto (cambio #41). Numero: orden de emision en el expediente.
export interface ResultadoPuntoEvaluado {
  puntoEstructuraId: string;
  puntoCodigo: string;
  puntoTitulo: string;
  resultado: ResultadoPuntoValor;
  justificacion: string | null;
  asistidoPorIA: boolean;
}

export interface InformeEvaluacion {
  id: string;
  numero: number;
  docente: string;
  fechaEmision: string;
  resultado: 'Conforme' | 'Observado';
  estadoVerificacion: 'Pendiente' | 'Aceptado' | 'Devuelto';
  motivoDevolucion: string | null;
  fechaVerificacion: string | null;
  puntos: ResultadoPuntoEvaluado[];
  // Informe de aprobacion que adjunto el docente (solo en una evaluacion conforme, cambio #45).
  informeDocenteNombre: string | null;
  informeDocenteTamanoBytes: number | null;
}

// Codigo de firma enviado (cambio #45): correo enmascarado y minutos de vigencia.
export interface CodigoFirmaEnviado {
  correo: string;
  vigenciaMinutos: number;
}

// Progreso guardado de la evaluacion del docente (cambio #42). resultado null = aun sin elegir.
export interface PuntoBorrador {
  puntoEstructuraId: string;
  resultado: ResultadoPuntoValor | null;
  justificacion: string | null;
  asistidoPorIA: boolean;
}

export interface BorradorEvaluacion {
  fechaActualizacion: string;
  puntos: PuntoBorrador[];
}
