import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { EstudianteParaHabilitar, HabilitacionPuerto } from '../../../core/identidad/habilitacion.puerto';

// Panel de habilitacion (cambio #46). El estudiante presenta su FUTD a la Secretaria de la Escuela; ella lo busca por
// codigo en el padron de la universidad, lo agrega a la lista y habilita a todos a la vez. Cada habilitado recibe un
// correo para registrarse en SIGPPU. El panel empieza vacio: no carga estudiantes.
@Component({
  selector: 'app-habilitacion',
  templateUrl: './habilitacion.html',
})
export class Habilitacion {
  private readonly habilitacion = inject(HabilitacionPuerto);

  protected readonly codigo = signal('');
  protected readonly buscando = signal(false);
  protected readonly encontrado = signal<EstudianteParaHabilitar | null>(null);
  protected readonly avisoBusqueda = signal<string | null>(null);
  protected readonly lista = signal<EstudianteParaHabilitar[]>([]);

  protected readonly dialogo = signal(false);
  protected readonly confirma = signal(false);
  protected readonly procesando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly mensaje = signal<string | null>(null);

  protected readonly yaEnLista = computed(() => {
    const e = this.encontrado();
    return !!e && this.lista().some((x) => x.codigo === e.codigo);
  });

  buscar(): void {
    const codigo = this.codigo().trim();
    this.encontrado.set(null);
    this.avisoBusqueda.set(null);
    if (!codigo) {
      return;
    }

    this.buscando.set(true);
    this.habilitacion.buscar(codigo).subscribe({
      next: (estudiante) => {
        this.buscando.set(false);
        if (!estudiante) {
          this.avisoBusqueda.set(`El código ${codigo} no existe en el padrón de la universidad.`);
          return;
        }
        this.encontrado.set(estudiante);
      },
      error: (respuesta) => {
        this.buscando.set(false);
        this.avisoBusqueda.set(this.extraerError(respuesta));
      },
    });
  }

  agregar(): void {
    const estudiante = this.encontrado();
    if (!estudiante || estudiante.motivoNoHabilitable || this.yaEnLista()) {
      return;
    }
    this.lista.update((l) => [...l, estudiante]);
    this.encontrado.set(null);
    this.codigo.set('');
    this.mensaje.set(null);
  }

  quitar(codigo: string): void {
    this.lista.update((l) => l.filter((e) => e.codigo !== codigo));
  }

  abrirDialogo(): void {
    if (this.lista().length === 0) {
      return;
    }
    this.error.set(null);
    this.confirma.set(false);
    this.dialogo.set(true);
  }

  cerrarDialogo(): void {
    if (!this.procesando()) {
      this.dialogo.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    this.cerrarDialogo();
  }

  habilitar(): void {
    if (!this.confirma() || this.procesando()) {
      return;
    }
    this.procesando.set(true);
    this.habilitacion.habilitar(this.lista().map((e) => e.codigo)).subscribe({
      next: (habilitados) => {
        this.procesando.set(false);
        this.dialogo.set(false);
        this.lista.set([]);
        this.mensaje.set(
          habilitados.length === 1
            ? `Se habilitó el trámite de ${habilitados[0].nombreCompleto}. Le enviamos un correo para que se registre.`
            : `Se habilitó el trámite de ${habilitados.length} estudiantes. A cada uno le enviamos un correo para que se registre.`,
        );
      },
      error: (respuesta) => {
        this.procesando.set(false);
        this.dialogo.set(false);
        this.error.set(this.extraerError(respuesta));
      },
    });
  }

  private extraerError(respuesta: unknown): string {
    const error = respuesta as { error?: { detail?: string; title?: string } };
    return error?.error?.detail ?? error?.error?.title ?? 'Ocurrió un error inesperado.';
  }
}
