import { Observable } from 'rxjs';
import {
  AsignacionPropuesta,
  CargaDocente,
  ExpedienteDetalle,
  ExpedienteResumen,
  HistorialItem,
  ItemBanco,
  PuntoGuia,
  RegistrarExpedientePeticion,
  Reporte,
  ResultadoPuntoPeticion,
  TipoDocumento,
} from './modelos';

export abstract class TramitePuerto {
  abstract requisitos(): Observable<TipoDocumento[]>;
  abstract registrar(peticion: RegistrarExpedientePeticion): Observable<{ id: string }>;
  abstract listar(): Observable<ExpedienteResumen[]>;
  abstract consultarUno(id: string): Observable<ExpedienteDetalle>;
  abstract adjuntarDocumento(id: string, tipo: TipoDocumento, archivo: File): Observable<void>;
  abstract retirarDocumento(id: string, documentoId: string): Observable<void>;
  abstract adjuntarVersion(id: string, archivo: File): Observable<void>;
  abstract enviar(id: string): Observable<void>;

  abstract recepcionar(id: string): Observable<void>;
  abstract devolverPorIncompleto(id: string, motivo: string): Observable<void>;
  abstract derivar(id: string, referenciaDocumental: string | null): Observable<void>;

  abstract cargaDocente(): Observable<CargaDocente[]>;
  abstract asignacionPropuesta(id: string): Observable<AsignacionPropuesta>;
  abstract asignar(id: string, docenteId: string): Observable<void>;

  abstract puntosGuia(): Observable<PuntoGuia[]>;
  abstract bancoObservaciones(): Observable<ItemBanco[]>;
  abstract emitirEvaluacion(id: string, resultados: ResultadoPuntoPeticion[]): Observable<void>;
  abstract verificarEvaluacion(
    id: string,
    conforme: boolean,
    docenteCofirmanteId: string | null,
    motivo: string | null,
  ): Observable<void>;

  abstract emitirConstancia(id: string): Observable<void>;
  abstract registrarDevolucion(id: string, plazoDiasHabiles: number | null): Observable<void>;
  abstract presentarVersionCorregida(id: string, archivo: File, docenteAlternativoId: string | null): Observable<void>;

  abstract historial(id: string): Observable<HistorialItem[]>;
  abstract reportes(): Observable<Reporte[]>;
}
