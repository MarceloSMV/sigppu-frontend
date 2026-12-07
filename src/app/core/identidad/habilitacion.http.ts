import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, throwError } from 'rxjs';
import { EstudianteHabilitado, EstudianteParaHabilitar, HabilitacionPuerto } from './habilitacion.puerto';

@Injectable()
export class HabilitacionHttp extends HabilitacionPuerto {
  private readonly http = inject(HttpClient);

  override buscar(codigo: string): Observable<EstudianteParaHabilitar | null> {
    return this.http
      .get<EstudianteParaHabilitar>(`/api/identidad/habilitaciones/estudiantes/${encodeURIComponent(codigo)}`)
      .pipe(catchError((e: HttpErrorResponse) => (e.status === 404 ? of(null) : throwError(() => e))));
  }

  override habilitar(codigos: string[]): Observable<EstudianteHabilitado[]> {
    return this.http.post<EstudianteHabilitado[]>('/api/identidad/habilitaciones', { codigos });
  }
}
