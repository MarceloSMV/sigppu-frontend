import { DecimalPipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { DocumentoExpediente, ExpedienteDetalle, nombreDocumento, nombreExpediente } from '../../core/tramite/modelos';
import { TramitePuerto } from '../../core/tramite/tramite.puerto';
import { VisorArchivos } from '../../core/tramite/visor-archivos';

@Component({
  imports: [DecimalPipe],
  selector: 'app-archivos-expediente',
  templateUrl: './archivos-expediente.html',
})
export class ArchivosExpediente {
  private readonly tramite = inject(TramitePuerto);
  protected readonly visor = inject(VisorArchivos);

  readonly expediente = input.required<ExpedienteDetalle>();
  readonly permitirDescarga = input(false);
  protected readonly error = signal<string | null>(null);
  protected readonly nombreDocumento = nombreDocumento;

  verDocumento(documento: DocumentoExpediente): void {
    this.error.set(null);
    this.visor.abrir(this.tramite.verDocumento(this.expediente().id, documento.id), documento.nombreOriginal, (m) => this.error.set(m));
  }

  descargarDocumento(documento: DocumentoExpediente): void {
    this.error.set(null);
    this.visor.descargarDe(this.tramite.verDocumento(this.expediente().id, documento.id), documento.nombreOriginal, (m) =>
      this.error.set(m),
    );
  }

  verMemorandum(): void {
    this.error.set(null);
    const expediente = this.expediente();
    this.visor.abrir(this.tramite.verMemorandum(expediente.id), expediente.memorandumNombre ?? 'memorandum.pdf', (m) => this.error.set(m));
  }

  descargarMemorandum(): void {
    this.error.set(null);
    const expediente = this.expediente();
    this.visor.descargarDe(this.tramite.verMemorandum(expediente.id), expediente.memorandumNombre ?? 'memorandum.pdf', (m) =>
      this.error.set(m),
    );
  }

  descargarInforme(): void {
    this.error.set(null);
    const expediente = this.expediente();
    this.visor.descargarDe(this.tramite.verInforme(expediente.id), `informe-entrega-${expediente.entregaInforme}.docx`, (m) =>
      this.error.set(m),
    );
  }

  verInforme(): void {
    this.error.set(null);
    const expediente = this.expediente();
    this.visor.verDocx(
      this.tramite.verInforme(expediente.id),
      `Informe de prácticas - ${nombreExpediente(expediente)} (entrega ${expediente.entregaInforme})`,
      `informe-entrega-${expediente.entregaInforme}.docx`,
      (m) => this.error.set(m),
    );
  }
}
