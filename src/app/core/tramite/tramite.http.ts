import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { TramitePuerto } from './tramite.puerto';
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

@Injectable()
export class TramiteHttp extends TramitePuerto {
  constructor(private readonly http: HttpClient) {
    super();
  }

  override requisitos(): Observable<RequisitosTramite> {
    return this.http.get<RequisitosTramite>('/api/requisitos');
  }

  override registrar(): Observable<{ id: string }> {
    return this.http.post<{ id: string }>('/api/expedientes', null);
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

  override enviar(id: string, confirmaFormato: boolean): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/envio`, { confirmaFormato });
  }

  override verDocumento(id: string, documentoId: string): Observable<Blob> {
    return this.http.get(`/api/expedientes/${id}/documentos/${documentoId}/archivo`, { responseType: 'blob' });
  }

  override verInforme(id: string): Observable<Blob> {
    return this.http.get(`/api/expedientes/${id}/informe/archivo`, { responseType: 'blob' });
  }

  override evaluaciones(id: string): Observable<InformeEvaluacion[]> {
    return this.http.get<InformeEvaluacion[]>(`/api/expedientes/${id}/evaluaciones`);
  }

  override borradorEvaluacion(id: string): Observable<BorradorEvaluacion | null> {
    return this.http.get<BorradorEvaluacion | null>(`/api/expedientes/${id}/evaluaciones/borrador`);
  }

  override guardarBorradorEvaluacion(id: string, puntos: PuntoBorrador[]): Observable<BorradorEvaluacion> {
    return this.http.put<BorradorEvaluacion>(`/api/expedientes/${id}/evaluaciones/borrador`, { puntos });
  }

  override informeConObservaciones(id: string, evaluacionId?: string): Observable<Blob> {
    const parametros = evaluacionId ? { evaluacionId } : undefined;
    return this.http.get(`/api/expedientes/${id}/evaluaciones/informe-con-observaciones`, { params: parametros, responseType: 'blob' });
  }

  override prerrevisar(id: string): Observable<Prerrevision> {
    return this.http.post<Prerrevision>(`/api/expedientes/${id}/prerrevision`, {});
  }

  override consultarPrerrevision(id: string): Observable<Prerrevision> {
    return this.http.get<Prerrevision>(`/api/expedientes/${id}/prerrevision`);
  }

  override descargarInformeAnotado(id: string): Observable<Blob> {
    return this.http.get(`/api/expedientes/${id}/prerrevision/informe-anotado`, { responseType: 'blob' });
  }

  override recepcionar(id: string): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/recepcion`, null);
  }

  // Cambio #59: la aceptacion lleva el memorandum de derivacion en PDF.
  override aceptar(id: string, memorandum: File): Observable<void> {
    const datos = new FormData();
    datos.append('memorandum', memorandum, memorandum.name);
    return this.http.post<void>(`/api/expedientes/${id}/aceptacion`, datos);
  }

  override devolverPorIncompleto(id: string, motivo: string): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/recepcion`, { motivo });
  }

  override verMemorandum(id: string): Observable<Blob> {
    return this.http.get(`/api/expedientes/${id}/memorandum/archivo`, { responseType: 'blob' });
  }

  override cargaDocente(): Observable<CargaDocente[]> {
    return this.http.get<CargaDocente[]>('/api/docentes/carga');
  }

  override areasEspecializacion(): Observable<AreaEspecializacion[]> {
    return this.http.get<AreaEspecializacion[]>('/api/areas-especializacion');
  }

  override docentesSugeridos(id: string): Observable<SugerenciaDocentes> {
    return this.http.get<SugerenciaDocentes>(`/api/expedientes/${id}/docentes-sugeridos`);
  }

  override clasificarInforme(id: string): Observable<ClasificacionInforme> {
    return this.http.post<ClasificacionInforme>(`/api/expedientes/${id}/clasificacion`, null);
  }

  override corregirClasificacion(id: string, areaPrincipal: string, areaSecundaria: string | null): Observable<ClasificacionInforme> {
    return this.http.put<ClasificacionInforme>(`/api/expedientes/${id}/clasificacion`, { areaPrincipal, areaSecundaria });
  }

  override docentesComision(): Observable<DocenteComision[]> {
    return this.http.get<DocenteComision[]>('/api/comision/docentes');
  }

  override definirAreasDocente(docenteId: string, areas: string[]): Observable<void> {
    return this.http.put<void>(`/api/comision/docentes/${docenteId}/areas`, { areas });
  }

  override catalogoAreas(): Observable<AreaCatalogo[]> {
    return this.http.get<AreaCatalogo[]>('/api/areas-especializacion/catalogo');
  }

  override crearArea(nombre: string, descripcion: string): Observable<AreaCatalogo> {
    return this.http.post<AreaCatalogo>('/api/areas-especializacion', { nombre, descripcion });
  }

  override editarArea(codigo: string, nombre: string, descripcion: string): Observable<AreaCatalogo> {
    return this.http.put<AreaCatalogo>(`/api/areas-especializacion/${encodeURIComponent(codigo)}`, { nombre, descripcion });
  }

  override cambiarEstadoArea(codigo: string, activa: boolean): Observable<AreaCatalogo> {
    return this.http.put<AreaCatalogo>(`/api/areas-especializacion/${encodeURIComponent(codigo)}/estado`, { activa });
  }

  override crearAreaYClasificar(id: string, nombre: string, descripcion: string): Observable<ClasificacionInforme> {
    return this.http.post<ClasificacionInforme>(`/api/expedientes/${id}/clasificacion/area-nueva`, { nombre, descripcion });
  }

  override asignacionPropuesta(id: string): Observable<AsignacionPropuesta> {
    return this.http.get<AsignacionPropuesta>(`/api/expedientes/${id}/asignacion-propuesta`);
  }

  override asignar(id: string, docenteId: string): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/asignaciones`, { docenteId });
  }

  override reasignar(id: string, docenteId: string, motivo: string): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/reasignacion`, { docenteId, motivo });
  }

  override puntosGuia(): Observable<PuntoGuia[]> {
    return this.http.get<PuntoGuia[]>('/api/guia/puntos');
  }

  override sugerirEvaluacionPunto(id: string, puntoEstructuraId: string): Observable<SugerenciaPunto> {
    return this.http.post<SugerenciaPunto>(`/api/expedientes/${id}/evaluaciones/sugerencias/${puntoEstructuraId}`, {});
  }

  override emitirEvaluacion(
    id: string,
    resultados: ResultadoPuntoPeticion[],
    informeDocente: File,
    codigoFirma: string,
  ): Observable<void> {
    const formulario = new FormData();
    formulario.append('resultados', JSON.stringify({ resultados }));
    formulario.append('archivo', informeDocente);
    formulario.append('codigoFirma', codigoFirma);
    return this.http.post<void>(`/api/expedientes/${id}/evaluaciones`, formulario);
  }

  override verificarEvaluacion(id: string, conforme: boolean, motivo: string | null, codigoFirma?: string | null): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/evaluaciones/verificacion`, {
      conforme,
      motivo,
      codigoFirma: codigoFirma ?? null,
    });
  }

  override solicitarCodigoFirma(id: string): Observable<CodigoFirmaEnviado> {
    return this.http.post<CodigoFirmaEnviado>(`/api/expedientes/${id}/evaluaciones/firma/codigo`, {});
  }

  override informeDocente(id: string, evaluacionId: string): Observable<Blob> {
    return this.http.get(`/api/expedientes/${id}/evaluaciones/${evaluacionId}/informe-docente`, { responseType: 'blob' });
  }

  override notificarRecojoConstancia(id: string): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/constancia/aviso-recojo`, {});
  }

  override registrarDevolucion(id: string): Observable<void> {
    return this.http.post<void>(`/api/expedientes/${id}/devoluciones`, {});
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

  override panelMonitoreo(): Observable<PanelMonitoreo> {
    return this.http.get<PanelMonitoreo>('/api/reportes/panel');
  }
}
