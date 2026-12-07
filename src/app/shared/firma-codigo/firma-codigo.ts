import { Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';

// Dialogo para firmar con el codigo de 6 digitos enviado al correo (cambio #45). Lo usan el docente evaluador, al
// enviar su informe de aprobacion, y el presidente, al aprobarlo en nombre de la comision.
@Component({
  selector: 'app-firma-codigo',
  templateUrl: './firma-codigo.html',
})
export class FirmaCodigo {
  readonly titulo = input.required<string>();
  readonly descripcion = input<string>('');
  // Correo enmascarado al que se envio el codigo; null mientras se envia.
  readonly correo = input<string | null>(null);
  readonly vigenciaMinutos = input(10);
  readonly procesando = input(false);
  readonly error = input<string | null>(null);
  readonly textoFirmar = input('Firmar');

  readonly firmar = output<string>();
  readonly cancelar = output<void>();
  readonly reenviar = output<void>();

  protected readonly codigo = signal('');
  private readonly campo = viewChild<ElementRef<HTMLInputElement>>('campo');

  constructor() {
    // Al llegar el correo (codigo enviado) se enfoca el campo; al reenviar se limpia.
    effect(() => {
      if (this.correo()) {
        this.codigo.set('');
        queueMicrotask(() => this.campo()?.nativeElement.focus());
      }
    });
  }

  protected cambiar(valor: string): void {
    this.codigo.set(valor.replace(/\D/g, '').slice(0, 6));
  }

  protected enviar(): void {
    if (this.codigo().length === 6 && !this.procesando()) {
      this.firmar.emit(this.codigo());
    }
  }
}
