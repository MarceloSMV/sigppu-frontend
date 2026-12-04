import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { SesionService } from '../../../core/auth/sesion.service';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import { CargaDocente, ExpedienteDetalle, ExpedienteResumen, HistorialItem, Reporte } from '../../../core/tramite/modelos';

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
  protected readonly cargaDocentes = signal<CargaDocente[]>([]);
  protected readonly seleccionado = signal<ExpedienteDetalle | null>(null);
  protected readonly historial = signal<HistorialItem[]>([]);
  protected readonly docenteElegido = signal<string>('');
  protected readonly conforme = signal(true);
  protected readonly motivoNoConforme = signal('');
  protected readonly docenteCofirmante = signal<string>('');
  protected readonly error = signal<string | null>(null);
  protected readonly mensaje = signal<string | null>(null);

  constructor() {
    this.cargarLista();
    this.tramite.reportes().subscribe((reportes) => this.reportes.set(reportes));
    this.tramite.cargaDocente().subscribe((carga) => this.cargaDocentes.set(carga));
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

      if (detalle.estado === 'Derivado') {
        this.tramite.asignacionPropuesta(detalle.id).subscribe((propuesta) => {
          if (propuesta.docentePropuestoId) {
            this.docenteElegido.set(propuesta.docentePropuestoId);
          }
        });
      }
    });
  }

  asignar(): void {
    if (!this.docenteElegido()) {
      this.error.set('Debe seleccionar un docente.');
      return;
    }

    this.ejecutarYRecargar(this.tramite.asignar(this.seleccionado()!.id, this.docenteElegido()), 'El expediente fue asignado al docente.');
  }

  verificarEvaluacion(): void {
    if (!this.conforme() && !this.motivoNoConforme().trim()) {
      this.error.set('Debe indicar el motivo de la no conformidad.');
      return;
    }

    this.ejecutarYRecargar(
      this.tramite.verificarEvaluacion(
        this.seleccionado()!.id,
        this.conforme(),
        this.docenteCofirmante() || null,
        this.motivoNoConforme() || null,
      ),
      'La verificacion del informe fue registrada.',
    );
  }

  private ejecutarYRecargar(operacion: ReturnType<TramitePuerto['asignar']>, mensajeExito: string): void {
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
