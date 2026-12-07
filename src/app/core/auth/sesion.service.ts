import { Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { AuthPuerto } from './auth.puerto';
import { Rol, UsuarioSesion } from './modelos';

const CLAVE_ALMACENAMIENTO = 'sigppu.sesion';

@Injectable({ providedIn: 'root' })
export class SesionService {
  readonly usuario = signal<UsuarioSesion | null>(this.leerDeAlmacenamiento());

  constructor(private readonly auth: AuthPuerto) {}

  iniciarSesion(codigo: string, contrasena: string): Observable<UsuarioSesion> {
    return this.auth.iniciarSesion(codigo, contrasena).pipe(
      tap((respuesta) => {
        this.usuario.set(respuesta);
        localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(respuesta));
      }),
    );
  }

  cerrarSesion(): void {
    this.usuario.set(null);
    localStorage.removeItem(CLAVE_ALMACENAMIENTO);
  }

  // El token dura lo que fija Jwt:MinutosExpiracion; una sesion guardada con el token vencido ya no sirve.
  estaAutenticado(): boolean {
    const actual = this.usuario();
    if (actual && this.vencida(actual)) {
      this.cerrarSesion();
      return false;
    }
    return actual !== null;
  }

  tieneRol(...roles: Rol[]): boolean {
    const actual = this.usuario();
    return actual !== null && roles.includes(actual.rol);
  }

  rutaDeInicioPorRol(rol: Rol): string {
    switch (rol) {
      case 'Estudiante':
        return '/estudiante';
      case 'Secretaria':
        return '/secretaria';
      case 'Presidente':
        return '/presidente';
      case 'Docente':
        return '/docente';
    }
  }

  private vencida(usuario: UsuarioSesion): boolean {
    const expira = Date.parse(usuario.expiraUtc);
    return Number.isNaN(expira) || expira <= Date.now();
  }

  private leerDeAlmacenamiento(): UsuarioSesion | null {
    const guardado = localStorage.getItem(CLAVE_ALMACENAMIENTO);
    if (!guardado) {
      return null;
    }

    const usuario = JSON.parse(guardado) as UsuarioSesion;
    if (this.vencida(usuario)) {
      localStorage.removeItem(CLAVE_ALMACENAMIENTO);
      return null;
    }
    return usuario;
  }
}
