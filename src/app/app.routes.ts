import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { rolGuard } from './core/auth/rol.guard';
import { CLAVE_MENU } from './core/layout/menu';
import { MENU_DOCENTE } from './features/docente/docente.menu';
import { MENU_ESTUDIANTE } from './features/estudiante/estudiante.menu';
import { MENU_PRESIDENTE } from './features/presidente/presidente.menu';
import { MENU_SECRETARIA } from './features/secretaria/secretaria.menu';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  // Pantallas publicas: sin menu lateral.
  {
    path: '',
    loadComponent: () => import('./core/layout/publico/publico').then((m) => m.LayoutPublico),
    children: [
      { path: 'login', loadComponent: () => import('./features/login/login').then((m) => m.Login) },
      { path: 'registrarse', loadComponent: () => import('./features/registrarse/registrarse').then((m) => m.Registrarse) },
      { path: 'recuperar', loadComponent: () => import('./features/recuperar/recuperar').then((m) => m.Recuperar) },
    ],
  },

  // Sistema: Shell con el menu que aporta cada rol.
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/layout/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: 'estudiante',
        canActivate: [rolGuard('Estudiante')],
        data: { [CLAVE_MENU]: MENU_ESTUDIANTE },
        loadComponent: () => import('./features/estudiante/bandeja/bandeja').then((m) => m.Bandeja),
      },
      {
        // Habilitacion del tramite por la Secretaria (cambio #46).
        path: 'secretaria/habilitacion',
        canActivate: [rolGuard('Secretaria')],
        data: { [CLAVE_MENU]: MENU_SECRETARIA },
        loadComponent: () => import('./features/secretaria/habilitacion/habilitacion').then((m) => m.Habilitacion),
      },
      {
        path: 'secretaria',
        canActivate: [rolGuard('Secretaria')],
        data: { [CLAVE_MENU]: MENU_SECRETARIA },
        loadComponent: () => import('./features/secretaria/bandeja/bandeja').then((m) => m.Bandeja),
      },
      {
        path: 'presidente',
        canActivate: [rolGuard('Presidente')],
        data: { [CLAVE_MENU]: MENU_PRESIDENTE },
        loadComponent: () => import('./features/presidente/bandeja/bandeja').then((m) => m.Bandeja),
      },
      {
        // Catalogo de areas y areas de cada docente (cambio #38).
        path: 'presidente/docentes-areas',
        canActivate: [rolGuard('Presidente')],
        data: { [CLAVE_MENU]: MENU_PRESIDENTE },
        loadComponent: () => import('./features/presidente/docentes-areas/docentes-areas').then((m) => m.DocentesAreas),
      },
      {
        path: 'docente',
        canActivate: [rolGuard('Docente')],
        data: { [CLAVE_MENU]: MENU_DOCENTE },
        loadComponent: () => import('./features/docente/bandeja/bandeja').then((m) => m.Bandeja),
      },
    ],
  },

  { path: '**', redirectTo: 'login' },
];
