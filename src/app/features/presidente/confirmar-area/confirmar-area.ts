import { Component, effect, input, output, signal } from '@angular/core';

export interface AreaConfirmada {
  nombre: string;
  descripcion: string;
}

// Confirmacion antes de agregar una especializacion al catalogo (cambio #38). El presidente puede ajustar el nombre y
// la descripcion propuestos; "Aceptar" solo se habilita al marcar la casilla con el nombre definitivo.
@Component({
  selector: 'app-confirmar-area',
  templateUrl: './confirmar-area.html',
})
export class ConfirmarArea {
  readonly nombreInicial = input('');
  readonly descripcionInicial = input('');
  readonly procesando = input(false);
  readonly aceptar = output<AreaConfirmada>();
  readonly cancelar = output<void>();

  protected readonly nombre = signal('');
  protected readonly descripcion = signal('');
  protected readonly acepto = signal(false);

  constructor() {
    effect(() => {
      this.nombre.set(this.nombreInicial());
      this.descripcion.set(this.descripcionInicial());
      this.acepto.set(false);
    });
  }

  cambiarNombre(valor: string): void {
    this.nombre.set(valor);
    // Si cambia el nombre, la aceptacion anterior ya no corresponde.
    this.acepto.set(false);
  }

  confirmar(): void {
    if (!this.acepto() || !this.nombre().trim()) {
      return;
    }
    this.aceptar.emit({ nombre: this.nombre().trim(), descripcion: this.descripcion().trim() });
  }
}
