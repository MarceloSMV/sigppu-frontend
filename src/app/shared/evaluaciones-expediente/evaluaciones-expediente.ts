import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { ExpedienteDetalle, InformeEvaluacion, nombreExpediente } from '../../core/tramite/modelos';
import { TramitePuerto } from '../../core/tramite/tramite.puerto';
import { VisorArchivos } from '../../core/tramite/visor-archivos';

// Observaciones de la comision (cambio #41): la evaluacion elegida con sus puntos observados (comentario del
// evaluador) y el informe con esas observaciones como comentarios de Word, para verlo o descargarlo. Lo usan el
// presidente, la Secretaria, el estudiante y el docente; el servidor decide que evaluaciones ve cada uno.
@Component({
  imports: [DatePipe],
  selector: 'app-evaluaciones-expediente',
  templateUrl: './evaluaciones-expediente.html',
})
export class EvaluacionesExpediente {
  private readonly tramite = inject(TramitePuerto);
  private readonly visor = inject(VisorArchivos);

  readonly expediente = input.required<ExpedienteDetalle>();
  // Texto cuando no hay evaluaciones visibles; vacio = no mostrar nada.
  readonly sinEvaluaciones = input('');

  protected readonly evaluaciones = signal<InformeEvaluacion[]>([]);
  protected readonly cargado = signal(false);
  protected readonly elegidaId = signal<string | null>(null);
  protected readonly mostrarCorrectos = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly elegida = computed(
    () => this.evaluaciones().find((e) => e.id === this.elegidaId()) ?? this.evaluaciones()[0] ?? null,
  );
  protected readonly puntosVisibles = computed(() => {
    const evaluacion = this.elegida();
    // Sin observados se muestra solo "Todos los puntos están correctos" (la casilla no aparece).
    if (!evaluacion || !evaluacion.puntos.some((p) => p.resultado === 'Observado')) {
      return [];
    }
    return this.mostrarCorrectos() ? evaluacion.puntos : evaluacion.puntos.filter((p) => p.resultado === 'Observado');
  });
  protected readonly cantidadObservados = computed(
    () => this.elegida()?.puntos.filter((p) => p.resultado === 'Observado').length ?? 0,
  );

  constructor() {
    // Se recarga al cambiar de expediente o de estado (p. ej., tras verificar o notificar).
    effect(() => {
      const { id } = this.expediente();
      this.expediente().estado;
      this.cargado.set(false);
      this.error.set(null);
      this.tramite.evaluaciones(id).subscribe({
        next: (lista) => {
          this.evaluaciones.set(lista);
          this.elegidaId.set(lista[0]?.id ?? null);
          this.cargado.set(true);
        },
        error: () => {
          this.evaluaciones.set([]);
          this.cargado.set(true);
        },
      });
    });
  }

  verEnWord(): void {
    const evaluacion = this.elegida();
    if (!evaluacion) {
      return;
    }
    this.error.set(null);
    this.visor.verDocx(
      this.tramite.informeConObservaciones(this.expediente().id, evaluacion.id),
      `Informe con observaciones (evaluación ${evaluacion.numero}) - ${nombreExpediente(this.expediente())}`,
      this.nombreArchivo(evaluacion),
      (m) => this.error.set(m),
    );
  }

  descargar(): void {
    const evaluacion = this.elegida();
    if (!evaluacion) {
      return;
    }
    this.error.set(null);
    this.visor.descargarDe(
      this.tramite.informeConObservaciones(this.expediente().id, evaluacion.id),
      this.nombreArchivo(evaluacion),
      (m) => this.error.set(m),
    );
  }

  // Informe de aprobacion que adjunto el docente en una evaluacion conforme (cambio #45).
  verInformeDocente(evaluacion: InformeEvaluacion): void {
    const nombre = evaluacion.informeDocenteNombre ?? 'informe-aprobacion';
    const archivo$ = this.tramite.informeDocente(this.expediente().id, evaluacion.id);
    this.error.set(null);
    if (nombre.toLowerCase().endsWith('.docx')) {
      this.visor.verDocx(archivo$, `Informe de aprobación de ${evaluacion.docente} - ${nombreExpediente(this.expediente())}`, nombre, (m) =>
        this.error.set(m),
      );
    } else {
      this.visor.abrir(archivo$, nombre, (m) => this.error.set(m));
    }
  }

  descargarInformeDocente(evaluacion: InformeEvaluacion): void {
    this.error.set(null);
    this.visor.descargarDe(
      this.tramite.informeDocente(this.expediente().id, evaluacion.id),
      evaluacion.informeDocenteNombre ?? 'informe-aprobacion',
      (m) => this.error.set(m),
    );
  }

  estadoVerificacion(evaluacion: InformeEvaluacion): string {
    switch (evaluacion.estadoVerificacion) {
      case 'Pendiente':
        return 'Pendiente de verificación del presidente';
      case 'Devuelto':
        return 'Devuelta al docente por el presidente';
      default:
        return 'Verificada por el presidente';
    }
  }

  private nombreArchivo(evaluacion: InformeEvaluacion): string {
    return `informe-entrega-${this.expediente().entregaInforme}-observaciones-evaluacion-${evaluacion.numero}.docx`;
  }
}
