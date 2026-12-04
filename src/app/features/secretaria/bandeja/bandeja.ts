import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { SesionService } from '../../../core/auth/sesion.service';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import { ExpedienteDetalle, ExpedienteResumen, HistorialItem, Reporte } from '../../../core/tramite/modelos';

@Component({
  imports: [CommonModule],
  selector: 'app-bandeja',
  styleUrl: './bandeja.scss',
  templateUrl: './bandeja.html',
})
export class Bandeja {
  protected readonly sesion = inject(SesionService);
  private readonly tramite = inject(TramitePuerto);

  protected readonly expedientes = signal<ExpedienteResumen[]>([]);
  protected readonly reportes = signal<Reporte[]>([]);
  protected readonly seleccionado = signal<ExpedienteDetalle | null>(null);
  protected readonly historial = signal<HistorialItem[]>([]);
  protected readonly motivoDevolucion = signal('');
  protected readonly referenciaDocumental = signal('');
  protected readonly plazoDiasHabiles = signal<number | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly mensaje = signal<string | null>(null);

  constructor() {
    this.cargarLista();
    this.tramite.reportes().subscribe((reportes) => this.reportes.set(reportes));
  }

  private cargarLista(): void {
    this.tramite.listar().subscribe((lista) => this.expedientes.set(lista));
  }

  seleccionar(resumen: ExpedienteResumen): void {
    this.error.set(null);
    this.mensaje.set(null);
    this.tramite.consultarUno(resumen.id).subscribe((detalle) => {
      this.seleccionado.set(detalle);
      this.tramite.historial(detalle.id).subscribe((items) => this.historial.set(items));
    });
  }

  recepcionar(): void {
    this.ejecutar(this.tramite.recepcionar(this.seleccionado()!.id), 'El expediente fue recepcionado.');
  }

  devolverPorIncompleto(): void {
    if (!this.motivoDevolucion().trim()) {
      this.error.set('Debe indicar el motivo de la devolucion.');
      return;
    }

    this.ejecutar(
      this.tramite.devolverPorIncompleto(this.seleccionado()!.id, this.motivoDevolucion()),
      'El expediente fue devuelto al estudiante.',
    );
  }

  derivar(): void {
    this.ejecutar(this.tramite.derivar(this.seleccionado()!.id, this.referenciaDocumental() || null), 'El expediente fue derivado.');
  }

  registrarDevolucion(): void {
    this.ejecutar(
      this.tramite.registrarDevolucion(this.seleccionado()!.id, this.plazoDiasHabiles()),
      'Se registro la devolucion con observaciones al estudiante.',
    );
  }

  emitirConstancia(): void {
    this.ejecutar(this.tramite.emitirConstancia(this.seleccionado()!.id), 'La constancia fue emitida.');
  }

  private ejecutar(operacion: ReturnType<TramitePuerto['recepcionar']>, mensajeExito: string): void {
    this.error.set(null);
    const id = this.seleccionado()!.id;
    operacion.subscribe({
      next: () => {
        this.mensaje.set(mensajeExito);
        this.cargarLista();
        this.tramite.consultarUno(id).subscribe((detalle) => {
          this.seleccionado.set(detalle);
          this.tramite.historial(id).subscribe((items) => this.historial.set(items));
        });
      },
      error: (respuesta) => this.error.set(this.extraerError(respuesta)),
    });
  }

  private extraerError(respuesta: unknown): string {
    const error = respuesta as { error?: { detail?: string; title?: string } };
    return error?.error?.detail ?? error?.error?.title ?? 'Ocurrio un error inesperado.';
  }
}
