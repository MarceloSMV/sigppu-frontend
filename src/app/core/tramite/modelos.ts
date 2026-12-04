export type TipoDocumento = 'CartaPresentacion' | 'ConstanciaTrabajo' | 'ComprobantePago';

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
  empresaNombre: string;
  estado: EstadoExpediente;
  esReiterativo: boolean;
  fechaRegistro: string;
  fechaPresentacion: string | null;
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
  empresaNombre: string;
  empresaRuc: string | null;
  estado: EstadoExpediente;
  esReiterativo: boolean;
  fechaRegistro: string;
  fechaPresentacion: string | null;
  documentos: DocumentoExpediente[];
  versionesInforme: number;
}

export interface RegistrarExpedientePeticion {
  empresaNombre: string;
  empresaRuc: string | null;
  practicaInicio: string;
  practicaFin: string | null;
}

export interface CargaDocente {
  docenteId: string;
  expedientesActivos: number;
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
}

export interface ItemBanco {
  id: string;
  descripcion: string;
}

export interface ResultadoPuntoPeticion {
  puntoEstructuraId: string;
  resultado: ResultadoPuntoValor;
  itemObservacionId: string | null;
  justificacion: string | null;
}

export interface Reporte {
  estado: string;
  cantidad: number;
}

export interface HistorialItem {
  accion: string;
  estadoAnterior: string | null;
  estadoNuevo: string;
  fechaHora: string;
  detalle: string | null;
}
