import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AuthPuerto,
  IniciarAutorregistroRespuesta,
  VerificarCodigoRegistroRespuesta,
  CompletarAutorregistroRespuesta,
} from './auth.puerto';
import { IniciarSesionRespuesta } from './modelos';

@Injectable()
export class AuthHttp extends AuthPuerto {
  constructor(private readonly http: HttpClient) {
    super();
  }

  override iniciarSesion(codigo: string, contrasena: string): Observable<IniciarSesionRespuesta> {
    return this.http.post<IniciarSesionRespuesta>('/api/sesiones', { codigo, contrasena });
  }

  override iniciarAutorregistro(codigo: string): Observable<IniciarAutorregistroRespuesta> {
    return this.http.post<IniciarAutorregistroRespuesta>('/api/identidad/estudiantes/autorregistro/iniciar', { codigoEstudiante: codigo });
  }

  override verificarCodigoRegistro(codigo: string, codigoVerificacion: string): Observable<VerificarCodigoRegistroRespuesta> {
    return this.http.post<VerificarCodigoRegistroRespuesta>('/api/identidad/estudiantes/autorregistro/verificar', {
      codigoEstudiante: codigo,
      codigo: codigoVerificacion,
    });
  }

  override completarAutorregistro(codigo: string, contrasena: string): Observable<CompletarAutorregistroRespuesta> {
    return this.http.post<CompletarAutorregistroRespuesta>('/api/identidad/estudiantes/autorregistro/completar', {
      codigoEstudiante: codigo,
      contrasena,
    });
  }

  override solicitarRecuperacion(codigo: string): Observable<void> {
    return this.http.post<void>('/api/recuperaciones', { codigo });
  }

  override confirmarRecuperacion(token: string, nuevaContrasena: string): Observable<void> {
    return this.http.post<void>(`/api/recuperaciones/${token}/confirmacion`, { nuevaContrasena });
  }
}
