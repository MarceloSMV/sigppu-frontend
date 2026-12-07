import { Injectable, signal } from '@angular/core';

export interface ContadorMenu {
  cantidad: number;
  // La opcion agrupa expedientes que esperan una accion del usuario: el numero se resalta.
  accion: boolean;
}

// Cantidad de expedientes de cada opcion del menu lateral. La bandeja de cada rol la calcula al cargar su lista y el
// Shell solo la muestra; la clave es "ruta|vista", asi el layout sigue sin conocer a los roles.
@Injectable({ providedIn: 'root' })
export class ContadoresMenu {
  private readonly valores = signal<Record<string, ContadorMenu>>({});
  readonly todos = this.valores.asReadonly();

  establecer(valores: Record<string, ContadorMenu>): void {
    this.valores.set(valores);
  }

  static clave(ruta: string, vista: string): string {
    return `${ruta}|${vista}`;
  }
}
