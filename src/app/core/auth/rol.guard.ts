import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from './modelos';
import { SesionService } from './sesion.service';

export const rolGuard = (...rolesPermitidos: Rol[]): CanActivateFn => {
  return () => {
    const sesion = inject(SesionService);
    const router = inject(Router);

    if (!sesion.estaAutenticado()) {
      return router.createUrlTree(['/login']);
    }

    if (sesion.tieneRol(...rolesPermitidos)) {
      return true;
    }

    return router.createUrlTree(['/login']);
  };
};
