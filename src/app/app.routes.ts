import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { rolGuard } from './core/auth/rol.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: 'registrarse',
    loadComponent: () => import('./features/registrarse/registrarse').then((m) => m.Registrarse),
  },
  {
    path: 'recuperar',
    loadComponent: () => import('./features/recuperar/recuperar').then((m) => m.Recuperar),
  },
  {
    path: 'estudiante',
    canActivate: [authGuard, rolGuard('Estudiante')],
    loadComponent: () => import('./features/estudiante/bandeja/bandeja').then((m) => m.Bandeja),
  },
  {
    path: 'secretaria',
    canActivate: [authGuard, rolGuard('Secretaria')],
    loadComponent: () => import('./features/secretaria/bandeja/bandeja').then((m) => m.Bandeja),
  },
  {
    path: 'presidente',
    canActivate: [authGuard, rolGuard('Presidente')],
    loadComponent: () => import('./features/presidente/bandeja/bandeja').then((m) => m.Bandeja),
  },
  {
    path: 'docente',
    canActivate: [authGuard, rolGuard('Docente')],
    loadComponent: () => import('./features/docente/bandeja/bandeja').then((m) => m.Bandeja),
  },
  { path: '**', redirectTo: 'login' },
];
