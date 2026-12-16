import { CommonModule } from '@angular/common';
import { EvaluacionesExpediente } from '../../../shared/evaluaciones-expediente/evaluaciones-expediente';
import { Component, computed, inject, signal } from '@angular/core';
import { SesionService } from '../../../core/auth/sesion.service';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import { VisorArchivos } from '../../../core/tramite/visor-archivos';
import {
  DocumentoExpediente,
  ExpedienteDetalle,
  HistorialItem,
  Prerrevision,
  RequisitosTramite,
  TipoDocumento,
  nombreDocumento,
  nombreExpediente,
} from '../../../core/tramite/modelos';

@Component({
  imports: [CommonModule, EvaluacionesExpediente],
  selector: 'app-bandeja',
  templateUrl: './bandeja.html',
})
export class Bandeja {
  protected readonly sesion = inject(SesionService);
  private readonly tramite = inject(TramitePuerto);
  protected readonly visor = inject(VisorArchivos);

  protected readonly cargando = signal(true);
  protected readonly expediente = signal<ExpedienteDetalle | null>(null);
  protected readonly requisitos = signal<RequisitosTramite | null>(null);
  protected readonly historial = signal<HistorialItem[]>([]);

  // Ultima devolucion por incompleto (Presentado -> Borrador) mientras el expediente siga en Borrador.
  protected readonly devolucion = computed(() => {
    if (this.expediente()?.estado !== 'Borrador') {
      return null;
    }
    const ultimo = [...this.historial()].sort((a, b) => b.fechaHora.localeCompare(a.fechaHora))[0];
    return ultimo?.estadoAnterior === 'Presentado' && ultimo.estadoNuevo === 'Borrador' && ultimo.detalle ? ultimo : null;
  });
  protected readonly mensaje = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly cargandoTipo = signal<TipoDocumento | null>(null);

  // Una fila por documento exigido por la configuracion del tramite, con el archivo cargado si ya existe.
  protected readonly filasDocumentos = computed(() =>
    (this.requisitos()?.documentos ?? []).map((tipo) => ({
      tipo,
      documento: this.expediente()?.documentos.find((d) => d.tipo === tipo) ?? null,
    })),
  );
  protected readonly prerrevision = signal<Prerrevision | null>(null);
  protected readonly prerrevisando = signal(false);
  protected readonly descargando = signal(false);

  protected readonly documentosFaltantes = computed(() =>
    this.filasDocumentos().filter((fila) => !fila.documento).map((fila) => this.nombreDocumento(fila.tipo)),
  );

  protected readonly reglasCumplidas = computed(() => this.prerrevision()?.reglas.filter((r) => r.cumple) ?? []);
  protected readonly reglasPendientes = computed(() => this.prerrevision()?.reglas.filter((r) => r.evaluable && !r.cumple) ?? []);
  protected readonly reglasNoEvaluables = computed(() => this.prerrevision()?.reglas.filter((r) => !r.evaluable) ?? []);

  // El envio exige documentos completos, informe cargado y prerrevision hecha; con formato observado, ademas la confirmacion.
  protected readonly pendientesParaEnviar = computed(() => {
    const pendientes: string[] = [];
    const faltantes = this.documentosFaltantes();
    if (faltantes.length > 0) {
      pendientes.push(`Adjuntar: ${faltantes.join(', ')}.`);
    }
    if (!this.expediente()?.entregaInforme) {
      pendientes.push('Cargar el informe (.docx).');
    } else if (!this.prerrevision()) {
      pendientes.push('Realizar la prerrevision del informe.');
    }
    return pendientes;
  });

  constructor() {
    this.tramite.requisitos().subscribe((requisitos) => this.requisitos.set(requisitos));
    this.cargar();
  }

  private cargar(): void {
    this.cargando.set(true);
    this.tramite.listar().subscribe({
      next: (lista) => {
        // Cambio #30: sin formulario de registro. Si el estudiante aun no tiene expediente, se abre uno y pasa
        // directo a la carga de documentos. Si solo tiene expedientes concluidos, se muestra el ultimo.
        const activo = lista.find((e) => e.estado !== 'Concluido') ?? lista[0];
        if (!activo) {
          if (this.aperturaIntentada) {
            this.cargando.set(false);
          } else {
            this.abrirExpediente();
          }
          return;
        }

        this.tramite.consultarUno(activo.id).subscribe({
          next: (detalle) => {
            this.expediente.set(detalle);
            this.cargando.set(false);
            this.cargarHistorial(detalle.id);
            this.cargarPrerrevision(detalle);
          },
          error: () => this.cargando.set(false),
        });
      },
      error: () => this.cargando.set(false),
    });
  }

  private cargarPrerrevision(detalle: ExpedienteDetalle): void {
    if (!detalle.entregaInforme) {
      this.prerrevision.set(null);
      return;
    }

    this.tramite.consultarPrerrevision(detalle.id).subscribe({
      next: (resultado) => this.prerrevision.set(resultado),
      error: () => this.prerrevision.set(null),
    });
  }

  prerrevisar(): void {
    if (!this.expediente()) {
      return;
    }

    this.error.set(null);
    this.mensaje.set(null);
    this.prerrevisando.set(true);
    this.tramite.prerrevisar(this.expediente()!.id).subscribe({
      next: (resultado) => {
        this.prerrevision.set(resultado);
        this.confirmaFormato.set(false);
        this.prerrevisando.set(false);
      },
      error: (respuesta) => {
        this.prerrevisando.set(false);
        this.error.set(this.extraerError(respuesta));
      },
    });
  }

  descargarInformeAnotado(): void {
    const expediente = this.expediente();
    if (!expediente) {
      return;
    }

    this.descargando.set(true);
    this.tramite.descargarInformeAnotado(expediente.id).subscribe({
      next: (archivo) => {
        const enlace = document.createElement('a');
        enlace.href = URL.createObjectURL(archivo);
        enlace.download = `informe-entrega-${expediente.entregaInforme}-con-comentarios.docx`;
        enlace.click();
        URL.revokeObjectURL(enlace.href);
        this.descargando.set(false);
      },
      error: () => {
        this.descargando.set(false);
        this.error.set('No se pudo generar el informe con comentarios.');
      },
    });
  }

  private cargarHistorial(id: string): void {
    this.tramite.historial(id).subscribe((items) => this.historial.set(items));
  }

  // Se abre automaticamente una sola vez por visita; si falla, se muestra el error y el boton "Reintentar".
  private aperturaIntentada = false;

  abrirExpediente(): void {
    this.aperturaIntentada = true;
    this.cargando.set(true);
    this.error.set(null);
    this.tramite.registrar().subscribe({
      next: () => this.cargar(),
      error: (respuesta) => {
        this.cargando.set(false);
        this.error.set(this.extraerError(respuesta));
      },
    });
  }

  protected readonly nombreDocumento = nombreDocumento;
  protected readonly nombreExpediente = nombreExpediente;

  verDocumento(documento: DocumentoExpediente): void {
    this.visor.abrir(this.tramite.verDocumento(this.expediente()!.id, documento.id), documento.nombreOriginal, (m) => this.error.set(m));
  }

  verInforme(): void {
    const expediente = this.expediente()!;
    this.visor.verDocx(
      this.tramite.verInforme(expediente.id),
      `Mi informe de practicas (entrega ${expediente.entregaInforme})`,
      `informe-entrega-${expediente.entregaInforme}.docx`,
      (m) => this.error.set(m),
    );
  }

  adjuntarDocumento(evento: Event, tipo: TipoDocumento): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    if (!archivo || !this.expediente()) {
      return;
    }

    if (!this.archivoAceptable(entrada, archivo, '.pdf', 'Los documentos deben estar en formato PDF.')) {
      return;
    }

    this.error.set(null);
    this.cargandoTipo.set(tipo);
    this.tramite.adjuntarDocumento(this.expediente()!.id, tipo, archivo).subscribe({
      next: () => {
        entrada.value = '';
        this.cargandoTipo.set(null);
        this.cargar();
      },
      error: (respuesta) => {
        entrada.value = '';
        this.cargandoTipo.set(null);
        this.error.set(this.extraerError(respuesta));
      },
    });
  }

  adjuntarVersion(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    if (!archivo || !this.expediente()) {
      return;
    }

    if (!this.archivoAceptable(entrada, archivo, '.docx', 'El informe debe estar en formato Word .docx.')) {
      return;
    }

    this.error.set(null);
    this.tramite.adjuntarVersion(this.expediente()!.id, archivo).subscribe({
      next: () => {
        entrada.value = '';
        this.confirmaFormato.set(false);
        this.cargar();
      },
      error: (respuesta) => this.error.set(this.extraerError(respuesta)),
    });
  }

  // Evita una segunda carga mientras se sube la version corregida (cambio #47).
  protected readonly subiendoCorregida = signal(false);

  // Cambio #51: elegir el archivo solo lo deja listo; se envia con la confirmacion y el boton.
  protected readonly archivoCorregida = signal<File | null>(null);
  protected readonly confirmaCorregida = signal(false);
  protected readonly confirmaEnvio = signal(false);
  protected readonly confirmaFormato = signal(false);
  protected readonly faltaConfirmarFormato = computed(
    () => this.prerrevision()?.formatoAprobado === false && !this.confirmaFormato(),
  );

  elegirVersionCorregida(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0] ?? null;
    this.error.set(null);
    if (archivo && !this.archivoAceptable(entrada, archivo, '.docx', 'El informe corregido debe estar en formato Word .docx.')) {
      this.archivoCorregida.set(null);
      return;
    }
    this.archivoCorregida.set(archivo);
  }

  enviarVersionCorregida(): void {
    const archivo = this.archivoCorregida();
    if (!archivo || !this.expediente() || !this.confirmaCorregida() || this.subiendoCorregida()) {
      return;
    }

    this.error.set(null);
    this.subiendoCorregida.set(true);
    this.tramite.presentarVersionCorregida(this.expediente()!.id, archivo, null).subscribe({
      next: () => {
        this.subiendoCorregida.set(false);
        this.archivoCorregida.set(null);
        this.confirmaCorregida.set(false);
        this.mensaje.set('Tu versión corregida fue enviada al docente evaluador.');
        this.cargar();
      },
      error: (respuesta) => {
        this.subiendoCorregida.set(false);
        this.error.set(this.extraerError(respuesta));
      },
    });
  }

  enviar(): void {
    if (!this.expediente() || !this.confirmaEnvio() || this.faltaConfirmarFormato()) {
      return;
    }

    this.error.set(null);
    this.tramite.enviar(this.expediente()!.id, this.confirmaFormato()).subscribe({
      next: () => {
        this.confirmaEnvio.set(false);
        this.confirmaFormato.set(false);
        this.mensaje.set('El expediente fue enviado a la Secretaría de la Escuela.');
        this.cargar();
      },
      error: (respuesta) => this.error.set(this.extraerError(respuesta)),
    });
  }

  // Aviso inmediato en el navegador; la validacion real (contenido del archivo) la hace el servidor.
  private archivoAceptable(entrada: HTMLInputElement, archivo: File, extension: string, mensajeFormato: string): boolean {
    const maximoMb = this.requisitos()?.tamanoMaximoMb ?? 20;
    let problema: string | null = null;

    if (!archivo.name.toLowerCase().endsWith(extension)) {
      problema = mensajeFormato;
    } else if (archivo.size === 0) {
      problema = 'El archivo esta vacio.';
    } else if (archivo.size > maximoMb * 1024 * 1024) {
      problema = `El archivo supera el tamano maximo permitido de ${maximoMb} MB.`;
    }

    if (problema) {
      entrada.value = '';
      this.error.set(problema);
      return false;
    }

    return true;
  }

  private extraerError(respuesta: unknown): string {
    const error = respuesta as { error?: { detail?: string; title?: string } };
    return error?.error?.detail ?? error?.error?.title ?? 'Ocurrio un error inesperado.';
  }
}
