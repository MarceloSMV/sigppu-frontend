import { ArchivosExpediente } from '../../../shared/archivos-expediente/archivos-expediente';
import { CommonModule } from '@angular/common';
import { EvaluacionesExpediente } from '../../../shared/evaluaciones-expediente/evaluaciones-expediente';
import { Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { SesionService } from '../../../core/auth/sesion.service';
import { ContadoresMenu } from '../../../core/layout/contadores-menu';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import { EstadoExpediente, ExpedienteDetalle, ExpedienteResumen, HistorialItem, nombreExpediente } from '../../../core/tramite/modelos';
import { ListaExpedientes, nombreEstadoCorto } from '../../../shared/lista-expedientes/lista-expedientes';
import { LeyendaColor, contarPorVista } from '../../../shared/lista-expedientes/vista-bandeja';
import { PanelMonitoreoComponente } from '../monitoreo/panel-monitoreo';
import { RUTA_SECRETARIA, VISTAS_SECRETARIA, requiereAccionSecretaria } from '../secretaria.vistas';

type Situacion = 'pendiente' | 'enComision' | 'revisado';

// Color de la fila en "Todos": rojo = aun no se envia al presidente o fue devuelto; amarillo = en la comision;
// verde = revision terminada (aprobado o con constancia).
const SITUACION_POR_ESTADO: Record<EstadoExpediente, Situacion> = {
  Borrador: 'pendiente',
  Presentado: 'pendiente',
  Recibido: 'pendiente',
  Derivado: 'enComision',
  Asignado: 'enComision',
  EnVerificacionPresidente: 'enComision',
  Observado: 'enComision',
  Aprobado: 'revisado',
  Concluido: 'revisado',
};

const CLASE_POR_SITUACION: Record<Situacion, string> = {
  pendiente: 'table-danger',
  enComision: 'table-warning',
  revisado: 'table-success',
};

const LEYENDA_TODOS: LeyendaColor[] = [
  { clase: 'table-danger', texto: 'Aún no enviado al presidente o devuelto' },
  { clase: 'table-warning', texto: 'Enviado al presidente (en la comisión)' },
  { clase: 'table-success', texto: 'Revisión terminada' },
];

const VISTA_REPORTES = 'reportes';

// Bandeja de la Secretaria de la Escuela: el menu lateral elige la vista (estados que le tocan, cambio #39).
@Component({
  imports: [CommonModule, ArchivosExpediente, ListaExpedientes, EvaluacionesExpediente, PanelMonitoreoComponente],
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
    this.ruta.queryParamMap.pipe(map((parametros) => this.leerVista(parametros.get('vista')))),
    { initialValue: VISTAS_SECRETARIA[0].clave },
  );
  protected readonly esReportes = computed(() => this.vista() === VISTA_REPORTES);
  protected readonly vistaActual = computed(() => VISTAS_SECRETARIA.find((v) => v.clave === this.vista()) ?? null);
  protected readonly titulo = computed(() => this.vistaActual()?.titulo ?? 'Centro de monitoreo');
  protected readonly descripcion = computed(() => this.vistaActual()?.descripcion ?? 'Situación del trámite en tiempo real.');

  protected readonly expedientes = signal<ExpedienteResumen[]>([]);
  protected readonly enVista = computed(() => {
    const vista = this.vistaActual();
    return vista ? this.expedientes().filter(vista.incluye) : [];
  });
  protected readonly seleccionado = signal<ExpedienteDetalle | null>(null);
  protected readonly historial = signal<HistorialItem[]>([]);
  protected readonly motivoDevolucion = signal('');

  // Recepcion: "Devolver" despliega el campo de observaciones; "Aceptar" abre un dialogo que exige adjuntar el
  // memorandum de derivacion en PDF (cambio #59) y marcar la casilla de confirmacion antes de habilitar el envio al
  // presidente de la comision.
  protected readonly devolviendo = signal(false);
  protected readonly dialogoAceptar = signal(false);
  protected readonly confirmaEnvio = signal(false);
  protected readonly memorandum = signal<File | null>(null);
  protected readonly confirmaRecojo = signal(false);
  protected readonly procesando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly mensaje = signal<string | null>(null);

  // Funciones que usa la lista compartida.
  protected readonly leyenda = computed(() => (this.vistaActual()?.todos ? LEYENDA_TODOS : []));
  protected readonly claseFila = computed(() =>
    this.vistaActual()?.todos ? (e: ExpedienteResumen) => CLASE_POR_SITUACION[SITUACION_POR_ESTADO[e.estado]] : () => '',
  );
  protected readonly requiereAccion = requiereAccionSecretaria;
  protected readonly nombreEstado = (e: ExpedienteResumen) =>
    e.estado === 'Observado' ? (e.devolucionPorNotificar ? 'Observado' : 'En subsanación') : nombreEstadoCorto(e.estado);

  constructor() {
    this.cargarLista();

    // Sin vista en la URL se abre la primera, para que el menu lateral la marque.
    if (!this.ruta.snapshot.queryParamMap.get('vista')) {
      this.router.navigate([], { queryParams: { vista: VISTAS_SECRETARIA[0].clave }, replaceUrl: true });
    }

    // Al cambiar de vista desde el menu se cierra el detalle abierto.
    effect(() => {
      this.vista();
      this.cerrarDetalle();
    });
  }

  private leerVista(valor: string | null): string {
    return valor === VISTA_REPORTES || VISTAS_SECRETARIA.some((v) => v.clave === valor) ? valor! : VISTAS_SECRETARIA[0].clave;
  }

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    if (this.dialogoAceptar()) {
      this.cerrarDialogoAceptar();
      return;
    }
    this.cerrarDetalle();
  }

  private cargarLista(): void {
    this.tramite.listar().subscribe((lista) => {
      this.expedientes.set(lista);
      this.contadores.establecer(contarPorVista(RUTA_SECRETARIA, VISTAS_SECRETARIA, lista));
    });
  }

  seleccionar(resumen: ExpedienteResumen): void {
    this.abrirPorId(resumen.id);
  }

  abrirPorId(id: string): void {
    this.error.set(null);
    this.mensaje.set(null);
    this.reiniciarRecepcion();
    this.tramite.consultarUno(id).subscribe((detalle) => {
      this.seleccionado.set(detalle);
      this.tramite.historial(detalle.id).subscribe((items) => this.historial.set(items));
    });
  }

  cerrarDetalle(): void {
    this.reiniciarRecepcion();
    this.seleccionado.set(null);
    this.historial.set([]);
    this.error.set(null);
  }

  private reiniciarRecepcion(): void {
    this.devolviendo.set(false);
    this.motivoDevolucion.set('');
    this.dialogoAceptar.set(false);
    this.confirmaEnvio.set(false);
    this.memorandum.set(null);
    this.confirmaRecojo.set(false);
  }

  iniciarDevolucion(): void {
    this.error.set(null);
    this.devolviendo.set(true);
  }

  cancelarDevolucion(): void {
    this.devolviendo.set(false);
    this.motivoDevolucion.set('');
  }

  abrirDialogoAceptar(): void {
    this.error.set(null);
    this.devolviendo.set(false);
    this.confirmaEnvio.set(false);
    this.memorandum.set(null);
    this.dialogoAceptar.set(true);
  }

  cerrarDialogoAceptar(): void {
    this.dialogoAceptar.set(false);
    this.confirmaEnvio.set(false);
    this.memorandum.set(null);
  }

  elegirMemorandum(evento: Event): void {
    this.memorandum.set((evento.target as HTMLInputElement).files?.[0] ?? null);
  }

  aceptar(): void {
    const memorandum = this.memorandum();
    if (!this.confirmaEnvio() || !memorandum) {
      return;
    }
    this.dialogoAceptar.set(false);
    this.ejecutar(
      this.tramite.aceptar(this.seleccionado()!.id, memorandum),
      'El expediente fue aceptado y enviado al presidente de la comisión.',
    );
  }

  devolverPorIncompleto(): void {
    if (!this.motivoDevolucion().trim()) {
      this.error.set('Escribe las observaciones de la devolución.');
      return;
    }

    this.ejecutar(
      this.tramite.devolverPorIncompleto(this.seleccionado()!.id, this.motivoDevolucion()),
      'El expediente fue devuelto al estudiante.',
    );
  }

  registrarDevolucion(): void {
    this.ejecutar(
      this.tramite.registrarDevolucion(this.seleccionado()!.id),
      'Se notificó la devolución con observaciones al estudiante.',
    );
  }

  notificarRecojoConstancia(): void {
    if (!this.confirmaRecojo()) {
      return;
    }
    this.confirmaRecojo.set(false);
    this.ejecutar(
      this.tramite.notificarRecojoConstancia(this.seleccionado()!.id),
      'Se avisó al estudiante que recoja su constancia. El expediente quedó concluido.',
    );
  }

  // Tras cada accion se recarga la lista. Si el expediente salio de la vista actual (devuelto, recepcionado,
  // derivado), el detalle se cierra; si sigue en ella, se refresca.
  private ejecutar(operacion: ReturnType<TramitePuerto['recepcionar']>, mensajeExito: string): void {
    this.error.set(null);
    this.procesando.set(true);
    const id = this.seleccionado()!.id;
    operacion.subscribe({
      next: () => {
        this.procesando.set(false);
        this.mensaje.set(mensajeExito);
        this.cargarLista();
        this.tramite.consultarUno(id).subscribe({
          next: (detalle) => {
            const vista = this.vistaActual();
            if (!vista || !vista.incluye(detalle)) {
              this.cerrarDetalle();
              return;
            }
            this.seleccionado.set(detalle);
            this.tramite.historial(id).subscribe((items) => this.historial.set(items));
          },
          error: () => this.cerrarDetalle(),
        });
      },
      error: (respuesta) => {
        this.procesando.set(false);
        this.error.set(this.extraerError(respuesta));
      },
    });
  }

  private extraerError(respuesta: unknown): string {
    const error = respuesta as { error?: { detail?: string; title?: string } };
    return error?.error?.detail ?? error?.error?.title ?? 'Ocurrió un error inesperado.';
  }
}
