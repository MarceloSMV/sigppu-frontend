import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthPuerto } from './auth.puerto';
import { IniciarSesionRespuesta } from './modelos';

@Injectable()
export class AuthHttp extends AuthPuerto {
  constructor(private readonly http: HttpClient) {
    super();
  }

  override iniciarSesion(codigo: string, contrasena: string): Observable<IniciarSesionRespuesta> {
    return this.http.post<IniciarSesionRespuesta>('/api/sesiones', { codigo, contrasena });
  }

  override autorregistrarEstudiante(codigo: string, contrasena: string): Observable<void> {
    return this.http.post<void>('/api/identidad/estudiantes/autorregistro', { codigoEstudiante: codigo, contrasena });
  }

  override solicitarRecuperacion(correo: string): Observable<void> {
    return this.http.post<void>('/api/recuperaciones', { correo });
  }

  override confirmarRecuperacion(token: string, nuevaContrasena: string): Observable<void> {
    return this.http.post<void>(`/api/recuperaciones/${token}/confirmacion`, { nuevaContrasena });
  }
}
