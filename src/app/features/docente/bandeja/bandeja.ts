import { ArchivosExpediente } from '../../../shared/archivos-expediente/archivos-expediente';
import { CommonModule } from '@angular/common';
import { Component, HostListener, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, concatMap, EMPTY, from, map, tap } from 'rxjs';
import { SesionService } from '../../../core/auth/sesion.service';
import { ContadoresMenu } from '../../../core/layout/contadores-menu';
import { contarPorVista } from '../../../shared/lista-expedientes/vista-bandeja';
import { RUTA_DOCENTE, VISTAS_DOCENTE } from '../docente.vistas';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import {
  ExpedienteDetalle,
  ExpedienteResumen,
  HistorialItem,
  InformeEvaluacion,
  BorradorEvaluacion,
  PuntoBorrador,
  ResultadoPuntoEvaluado,
  PuntoGuia,
  ResultadoPuntoPeticion,
  ResultadoPuntoValor,
  SugerenciaPunto,
  nombreExpediente,
} from '../../../core/tramite/modelos';
import { VisorArchivos } from '../../../core/tramite/visor-archivos';
import { ListaExpedientes, nombreEstadoCorto } from '../../../shared/lista-expedientes/lista-expedientes';
import { DocumentoDocx } from '../../../shared/visor-docx/documento-docx';
import { EvaluacionesExpediente } from '../../../shared/evaluaciones-expediente/evaluaciones-expediente';
import { FirmaCodigo } from '../../../shared/firma-codigo/firma-codigo';

interface FilaResultado {
  punto: PuntoGuia;
  // null = el docente aun no eligio Correcto ni Observado (cuadrado gris con guion).
  resultado: ResultadoPuntoValor | null;
  justificacion: string;
  asistidoPorIA: boolean;
  sugiriendo: boolean;
  avisoIA: string | null;
}

type Panel = 'informe' | 'evaluacion';

// Bandeja del docente evaluador. Al abrir un expediente, la pagina se vuelve un espacio de trabajo con dos paneles
// plegables lado a lado: el informe del estudiante y la evaluacion por puntos, para leer y evaluar a la vez.
@Component({
  imports: [CommonModule, ArchivosExpediente, ListaExpedientes, DocumentoDocx, EvaluacionesExpediente, FirmaCodigo],
  selector: 'app-bandeja',
  templateUrl: './bandeja.html',
  styleUrl: './bandeja.scss',
})
export class Bandeja {
  protected readonly nombreExpediente = nombreExpediente;
  protected readonly sesion = inject(SesionService);
  private readonly tramite = inject(TramitePuerto);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly contadores = inject(ContadoresMenu);

  // Vista elegida en el menu lateral (cambio #44).
  protected readonly vista = toSignal(
    this.ruta.queryParamMap.pipe(map((p) => this.leerVista(p.get('vista')))),
    { initialValue: VISTAS_DOCENTE[0].clave },
  );
  protected readonly vistaActual = computed(() => VISTAS_DOCENTE.find((v) => v.clave === this.vista())!);

  protected readonly expedientes = signal<ExpedienteResumen[]>([]);
  protected readonly enVista = computed(() => this.expedientes().filter(this.vistaActual().incluye));
  protected readonly seleccionado = signal<ExpedienteDetalle | null>(null);
  protected readonly historial = signal<HistorialItem[]>([]);
  protected readonly puntosGuia = signal<PuntoGuia[]>([]);
  protected readonly filas = signal<FilaResultado[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly mensaje = signal<string | null>(null);
  protected readonly sugiriendoTodos = signal(false);
  protected readonly algunaSugiriendo = computed(() => this.filas().some((fila) => fila.sugiriendo));

  private readonly visor = inject(VisorArchivos);
  private readonly documento = viewChild(DocumentoDocx);
  protected readonly informe = signal<Blob | null>(null);
  protected readonly cargandoInforme = signal(false);
  protected readonly errorInforme = signal<string | null>(null);
  // Paneles plegados; se conservan al pasar de un expediente a otro. Nunca quedan los dos plegados.
  protected readonly plegados = signal<Record<Panel, boolean>>({ informe: false, evaluacion: false });
  protected readonly avisoSeccion = signal<string | null>(null);

  // Emision: todos los puntos deben tener resultado, y cada observado el comentario del evaluador (RN-09, cambio #43).
  protected readonly cantidadElegidos = computed(() => this.filas().filter((f) => f.resultado !== null).length);
  protected readonly todosElegidos = computed(() => this.filas().length > 0 && this.cantidadElegidos() === this.filas().length);
  protected readonly faltantes = signal<ReadonlySet<string>>(new Set());

  // Con todos los puntos correctos el docente adjunta su informe de aprobacion (PDF o Word) y lo firma con el codigo
  // que le llega al correo (cambio #45). Con algun observado, la evaluacion se emite como antes, sin archivo.
  protected readonly todosCorrectos = computed(() => this.todosElegidos() && this.filas().every((f) => f.resultado === 'Correcto'));
  protected readonly informeAprobacion = signal<File | null>(null);
  protected readonly errorInformeAprobacion = signal<string | null>(null);
  protected readonly firma = signal<{ correo: string | null; vigenciaMinutos: number } | null>(null);
  protected readonly errorFirma = signal<string | null>(null);
  protected readonly firmando = signal(false);
  protected readonly alertaEmision = signal<string[]>([]);

  // Progreso guardado en el servidor (cambio #42): se recupera al abrir el expediente y se guarda con el boton, al
  // volver a la lista o al cerrar la pestana si hay cambios.
  protected readonly cambiosSinGuardar = signal(false);
  protected readonly guardando = signal(false);
  protected readonly ultimoGuardado = signal<string | null>(null);
  protected readonly progresoRecuperado = signal<string | null>(null);

  // Evaluacion anterior del expediente (cambio #41): la que el presidente devolvio o la que observo la entrega
  // anterior. Se muestra en cada punto y sus observaciones pueden verse sobre el informe actual.
  protected readonly evaluaciones = signal<InformeEvaluacion[]>([]);
  protected readonly anterior = computed(() => this.evaluaciones()[0] ?? null);
  protected readonly anteriorPorPunto = computed(
    () => new Map<string, ResultadoPuntoEvaluado>((this.anterior()?.puntos ?? []).map((p) => [p.puntoEstructuraId, p])),
  );
  protected readonly anteriorConObservaciones = computed(
    () => this.anterior()?.puntos.some((p) => p.resultado === 'Observado') ?? false,
  );
  protected readonly verObservacionesEnInforme = signal(false);

  protected readonly requiereAccion = (e: ExpedienteResumen) => e.estado === 'Asignado';
  protected readonly nombreEstado = (e: ExpedienteResumen) =>
    e.estado === 'Asignado' ? 'Por evaluar' : nombreEstadoCorto(e.estado);

  constructor() {
    this.cargarLista();
    this.tramite.puntosGuia().subscribe((puntos) => this.puntosGuia.set(puntos));

    if (!this.ruta.snapshot.queryParamMap.get('vista')) {
      this.router.navigate([], { queryParams: { vista: VISTAS_DOCENTE[0].clave }, replaceUrl: true });
    }

    // Al cambiar de vista desde el menu se cierra el expediente abierto (guardando el progreso si hay cambios).
    effect(() => {
      this.vista();
      untracked(() => this.cerrar());
    });
  }

  private leerVista(valor: string | null): string {
    return VISTAS_DOCENTE.some((v) => v.clave === valor) ? valor! : VISTAS_DOCENTE[0].clave;
  }

  private cargarLista(): void {
    this.tramite.listar().subscribe((lista) => {
      this.expedientes.set(lista);
      this.contadores.establecer(contarPorVista(RUTA_DOCENTE, VISTAS_DOCENTE, lista));
    });
  }

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    if (this.firma()) {
      if (!this.firmando()) {
        this.cancelarFirma();
      }
      return;
    }
    this.cerrar();
  }

  @HostListener('window:beforeunload', ['$event'])
  alSalirDeLaPagina(evento: BeforeUnloadEvent): void {
    if (this.cambiosSinGuardar()) {
      evento.preventDefault();
    }
  }

  cerrar(): void {
    if (this.cambiosSinGuardar() && this.seleccionado()?.estado === 'Asignado') {
      this.guardarProgreso(true);
    }
    this.cambiosSinGuardar.set(false);
    this.ultimoGuardado.set(null);
    this.progresoRecuperado.set(null);
    this.informeAprobacion.set(null);
    this.errorInformeAprobacion.set(null);
    this.firma.set(null);
    this.seleccionado.set(null);
    this.informe.set(null);
    this.historial.set([]);
    this.error.set(null);
    this.avisoSeccion.set(null);
  }

  alternar(panel: Panel): void {
    this.plegados.update((p) => {
      const otro: Panel = panel === 'informe' ? 'evaluacion' : 'informe';
      const plegar = !p[panel];
      return { [panel]: plegar, [otro]: plegar ? false : p[otro] } as Record<Panel, boolean>;
    });
  }

  descargarInforme(): void {
    const expediente = this.seleccionado();
    const informe = this.informe();
    if (expediente && informe) {
      this.visor.descargar(informe, `informe-entrega-${expediente.entregaInforme}.docx`);
    }
  }

  // Lleva el panel del informe a la seccion del punto ("Capitulo I", "2.1 Descripcion...", "Conclusiones").
  verSeccion(punto: PuntoGuia): void {
    this.plegados.update((p) => ({ ...p, informe: false }));
    const titulo = punto.titulo.split(/[:,]/)[0];
    const textos = [titulo, `${punto.codigo} ${punto.titulo}`, punto.codigo.includes('.') ? punto.codigo : ''];
    setTimeout(() => {
      const encontrada = this.documento()?.irA(textos) ?? false;
      this.avisoSeccion.set(encontrada ? null : `No se encontró la sección "${titulo}" en el informe.`);
    });
  }

  // Muestra el informe tal cual o con las observaciones de la evaluacion anterior como comentarios de Word.
  alternarObservacionesEnInforme(): void {
    this.verObservacionesEnInforme.update((v) => !v);
    const expediente = this.seleccionado();
    if (expediente) {
      this.cargarInforme(expediente.id);
    }
  }

  // Copia en el formulario lo que el docente respondio en la evaluacion anterior, para corregir solo lo necesario.
  partirDeAnterior(): void {
    const anteriores = this.anteriorPorPunto();
    this.filas.update((lista) =>
      lista.map((fila) => {
        const previo = anteriores.get(fila.punto.id);
        return previo
          ? {
              ...fila,
              resultado: previo.resultado,
              justificacion: previo.justificacion ?? '',
              asistidoPorIA: previo.asistidoPorIA,
            }
          : fila;
      }),
    );
    this.cambiosSinGuardar.set(true);
  }

  // Cada carga invalida las anteriores: si llegan tarde, no reemplazan al informe pedido despues.
  private solicitudInforme = 0;

  private cargarInforme(id: string): void {
    const solicitud = ++this.solicitudInforme;
    const anterior = this.anterior();
    const conObservaciones = this.verObservacionesEnInforme() && anterior !== null && this.anteriorConObservaciones();
    this.informe.set(null);
    this.errorInforme.set(null);
    this.cargandoInforme.set(true);
    const archivo$ = conObservaciones ? this.tramite.informeConObservaciones(id, anterior.id) : this.tramite.verInforme(id);
    archivo$.subscribe({
      next: (blob) => {
        if (solicitud !== this.solicitudInforme) {
          return;
        }
        this.cargandoInforme.set(false);
        this.informe.set(blob);
      },
      error: () => {
        if (solicitud !== this.solicitudInforme) {
          return;
        }
        this.cargandoInforme.set(false);
        this.errorInforme.set('No se pudo cargar el informe.');
      },
    });
  }

  seleccionar(resumen: ExpedienteResumen): void {
    this.error.set(null);
    this.mensaje.set(null);
    this.avisoSeccion.set(null);
    this.evaluaciones.set([]);
    this.verObservacionesEnInforme.set(false);
    this.faltantes.set(new Set());
    this.alertaEmision.set([]);
    this.cambiosSinGuardar.set(false);
    this.ultimoGuardado.set(null);
    this.progresoRecuperado.set(null);
    this.cargarInforme(resumen.id);
    this.tramite.evaluaciones(resumen.id).subscribe({
      next: (lista) => {
        this.evaluaciones.set(lista);
        // Si vuelve con una evaluacion observada, el informe se abre con esas observaciones encima.
        if (this.anteriorConObservaciones() && resumen.estado === 'Asignado') {
          this.verObservacionesEnInforme.set(true);
          this.cargarInforme(resumen.id);
        }
      },
      error: () => this.evaluaciones.set([]),
    });
    this.tramite.consultarUno(resumen.id).subscribe((detalle) => {
      this.seleccionado.set(detalle);
      this.tramite.historial(detalle.id).subscribe((items) => this.historial.set(items));
      this.filas.set(
        this.puntosGuia().map((punto) => ({
          punto,
          resultado: null,
          justificacion: '',
          asistidoPorIA: false,
          sugiriendo: false,
          avisoIA: null,
        })),
      );
      if (detalle.estado === 'Asignado') {
        this.tramite.borradorEvaluacion(detalle.id).subscribe((borrador) => this.recuperarProgreso(borrador));
      }
    });
  }

  private recuperarProgreso(borrador: BorradorEvaluacion | null): void {
    if (!borrador) {
      return;
    }
    const guardados = new Map(borrador.puntos.map((p) => [p.puntoEstructuraId, p]));
    this.filas.update((lista) =>
      lista.map((fila) => {
        const guardado = guardados.get(fila.punto.id);
        return guardado
          ? {
              ...fila,
              resultado: guardado.resultado,
              justificacion: guardado.justificacion ?? '',
              asistidoPorIA: guardado.asistidoPorIA,
            }
          : fila;
      }),
    );
    this.ultimoGuardado.set(borrador.fechaActualizacion);
    this.progresoRecuperado.set(borrador.fechaActualizacion);
  }

  // silencioso: al volver a la lista se guarda sin mostrar mensajes (la vista ya no esta).
  guardarProgreso(silencioso = false): void {
    const expediente = this.seleccionado();
    if (!expediente) {
      return;
    }
    const puntos: PuntoBorrador[] = this.filas().map((fila) => ({
      puntoEstructuraId: fila.punto.id,
      resultado: fila.resultado,
      justificacion: fila.justificacion.trim() || null,
      asistidoPorIA: fila.asistidoPorIA,
    }));
    this.guardando.set(true);
    this.tramite.guardarBorradorEvaluacion(expediente.id, puntos).subscribe({
      next: (borrador) => {
        this.guardando.set(false);
        if (!silencioso) {
          this.cambiosSinGuardar.set(false);
          this.ultimoGuardado.set(borrador.fechaActualizacion);
        }
      },
      error: (respuesta) => {
        this.guardando.set(false);
        if (!silencioso) {
          this.error.set(this.extraerError(respuesta));
        }
      },
    });
  }

  cambiarResultado(fila: FilaResultado, resultado: ResultadoPuntoValor | null): void {
    this.actualizarFila(fila.punto.id, { resultado });
    this.cambiosSinGuardar.set(true);
  }

  cambiarJustificacion(fila: FilaResultado, justificacion: string): void {
    this.actualizarFila(fila.punto.id, { justificacion });
    this.cambiosSinGuardar.set(true);
  }

  // La sugerencia solo rellena la fila; el docente puede cambiarla antes de emitir (regla de oro 7).
  sugerir(fila: FilaResultado): void {
    const expediente = this.seleccionado();
    if (!expediente) {
      return;
    }

    this.actualizarFila(fila.punto.id, { sugiriendo: true, avisoIA: null });
    this.tramite.sugerirEvaluacionPunto(expediente.id, fila.punto.id).subscribe({
      next: (sugerencia) => this.aplicarSugerencia(fila.punto.id, sugerencia),
      error: (respuesta) =>
        this.actualizarFila(fila.punto.id, { sugiriendo: false, avisoIA: this.extraerError(respuesta) }),
    });
  }

  sugerirTodos(): void {
    const expediente = this.seleccionado();
    if (!expediente) {
      return;
    }

    this.sugiriendoTodos.set(true);
    from(this.filas().map((fila) => fila.punto.id))
      .pipe(
        concatMap((puntoId) => {
          this.actualizarFila(puntoId, { sugiriendo: true, avisoIA: null });
          return this.tramite.sugerirEvaluacionPunto(expediente.id, puntoId).pipe(
            tap((sugerencia) => this.aplicarSugerencia(puntoId, sugerencia)),
            catchError((respuesta) => {
              this.actualizarFila(puntoId, { sugiriendo: false, avisoIA: this.extraerError(respuesta) });
              return EMPTY;
            }),
          );
        }),
      )
      .subscribe({ complete: () => this.sugiriendoTodos.set(false) });
  }

  private aplicarSugerencia(puntoId: string, sugerencia: SugerenciaPunto): void {
    this.actualizarFila(puntoId, {
      resultado: sugerencia.resultado,
      justificacion: sugerencia.justificacion ?? '',
      asistidoPorIA: true,
      sugiriendo: false,
      avisoIA: sugerencia.seccionEncontrada ? null : 'No se encontró esta sección en el informe.',
    });
    this.cambiosSinGuardar.set(true);
  }

  private actualizarFila(puntoId: string, cambios: Partial<FilaResultado>): void {
    this.filas.update((lista) => lista.map((item) => (item.punto.id === puntoId ? { ...item, ...cambios } : item)));

    // Al completar un punto marcado como incompleto, deja de marcarse; sin pendientes, la alerta se cierra.
    if (this.faltantes().has(puntoId)) {
      const fila = this.filas().find((f) => f.punto.id === puntoId);
      if (fila && !this.observacionIncompleta(fila)) {
        const restantes = new Set(this.faltantes());
        restantes.delete(puntoId);
        this.faltantes.set(restantes);
        this.alertaEmision.set(this.filas().filter((f) => restantes.has(f.punto.id)).map((f) => this.describirFaltante(f)));
      }
    }
  }

  protected observacionIncompleta(fila: FilaResultado): boolean {
    return fila.resultado === 'Observado' && !fila.justificacion.trim();
  }

  private describirFaltante(fila: FilaResultado): string {
    return `${fila.punto.codigo} - ${fila.punto.titulo}: falta el comentario de la observación.`;
  }

  elegirInformeAprobacion(archivo: File | null): void {
    this.errorInformeAprobacion.set(null);
    if (archivo && !/\.(pdf|docx)$/i.test(archivo.name)) {
      this.informeAprobacion.set(null);
      this.errorInformeAprobacion.set('El informe de aprobación debe estar en PDF o en Word .docx.');
      return;
    }
    this.informeAprobacion.set(archivo);
  }

  emitirEvaluacion(): void {
    if (!this.todosElegidos()) {
      return;
    }

    const incompletas = this.filas().filter((fila) => this.observacionIncompleta(fila));
    this.faltantes.set(new Set(incompletas.map((f) => f.punto.id)));
    this.alertaEmision.set(incompletas.map((f) => this.describirFaltante(f)));
    if (incompletas.length > 0) {
      return;
    }

    if (!this.todosCorrectos()) {
      this.error.set(null);
      this.tramite.emitirEvaluacion(this.seleccionado()!.id, this.resultadosPeticion()).subscribe({
        next: () => this.alEmitir('El informe de evaluación con observaciones fue emitido al presidente de la comisión.'),
        error: (respuesta) => this.error.set(this.extraerError(respuesta)),
      });
      return;
    }

    if (!this.informeAprobacion()) {
      this.errorInformeAprobacion.set('Adjunta tu informe de aprobación (PDF o Word) para firmarlo y enviarlo.');
      return;
    }

    this.firma.set({ correo: null, vigenciaMinutos: 10 });
    this.solicitarCodigo();
  }

  solicitarCodigo(): void {
    this.errorFirma.set(null);
    this.firma.update((f) => (f ? { ...f, correo: null } : f));
    this.tramite.solicitarCodigoFirma(this.seleccionado()!.id).subscribe({
      next: (enviado) => this.firma.set({ correo: enviado.correo, vigenciaMinutos: enviado.vigenciaMinutos }),
      error: (respuesta) => this.errorFirma.set(this.extraerError(respuesta)),
    });
  }

  firmarYEnviar(codigo: string): void {
    this.firmando.set(true);
    this.errorFirma.set(null);
    this.tramite.emitirEvaluacion(this.seleccionado()!.id, this.resultadosPeticion(), this.informeAprobacion(), codigo).subscribe({
      next: () => {
        this.firmando.set(false);
        this.firma.set(null);
        this.alEmitir('Firmaste tu informe de aprobación y se envió al presidente de la comisión.');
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

  private resultadosPeticion(): ResultadoPuntoPeticion[] {
    return this.filas().map((fila) => ({
      puntoEstructuraId: fila.punto.id,
      resultado: fila.resultado!,
      justificacion: fila.resultado === 'Observado' ? fila.justificacion.trim() || null : null,
      asistidoPorIA: fila.asistidoPorIA,
    }));
  }

  private alEmitir(mensaje: string): void {
    // El servidor borra el progreso guardado al emitir.
    this.cambiosSinGuardar.set(false);
    this.ultimoGuardado.set(null);
    this.progresoRecuperado.set(null);
    this.informeAprobacion.set(null);
    this.mensaje.set(mensaje);
    this.cargarLista();
    this.tramite.consultarUno(this.seleccionado()!.id).subscribe((detalle) => this.seleccionado.set(detalle));
    this.tramite.evaluaciones(this.seleccionado()!.id).subscribe((lista) => this.evaluaciones.set(lista));
  }

  private extraerError(respuesta: unknown): string {
    const error = respuesta as { error?: { detail?: string; title?: string } };
    return error?.error?.detail ?? error?.error?.title ?? 'Ocurrió un error inesperado.';
  }
}
