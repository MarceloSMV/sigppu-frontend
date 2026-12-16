import { Observable } from 'rxjs';
import {
  BorradorEvaluacion,
  PuntoBorrador,
  InformeEvaluacion,
  AsignacionPropuesta,
  CargaDocente,
  ExpedienteDetalle,
  ExpedienteResumen,
  HistorialItem,
  Prerrevision,
  PuntoGuia,
  RequisitosTramite,
  PanelMonitoreo,
  Reporte,
  ResultadoPuntoPeticion,
  SugerenciaPunto,
  TipoDocumento,
  AreaCatalogo,
  AreaEspecializacion,
  ClasificacionInforme,
  CodigoFirmaEnviado,
  DocenteComision,
  SugerenciaDocentes,
} from './modelos';

export abstract class TramitePuerto {
  abstract requisitos(): Observable<RequisitosTramite>;
  abstract registrar(): Observable<{ id: string }>;
  abstract listar(): Observable<ExpedienteResumen[]>;
  abstract consultarUno(id: string): Observable<ExpedienteDetalle>;
  abstract adjuntarDocumento(id: string, tipo: TipoDocumento, archivo: File): Observable<void>;
  abstract retirarDocumento(id: string, documentoId: string): Observable<void>;
  abstract adjuntarVersion(id: string, archivo: File): Observable<void>;
  abstract enviar(id: string, confirmaFormato: boolean): Observable<void>;
  abstract verDocumento(id: string, documentoId: string): Observable<Blob>;
  abstract verInforme(id: string): Observable<Blob>;
  abstract evaluaciones(id: string): Observable<InformeEvaluacion[]>;
  abstract borradorEvaluacion(id: string): Observable<BorradorEvaluacion | null>;
  abstract guardarBorradorEvaluacion(id: string, puntos: PuntoBorrador[]): Observable<BorradorEvaluacion>;
  abstract informeConObservaciones(id: string, evaluacionId?: string): Observable<Blob>;
  abstract prerrevisar(id: string): Observable<Prerrevision>;
  abstract consultarPrerrevision(id: string): Observable<Prerrevision>;
  abstract descargarInformeAnotado(id: string): Observable<Blob>;

  abstract recepcionar(id: string): Observable<void>;
  abstract aceptar(id: string, memorandum: File): Observable<void>;
  abstract devolverPorIncompleto(id: string, motivo: string): Observable<void>;
  abstract verMemorandum(id: string): Observable<Blob>;

  abstract cargaDocente(): Observable<CargaDocente[]>;
  abstract asignacionPropuesta(id: string): Observable<AsignacionPropuesta>;
  abstract areasEspecializacion(): Observable<AreaEspecializacion[]>;
  abstract docentesSugeridos(id: string): Observable<SugerenciaDocentes>;
  abstract clasificarInforme(id: string): Observable<ClasificacionInforme>;
  abstract corregirClasificacion(id: string, areaPrincipal: string, areaSecundaria: string | null): Observable<ClasificacionInforme>;
  abstract docentesComision(): Observable<DocenteComision[]>;
  abstract definirAreasDocente(docenteId: string, areas: string[]): Observable<void>;
  abstract catalogoAreas(): Observable<AreaCatalogo[]>;
  abstract crearArea(nombre: string, descripcion: string): Observable<AreaCatalogo>;
  abstract editarArea(codigo: string, nombre: string, descripcion: string): Observable<AreaCatalogo>;
  abstract cambiarEstadoArea(codigo: string, activa: boolean): Observable<AreaCatalogo>;
  abstract crearAreaYClasificar(id: string, nombre: string, descripcion: string): Observable<ClasificacionInforme>;
  abstract asignar(id: string, docenteId: string): Observable<void>;
  abstract reasignar(id: string, docenteId: string, motivo: string): Observable<void>;

  abstract puntosGuia(): Observable<PuntoGuia[]>;
  abstract sugerirEvaluacionPunto(id: string, puntoEstructuraId: string): Observable<SugerenciaPunto>;
  // Con todos los puntos correctos, el docente adjunta su informe de aprobacion y lo firma con su codigo (cambio #45).
  abstract emitirEvaluacion(
    id: string,
    resultados: ResultadoPuntoPeticion[],
    informeDocente: File,
    codigoFirma: string,
  ): Observable<void>;
  // Al aceptar una evaluacion, el presidente firma con su codigo el informe del docente (cambios #45 y #55).
  abstract verificarEvaluacion(id: string, conforme: boolean, motivo: string | null, codigoFirma?: string | null): Observable<void>;
  abstract solicitarCodigoFirma(id: string): Observable<CodigoFirmaEnviado>;
  abstract informeDocente(id: string, evaluacionId: string): Observable<Blob>;

  abstract notificarRecojoConstancia(id: string): Observable<void>;
  abstract registrarDevolucion(id: string): Observable<void>;
  abstract presentarVersionCorregida(id: string, archivo: File, docenteAlternativoId: string | null): Observable<void>;

  abstract historial(id: string): Observable<HistorialItem[]>;
  abstract reportes(): Observable<Reporte[]>;
  abstract panelMonitoreo(): Observable<PanelMonitoreo>;
}
