import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// Pantallas de acceso (login, registro, recuperacion): solo la cabecera, sin menu lateral ni datos de sesion.
@Component({
  imports: [RouterOutlet],
  selector: 'app-layout-publico',
  styleUrl: '../shell/shell.scss',
  template: `
    <header class="navbar navbar-dark cabecera px-3 py-2">
      <span class="navbar-brand fs-6 fw-semibold mb-0">SIGPPU</span>
    </header>
    <main class="flex-grow-1 p-4 bg-white">
      <router-outlet />
    </main>
  `,
})
export class LayoutPublico {}
