import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { OrientacionPuerto, OrientacionRequisitos, RespuestaOrientacion } from './orientacion.puerto';

@Injectable()
export class OrientacionHttp extends OrientacionPuerto {
  private readonly http = inject(HttpClient);

  override obtener(): Observable<OrientacionRequisitos> {
    return this.http.get<OrientacionRequisitos>('/api/orientacion');
  }

  override preguntar(pregunta: string): Observable<RespuestaOrientacion> {
    return this.http.post<RespuestaOrientacion>('/api/orientacion/preguntas', { pregunta });
  }
}
