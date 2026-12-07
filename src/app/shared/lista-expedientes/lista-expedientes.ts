import { CommonModule } from '@angular/common';
import { Component, computed, effect, input, output, signal, untracked } from '@angular/core';
import { EstadoExpediente, ExpedienteResumen } from '../../core/tramite/modelos';
import { LeyendaColor } from './vista-bandeja';

const TAMANO_PAGINA = 15;

// Lista de expedientes de una bandeja (Secretaria y presidente, cambio #39): busqueda por codigo, rango de fechas de
// envio, orden por fecha y, en "Todos", paginacion de 15 en 15 con color por situacion. Recibe ya los expedientes de la
// vista elegida en el menu.
@Component({
  selector: 'app-lista-expedientes',
  imports: [CommonModule],
  templateUrl: './lista-expedientes.html',
})
export class ListaExpedientes {
  readonly expedientes = input.required<ExpedienteResumen[]>();
  readonly antiguosPrimero = input(false);
  readonly paginado = input(false);
  readonly leyenda = input<LeyendaColor[]>([]);
  readonly claseFila = input<(e: ExpedienteResumen) => string>(() => '');
  readonly requiereAccion = input<(e: ExpedienteResumen) => boolean>(() => false);
  readonly nombreEstado = input<(e: ExpedienteResumen) => string>((e) => e.estado);
  readonly abrir = output<ExpedienteResumen>();

  protected readonly textoBusqueda = signal('');
  protected readonly busqueda = signal('');
  protected readonly desde = signal('');
  protected readonly hasta = signal('');
  protected readonly pagina = signal(1);

  protected readonly filtrados = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    const desde = this.desde();
    const hasta = this.hasta();
    const antiguos = this.antiguosPrimero();
    return this.expedientes()
      .filter((e) => !texto || (e.estudianteCodigo ?? '').toLowerCase().includes(texto))
      .filter((e) => {
        const fecha = this.fechaLocal(e.fechaPresentacion);
        return (!desde || (fecha !== null && fecha >= desde)) && (!hasta || (fecha !== null && fecha <= hasta));
      })
      .sort((a, b) => {
        const orden = (a.fechaPresentacion ?? a.fechaRegistro).localeCompare(b.fechaPresentacion ?? b.fechaRegistro);
        return antiguos ? orden : -orden;
      });
  });

  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtrados().length / TAMANO_PAGINA)));
  protected readonly paginas = computed(() => Array.from({ length: this.totalPaginas() }, (_, i) => i + 1));
  protected readonly visibles = computed(() => {
    if (!this.paginado()) {
      return this.filtrados();
    }
    const inicio = (Math.min(this.pagina(), this.totalPaginas()) - 1) * TAMANO_PAGINA;
    return this.filtrados().slice(inicio, inicio + TAMANO_PAGINA);
  });
  protected readonly rango = computed(() => {
    const total = this.filtrados().length;
    const inicio = total === 0 ? 0 : (Math.min(this.pagina(), this.totalPaginas()) - 1) * TAMANO_PAGINA + 1;
    return { inicio, fin: Math.min(inicio + TAMANO_PAGINA - 1, total), total };
  });
  protected readonly hayFiltros = computed(() => !!(this.busqueda() || this.desde() || this.hasta()));

  constructor() {
    // Cambiar de vista o de filtros vuelve a la primera pagina.
    effect(() => {
      this.expedientes();
      this.busqueda();
      this.desde();
      this.hasta();
      untracked(() => this.pagina.set(1));
    });
  }

  buscar(): void {
    this.busqueda.set(this.textoBusqueda().trim());
  }

  limpiarFiltros(): void {
    this.textoBusqueda.set('');
    this.busqueda.set('');
    this.desde.set('');
    this.hasta.set('');
  }

  irAPagina(numero: number): void {
    this.pagina.set(Math.min(Math.max(1, numero), this.totalPaginas()));
  }

  // Fecha (aaaa-mm-dd) en la zona horaria del navegador, para compararla con los filtros.
  private fechaLocal(fechaUtc: string | null): string | null {
    return fechaUtc ? new Date(fechaUtc).toLocaleDateString('en-CA') : null;
  }
}

export function nombreEstadoCorto(estado: EstadoExpediente): string {
  return estado === 'Borrador' ? 'Devuelto' : estado === 'EnVerificacionPresidente' ? 'En verificación' : estado;
}
