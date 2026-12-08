import { ArchivosExpediente } from '../../../shared/archivos-expediente/archivos-expediente';
import { CommonModule } from '@angular/common';
import { AsignacionDocente } from '../asignacion/asignacion-docente';
import { EvaluacionesExpediente } from '../../../shared/evaluaciones-expediente/evaluaciones-expediente';
import { FirmaCodigo } from '../../../shared/firma-codigo/firma-codigo';
import { Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, map, of } from 'rxjs';
import { SesionService } from '../../../core/auth/sesion.service';
import { ContadoresMenu } from '../../../core/layout/contadores-menu';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import {
  CargaDocente,
  EstadoExpediente,
  ExpedienteDetalle,
  ExpedienteResumen,
  HistorialItem,
  InformeEvaluacion,
  nombreExpediente,
} from '../../../core/tramite/modelos';
import { ListaExpedientes, nombreEstadoCorto } from '../../../shared/lista-expedientes/lista-expedientes';
import { LeyendaColor, contarPorVista } from '../../../shared/lista-expedientes/vista-bandeja';
import { RUTA_PRESIDENTE, VISTAS_PRESIDENTE, requiereAccionPresidente } from '../presidente.vistas';

// Color de la fila en "Todos": rojo = espera una accion del presidente; amarillo = el docente evalua;
// verde = ya entregado a la Secretaria.
const CLASE_POR_ESTADO: Partial<Record<EstadoExpediente, string>> = {
  Derivado: 'table-danger',
  EnVerificacionPresidente: 'table-danger',
  Asignado: 'table-warning',
  Observado: 'table-success',
  Aprobado: 'table-success',
  Concluido: 'table-success',
};

const LEYENDA_TODOS: LeyendaColor[] = [
  { clase: 'table-danger', texto: 'Requiere tu acción (asignar o verificar)' },
  { clase: 'table-warning', texto: 'En evaluación del docente' },
  { clase: 'table-success', texto: 'Entregado a la Secretaría' },
];

// Bandeja del presidente de la comision: el menu lateral elige la vista (cambio #39).
@Component({
  imports: [CommonModule, FirmaCodigo, ArchivosExpediente, AsignacionDocente, ListaExpedientes, EvaluacionesExpediente],
  selector: 'app-bandeja',
  templateUrl: './bandeja.html',
})
export class Bandeja {
  protected readonly nombreExpediente = nombreExpediente;
  protected readonly sesion = inject(SesionService);
  private readonly tramite = inject(TramitePuerto);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly contadores = inject(ContadoresMenu);

  protected readonly vista = toSignal(
    this.ruta.queryParamMap.pipe(map((p) => this.leerVista(p.get('vista')))),
    { initialValue: VISTAS_PRESIDENTE[0].clave },
  );
  protected readonly vistaActual = computed(() => VISTAS_PRESIDENTE.find((v) => v.clave === this.vista())!);

  protected readonly expedientes = signal<ExpedienteResumen[]>([]);
  protected readonly enVista = computed(() => this.expedientes().filter(this.vistaActual().incluye));
  protected readonly seleccionado = signal<ExpedienteDetalle | null>(null);
  protected readonly historial = signal<HistorialItem[]>([]);
  protected readonly conforme = signal(true);
  protected readonly motivoNoConforme = signal('');
  // Evaluacion que el presidente verifica. Aceptarla es firmar, en nombre de la comision y con el codigo que le llega
  // al correo, el informe del docente: de aprobacion (cambio #45) o de observaciones (cambio #55).
  protected readonly evaluacionVigente = signal<InformeEvaluacion | null>(null);
  protected readonly nombreInforme = computed(() =>
    this.evaluacionVigente()?.resultado === 'Conforme' ? 'informe de aprobación' : 'informe de observaciones',
  );
  protected readonly firma = signal<{ correo: string | null; vigenciaMinutos: number } | null>(null);
  protected readonly errorFirma = signal<string | null>(null);
  protected readonly firmando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly mensaje = signal<string | null>(null);

  protected readonly leyenda = computed(() => (this.vistaActual().todos ? LEYENDA_TODOS : []));
  protected readonly claseFila = computed(() =>
    this.vistaActual().todos ? (e: ExpedienteResumen) => CLASE_POR_ESTADO[e.estado] ?? '' : () => '',
  );
  protected readonly requiereAccion = requiereAccionPresidente;
  protected readonly nombreEstado = (e: ExpedienteResumen) => nombreEstadoCorto(e.estado);

  constructor() {
    this.cargarLista();
    if (!this.ruta.snapshot.queryParamMap.get('vista')) {
      this.router.navigate([], { queryParams: { vista: VISTAS_PRESIDENTE[0].clave }, replaceUrl: true });
    }

    effect(() => {
      this.vista();
      this.cerrarDetalle();
    });
  }

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    if (this.dialogoReasignar()) {
      this.cerrarReasignar();
      return;
    }
    if (this.firma()) {
      if (!this.firmando()) {
        this.cancelarFirma();
      }
      return;
    }
    this.cerrarDetalle();
  }

  private leerVista(valor: string | null): string {
    return VISTAS_PRESIDENTE.some((v) => v.clave === valor) ? valor! : VISTAS_PRESIDENTE[0].clave;
  }

  private cargarLista(): void {
    this.tramite.listar().subscribe((lista) => {
      this.expedientes.set(lista);
      this.contadores.establecer(contarPorVista(RUTA_PRESIDENTE, VISTAS_PRESIDENTE, lista));
    });
  }

  seleccionar(resumen: ExpedienteResumen): void {
    this.error.set(null);
    this.mensaje.set(null);
    this.conforme.set(true);
    this.motivoNoConforme.set('');
    this.evaluacionVigente.set(null);
    this.firma.set(null);
    this.tramite.consultarUno(resumen.id).subscribe((detalle) => {
      this.seleccionado.set(detalle);
      if (detalle.estado === 'EnVerificacionPresidente') {
        this.tramite.evaluaciones(detalle.id).subscribe((lista) => this.evaluacionVigente.set(lista[0] ?? null));
      }
      this.tramite.historial(detalle.id).subscribe((items) => this.historial.set(items));
    });
  }

  cerrarDetalle(): void {
    this.seleccionado.set(null);
    this.historial.set([]);
    this.error.set(null);
  }

  // Cambio #49: reasignar el docente evaluador (solo en Asignado). Docentes de la comision sin el actual, de menor a
  // mayor carga.
  protected readonly dialogoReasignar = signal(false);
  protected readonly docentesReasignar = signal<CargaDocente[]>([]);
  protected readonly docenteReasignar = signal('');
  protected readonly motivoReasignar = signal('');
  protected readonly confirmaReasignar = signal(false);
  protected readonly reasignando = signal(false);
  protected readonly errorReasignar = signal<string | null>(null);

  abrirReasignar(): void {
    const actual = this.seleccionado()?.docenteEvaluadorId;
    this.docenteReasignar.set('');
    this.motivoReasignar.set('');
    this.confirmaReasignar.set(false);
    this.errorReasignar.set(null);
    this.docentesReasignar.set([]);
    this.dialogoReasignar.set(true);
    this.tramite.cargaDocente().subscribe((carga) =>
      this.docentesReasignar.set(
        carga.filter((d) => d.docenteId !== actual).sort((a, b) => a.expedientesActivos - b.expedientesActivos),
      ),
    );
  }

  cerrarReasignar(): void {
    if (!this.reasignando()) {
      this.dialogoReasignar.set(false);
    }
  }

  reasignar(): void {
    const docente = this.docentesReasignar().find((d) => d.docenteId === this.docenteReasignar());
    if (!docente || !this.motivoReasignar().trim() || !this.confirmaReasignar()) {
      return;
    }
    this.reasignando.set(true);
    this.errorReasignar.set(null);
    this.tramite.reasignar(this.seleccionado()!.id, docente.docenteId, this.motivoReasignar().trim()).subscribe({
      next: () => {
        this.reasignando.set(false);
        this.dialogoReasignar.set(false);
        this.ejecutarYRecargar(of(undefined), `El expediente fue reasignado a ${docente.nombre ?? 'otro docente'}.`);
      },
      error: (respuesta) => {
        this.reasignando.set(false);
        this.errorReasignar.set(this.extraerError(respuesta));
      },
    });
  }

  alAsignar(nombreDocente: string): void {
    this.ejecutarYRecargar(of(undefined), `El expediente fue asignado a ${nombreDocente}.`);
  }

  verificarEvaluacion(): void {
    if (!this.conforme() && !this.motivoNoConforme().trim()) {
      this.error.set('Indica el motivo de la no conformidad.');
      return;
    }

    if (this.conforme()) {
      this.firma.set({ correo: null, vigenciaMinutos: 10 });
      this.solicitarCodigo();
      return;
    }

    this.ejecutarYRecargar(
      this.tramite.verificarEvaluacion(this.seleccionado()!.id, false, this.motivoNoConforme()),
      'La evaluación fue devuelta al docente.',
    );
  }

  solicitarCodigo(): void {
    this.errorFirma.set(null);
    this.firma.update((f) => (f ? { ...f, correo: null } : f));
    this.tramite.solicitarCodigoFirma(this.seleccionado()!.id).subscribe({
      next: (enviado) => this.firma.set({ correo: enviado.correo, vigenciaMinutos: enviado.vigenciaMinutos }),
      error: (respuesta) => this.errorFirma.set(this.extraerError(respuesta)),
    });
  }

  firmarAprobacion(codigo: string): void {
    this.firmando.set(true);
    this.errorFirma.set(null);
    const aprobacion = this.evaluacionVigente()?.resultado === 'Conforme';
    this.tramite.verificarEvaluacion(this.seleccionado()!.id, true, null, codigo).subscribe({
      next: () => {
        this.firmando.set(false);
        this.firma.set(null);
        this.ejecutarYRecargar(
          of(undefined),
          aprobacion
            ? 'Firmaste el informe de aprobación en nombre de la comisión. Pasó a la Secretaría de la Escuela.'
            : 'Firmaste el informe de observaciones en nombre de la comisión. La Secretaría de la Escuela notificará al estudiante.',
        );
      },
      error: (respuesta) => {
        this.firmando.set(false);
        this.errorFirma.set(this.extraerError(respuesta));
      },
    });
  }

  cancelarFirma(): void {
    this.firma.set(null);
    this.errorFirma.set(null);
  }

  // Tras cada accion se recarga la lista; si el expediente salio de la vista actual, el detalle se cierra.
  private ejecutarYRecargar(operacion: Observable<void>, mensajeExito: string): void {
    this.error.set(null);
    const id = this.seleccionado()!.id;
    operacion.subscribe({
      next: () => {
        this.mensaje.set(mensajeExito);
        this.cargarLista();
        this.tramite.consultarUno(id).subscribe({
          next: (detalle) => {
            if (!this.vistaActual().incluye(detalle)) {
              this.cerrarDetalle();
              return;
            }
            this.seleccionado.set(detalle);
            this.tramite.historial(id).subscribe((items) => this.historial.set(items));
          },
          error: () => this.cerrarDetalle(),
        });
      },
      error: (respuesta) => this.error.set(this.extraerError(respuesta)),
    });
  }

  private extraerError(respuesta: unknown): string {
    const error = respuesta as { error?: { detail?: string; title?: string } };
    return error?.error?.detail ?? error?.error?.title ?? 'Ocurrió un error inesperado.';
  }
}
