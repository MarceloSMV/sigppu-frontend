import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { SesionService } from './sesion.service';

export const jwtInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const sesion = inject(SesionService);
  const router = inject(Router);
  const usuario = sesion.usuario();

  if (!usuario) {
    return siguiente(peticion);
  }

  return siguiente(
    peticion.clone({
      setHeaders: { Authorization: `Bearer ${usuario.token}` },
    }),
  ).pipe(
    catchError((error: unknown) => {
      // 401 con token: la sesion vencio o el servidor ya no la reconoce. Se cierra y se vuelve al inicio de sesion.
      if (error instanceof HttpErrorResponse && error.status === 401) {
        sesion.cerrarSesion();
        router.navigate(['/login'], { queryParams: { sesion: 'expirada' } });
      }
      return throwError(() => error);
    }),
  );
};
