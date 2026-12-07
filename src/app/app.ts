import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// La raiz solo enruta: las pantallas publicas usan LayoutPublico y las del sistema, Shell (con menu por rol).
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
