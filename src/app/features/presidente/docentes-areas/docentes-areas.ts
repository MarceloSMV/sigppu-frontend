import { Component, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { AreaCatalogo, DocenteComision } from '../../../core/tramite/modelos';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import { AreaConfirmada, ConfirmarArea } from '../confirmar-area/confirmar-area';

// Docentes y areas de especializacion (cambio #38): el presidente administra el catalogo de areas (agregar, editar,
// desactivar; "Otro" siempre queda) y marca las areas de cada docente de la comision. Antes lo hacia Secretaria.
@Component({
  selector: 'app-docentes-areas',
  imports: [ConfirmarArea],
  templateUrl: './docentes-areas.html',
})
export class DocentesAreas {
  private readonly tramite = inject(TramitePuerto);

  protected readonly catalogo = signal<AreaCatalogo[]>([]);
  protected readonly docentes = signal<DocenteComision[]>([]);
  // Solo las areas activas se marcan en los docentes.
  protected readonly areas = computed(() => this.catalogo().filter((a) => a.activa));
  // Areas marcadas en pantalla (aun sin guardar), por docente.
  protected readonly seleccion = signal<Record<string, string[]>>({});
  protected readonly guardando = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly mensaje = signal<string | null>(null);

  // Agregar area
  protected readonly nuevoNombre = signal('');
  protected readonly nuevaDescripcion = signal('');
  protected readonly confirmando = signal(false);
  protected readonly procesando = signal(false);

  // Edicion en linea de un area
  protected readonly editando = signal<string | null>(null);
  protected readonly editNombre = signal('');
  protected readonly editDescripcion = signal('');

  constructor() {
    this.cargar();
  }

  private cargar(): void {
    forkJoin({ catalogo: this.tramite.catalogoAreas(), docentes: this.tramite.docentesComision() }).subscribe({
      next: ({ catalogo, docentes }) => {
        this.catalogo.set(catalogo);
        this.docentes.set(docentes);
        this.seleccion.set(Object.fromEntries(docentes.map((d) => [d.id, [...d.areas]])));
      },
      error: () => this.error.set('No se pudo cargar el catálogo de áreas y los docentes.'),
    });
  }

  // --- Catalogo ---

  abrirConfirmacion(): void {
    if (!this.nuevoNombre().trim()) {
      this.error.set('Escribe el nombre de la nueva especialización.');
      return;
    }
    this.error.set(null);
    this.confirmando.set(true);
  }

  crearArea(area: AreaConfirmada): void {
    this.procesando.set(true);
    this.tramite.crearArea(area.nombre, area.descripcion).subscribe({
      next: (creada) => {
        this.procesando.set(false);
        this.confirmando.set(false);
        this.nuevoNombre.set('');
        this.nuevaDescripcion.set('');
        this.catalogo.update((lista) => this.ordenar([...lista, creada]));
        this.avisar(`Se creó la especialización "${creada.nombre}". Márcala en los docentes que la dominan.`);
      },
      error: (respuesta) => {
        this.procesando.set(false);
        this.confirmando.set(false);
        this.fallar(respuesta, 'No se pudo crear la especialización.');
      },
    });
  }

  iniciarEdicion(area: AreaCatalogo): void {
    this.editando.set(area.codigo);
    this.editNombre.set(area.nombre);
    this.editDescripcion.set(area.descripcion);
  }

  guardarEdicion(area: AreaCatalogo): void {
    this.tramite.editarArea(area.codigo, this.editNombre(), this.editDescripcion()).subscribe({
      next: (editada) => {
        this.editando.set(null);
        this.reemplazar(editada);
        this.avisar(`Se actualizó la especialización "${editada.nombre}".`);
      },
      error: (respuesta) => this.fallar(respuesta, 'No se pudo guardar la especialización.'),
    });
  }

  cambiarEstado(area: AreaCatalogo): void {
    this.tramite.cambiarEstadoArea(area.codigo, !area.activa).subscribe({
      next: (actualizada) => {
        this.reemplazar(actualizada);
        this.avisar(actualizada.activa
          ? `Se activó la especialización "${actualizada.nombre}".`
          : `Se desactivó la especialización "${actualizada.nombre}". La IA ya no la usará al clasificar.`);
      },
      error: (respuesta) => this.fallar(respuesta, 'No se pudo cambiar el estado de la especialización.'),
    });
  }

  // --- Areas de los docentes ---

  marcada(docenteId: string, codigo: string): boolean {
    return (this.seleccion()[docenteId] ?? []).includes(codigo);
  }

  alternar(docenteId: string, codigo: string, marcar: boolean): void {
    this.seleccion.update((actual) => {
      const areas = (actual[docenteId] ?? []).filter((c) => c !== codigo);
      return { ...actual, [docenteId]: marcar ? [...areas, codigo] : areas };
    });
  }

  tieneCambios(docente: DocenteComision): boolean {
    const marcadas = [...(this.seleccion()[docente.id] ?? [])].sort().join(',');
    return marcadas !== [...docente.areas].sort().join(',');
  }

  guardar(docente: DocenteComision): void {
    const activas = new Set(this.areas().map((a) => a.codigo));
    const areas = (this.seleccion()[docente.id] ?? []).filter((c) => activas.has(c));
    this.error.set(null);
    this.mensaje.set(null);
    this.guardando.set(docente.id);
    this.tramite.definirAreasDocente(docente.id, areas).subscribe({
      next: () => {
        this.guardando.set(null);
        this.cargar();
        this.avisar(`Se guardaron las áreas de ${docente.nombre}.`);
      },
      error: (respuesta) => {
        this.guardando.set(null);
        this.fallar(respuesta, 'No se pudieron guardar las áreas.');
      },
    });
  }

  // --- Apoyo ---

  private reemplazar(area: AreaCatalogo): void {
    this.catalogo.update((lista) => this.ordenar(lista.map((a) => (a.codigo === area.codigo ? area : a))));
  }

  private ordenar(lista: AreaCatalogo[]): AreaCatalogo[] {
    // "Otro" siempre al final; el resto conserva el orden del servidor (los nuevos al final de las concretas).
    return [...lista.filter((a) => !a.esOtro), ...lista.filter((a) => a.esOtro)];
  }

  private avisar(texto: string): void {
    this.error.set(null);
    this.mensaje.set(texto);
  }

  private fallar(respuesta: unknown, porDefecto: string): void {
    const problema = respuesta as { error?: { detail?: string } };
    this.mensaje.set(null);
    this.error.set(problema?.error?.detail ?? porDefecto);
  }
}
