import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SesionService } from '../../../core/auth/sesion.service';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import { DocumentoExpediente, ExpedienteDetalle, HistorialItem, TipoDocumento } from '../../../core/tramite/modelos';

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-bandeja',
  styleUrl: './bandeja.scss',
  templateUrl: './bandeja.html',
})
export class Bandeja {
  protected readonly sesion = inject(SesionService);
  private readonly tramite = inject(TramitePuerto);
  private readonly constructorFormulario = inject(FormBuilder);

  protected readonly cargando = signal(true);
  protected readonly expediente = signal<ExpedienteDetalle | null>(null);
  protected readonly requisitos = signal<TipoDocumento[]>([]);
  protected readonly historial = signal<HistorialItem[]>([]);
  protected readonly mensaje = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly tipoDocumentoSeleccionado = signal<TipoDocumento | ''>('');

  protected readonly formularioRegistro = this.constructorFormulario.group({
    empresaNombre: ['', Validators.required],
    empresaRuc: [''],
    practicaInicio: ['', Validators.required],
    practicaFin: [''],
  });

  constructor() {
    this.tramite.requisitos().subscribe((requisitos) => this.requisitos.set(requisitos));
    this.cargar();
  }

  private cargar(): void {
    this.cargando.set(true);
    this.tramite.listar().subscribe({
      next: (lista) => {
        const activo = lista.find((e) => e.estado !== 'Concluido');
        if (!activo) {
          this.cargando.set(false);
          return;
        }

        this.tramite.consultarUno(activo.id).subscribe({
          next: (detalle) => {
            this.expediente.set(detalle);
            this.cargando.set(false);
            this.cargarHistorial(detalle.id);
          },
          error: () => this.cargando.set(false),
        });
      },
      error: () => this.cargando.set(false),
    });
  }

  private cargarHistorial(id: string): void {
    this.tramite.historial(id).subscribe((items) => this.historial.set(items));
  }

  registrar(): void {
    if (this.formularioRegistro.invalid) {
      return;
    }

    const valores = this.formularioRegistro.getRawValue();
    this.error.set(null);
    this.tramite
      .registrar({
        empresaNombre: valores.empresaNombre!,
        empresaRuc: valores.empresaRuc || null,
        practicaInicio: valores.practicaInicio!,
        practicaFin: valores.practicaFin || null,
      })
      .subscribe({
        next: () => this.cargar(),
        error: (respuesta) => this.error.set(this.extraerError(respuesta)),
      });
  }

  seleccionarTipoDocumento(tipo: TipoDocumento | ''): void {
    this.tipoDocumentoSeleccionado.set(tipo);
  }

  adjuntarDocumento(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    const tipo = this.tipoDocumentoSeleccionado();
    if (!archivo || !tipo || !this.expediente()) {
      return;
    }

    this.error.set(null);
    this.tramite.adjuntarDocumento(this.expediente()!.id, tipo, archivo).subscribe({
      next: () => {
        entrada.value = '';
        this.cargar();
      },
      error: (respuesta) => this.error.set(this.extraerError(respuesta)),
    });
  }

  retirarDocumento(documento: DocumentoExpediente): void {
    if (!this.expediente()) {
      return;
    }

    this.tramite.retirarDocumento(this.expediente()!.id, documento.id).subscribe({
      next: () => this.cargar(),
      error: (respuesta) => this.error.set(this.extraerError(respuesta)),
    });
  }

  adjuntarVersion(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    if (!archivo || !this.expediente()) {
      return;
    }

    this.error.set(null);
    this.tramite.adjuntarVersion(this.expediente()!.id, archivo).subscribe({
      next: () => {
        entrada.value = '';
        this.cargar();
      },
      error: (respuesta) => this.error.set(this.extraerError(respuesta)),
    });
  }

  presentarVersionCorregida(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    if (!archivo || !this.expediente()) {
      return;
    }

    this.error.set(null);
    this.tramite.presentarVersionCorregida(this.expediente()!.id, archivo, null).subscribe({
      next: () => {
        entrada.value = '';
        this.cargar();
      },
      error: (respuesta) => this.error.set(this.extraerError(respuesta)),
    });
  }

  enviar(): void {
    if (!this.expediente()) {
      return;
    }

    this.error.set(null);
    this.tramite.enviar(this.expediente()!.id).subscribe({
      next: () => {
        this.mensaje.set('El expediente fue enviado a Secretaria.');
        this.cargar();
      },
      error: (respuesta) => this.error.set(this.extraerError(respuesta)),
    });
  }

  private extraerError(respuesta: unknown): string {
    const error = respuesta as { error?: { detail?: string; title?: string } };
    return error?.error?.detail ?? error?.error?.title ?? 'Ocurrio un error inesperado.';
  }
}
