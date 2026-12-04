import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { TramitePuerto } from './tramite.puerto';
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

@Injectable()
export class TramiteHttp extends TramitePuerto {
  constructor(private readonly http: HttpClient) {
    super();
  }

  override requisitos(): Observable<TipoDocumento[]> {
    return this.http.get<TipoDocumento[]>('/api/requisitos');
  }

  override registrar(peticion: RegistrarExpedientePeticion): Observable<{ id: string }> {
    return this.http.post<{ id: string }>('/api/expedientes', peticion);
  }

  override listar(): Observable<ExpedienteResumen[]> {
    return this.http.get<ExpedienteResumen[]>('/api/expedientes');
  }

  override consultarUno(id: string): Observable<ExpedienteDetalle> {
    return this.http.get<ExpedienteDetalle>(`/api/expedientes/${id}`);
  }

  override adjuntarDocumento(id: string, tipo: TipoDocumento, archivo: File): Observable<void> {
    const cuerpo = new FormData();
    cuerpo.append('archivo', archivo);
    return this.http.post<void>(`/api/expedientes/${id}/documentos?tipo=${tipo}`, cuerpo);
  }

  override retirarDocumento(id: string, documentoId: string): Observable<void> {
    return this.http.delete<void>(`/api/expedientes/${id}/documentos/${documentoId}`);
  }

  override adjuntarVersion(id: string, archivo: File): Observable<void> {
    const cuerpo = new FormData();
    cuerpo.append('archivo', archivo);
    return this.http.post<void>(`/api/expedientes/${id}/versiones`, cuerpo);
  }

  override enviar(id: string): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/envio`, {});
  }

  override recepcionar(id: string): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/recepcion`, null);
  }

  override devolverPorIncompleto(id: string, motivo: string): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/recepcion`, { motivo });
  }

  override derivar(id: string, referenciaDocumental: string | null): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/derivaciones`, { referenciaDocumental });
  }

  override cargaDocente(): Observable<CargaDocente[]> {
    return this.http.get<CargaDocente[]>('/api/docentes/carga');
  }

  override asignacionPropuesta(id: string): Observable<AsignacionPropuesta> {
    return this.http.get<AsignacionPropuesta>(`/api/expedientes/${id}/asignacion-propuesta`);
  }

  override asignar(id: string, docenteId: string): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/asignaciones`, { docenteId });
  }

  override puntosGuia(): Observable<PuntoGuia[]> {
    return this.http.get<PuntoGuia[]>('/api/guia/puntos');
  }

  override bancoObservaciones(): Observable<ItemBanco[]> {
    return this.http.get<ItemBanco[]>('/api/banco-observaciones');
  }

  override emitirEvaluacion(id: string, resultados: ResultadoPuntoPeticion[]): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/evaluaciones`, { resultados });
  }

  override verificarEvaluacion(
    id: string,
    conforme: boolean,
    docenteCofirmanteId: string | null,
    motivo: string | null,
  ): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/evaluaciones/verificacion`, {
      conforme,
      docenteCofirmanteId,
      motivo,
    });
  }

  override emitirConstancia(id: string): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/constancia`, {});
  }

  override registrarDevolucion(id: string, plazoDiasHabiles: number | null): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/devoluciones`, { plazoDiasHabiles });
  }

  override presentarVersionCorregida(id: string, archivo: File, docenteAlternativoId: string | null): Observable<void> {
    const cuerpo = new FormData();
    cuerpo.append('archivo', archivo);
    const query = docenteAlternativoId ? `?docenteAlternativoId=${docenteAlternativoId}` : '';
    return this.http.post<void>(`/api/expedientes/${id}/versiones-corregidas${query}`, cuerpo);
  }

  override historial(id: string): Observable<HistorialItem[]> {
    return this.http.get<HistorialItem[]>(`/api/expedientes/${id}/historial`);
  }

  override reportes(): Observable<Reporte[]> {
    return this.http.get<Reporte[]>('/api/reportes');
  }
}
