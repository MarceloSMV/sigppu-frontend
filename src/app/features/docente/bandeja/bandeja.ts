import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { SesionService } from '../../../core/auth/sesion.service';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import {
  ExpedienteDetalle,
  ExpedienteResumen,
  HistorialItem,
  ItemBanco,
  PuntoGuia,
  ResultadoPuntoPeticion,
  ResultadoPuntoValor,
} from '../../../core/tramite/modelos';

interface FilaResultado {
  punto: PuntoGuia;
  resultado: ResultadoPuntoValor;
  itemObservacionId: string;
  justificacion: string;
}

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
  protected readonly seleccionado = signal<ExpedienteDetalle | null>(null);
  protected readonly historial = signal<HistorialItem[]>([]);
  protected readonly puntosGuia = signal<PuntoGuia[]>([]);
  protected readonly bancoObservaciones = signal<ItemBanco[]>([]);
  protected readonly filas = signal<FilaResultado[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly mensaje = signal<string | null>(null);

  constructor() {
    this.cargarLista();
    this.tramite.puntosGuia().subscribe((puntos) => this.puntosGuia.set(puntos));
    this.tramite.bancoObservaciones().subscribe((items) => this.bancoObservaciones.set(items));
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
      this.filas.set(this.puntosGuia().map((punto) => ({ punto, resultado: 'Correcto', itemObservacionId: '', justificacion: '' })));
    });
  }

  cambiarResultado(fila: FilaResultado, resultado: ResultadoPuntoValor): void {
    this.filas.update((lista) => lista.map((item) => (item === fila ? { ...item, resultado } : item)));
  }

  cambiarItem(fila: FilaResultado, itemObservacionId: string): void {
    this.filas.update((lista) => lista.map((item) => (item === fila ? { ...item, itemObservacionId } : item)));
  }

  cambiarJustificacion(fila: FilaResultado, justificacion: string): void {
    this.filas.update((lista) => lista.map((item) => (item === fila ? { ...item, justificacion } : item)));
  }

  emitirEvaluacion(): void {
    const resultados: ResultadoPuntoPeticion[] = this.filas().map((fila) => ({
      puntoEstructuraId: fila.punto.id,
      resultado: fila.resultado,
      itemObservacionId: fila.resultado === 'Observado' ? fila.itemObservacionId || null : null,
      justificacion: fila.resultado === 'Observado' ? fila.justificacion || null : null,
    }));

    this.error.set(null);
    this.tramite.emitirEvaluacion(this.seleccionado()!.id, resultados).subscribe({
      next: () => {
        this.mensaje.set('El informe de evaluacion fue emitido al presidente de comision.');
        this.cargarLista();
        this.tramite.consultarUno(this.seleccionado()!.id).subscribe((detalle) => this.seleccionado.set(detalle));
      },
      error: (respuesta) => this.error.set(this.extraerError(respuesta)),
    });
  }

  private extraerError(respuesta: unknown): string {
    const error = respuesta as { error?: { detail?: string; title?: string } };
    return error?.error?.detail ?? error?.error?.title ?? 'Ocurrio un error inesperado.';
  }
}
