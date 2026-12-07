import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { forkJoin } from 'rxjs';
import {
  AreaEspecializacion,
  ClasificacionInforme,
  CoincidenciaArea,
  DocenteSugerido,
  ExpedienteDetalle,
} from '../../../core/tramite/modelos';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import { AreaConfirmada, ConfirmarArea } from '../confirmar-area/confirmar-area';

// Asignacion de docente con apoyo de IA (cambio #29). La IA solo clasifica el informe en un area del catalogo;
// el orden de la lista lo calcula el servidor (coincidencia de area y carga). El presidente decide y puede
// corregir el area. En reiterativos se preselecciona al docente anterior (RN-08).
@Component({
  selector: 'app-asignacion-docente',
  imports: [ConfirmarArea],
  templateUrl: './asignacion-docente.html',
})
export class AsignacionDocente {
  private readonly tramite = inject(TramitePuerto);

  readonly expediente = input.required<ExpedienteDetalle>();
  readonly asignado = output<string>();

  protected readonly areas = signal<AreaEspecializacion[]>([]);
  protected readonly clasificacion = signal<ClasificacionInforme | null>(null);
  protected readonly docentes = signal<DocenteSugerido[]>([]);
  protected readonly docenteElegido = signal('');
  protected readonly reiterativo = signal(false);
  protected readonly analizando = signal(false);
  protected readonly corrigiendo = signal(false);
  protected readonly areaPrincipal = signal('');
  protected readonly areaSecundaria = signal('');
  protected readonly asignando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly confirmandoArea = signal(false);
  protected readonly creandoArea = signal(false);

  protected readonly nombresArea = computed(() => Object.fromEntries(this.areas().map((a) => [a.codigo, a.nombre])));

  constructor() {
    // Se recarga al abrir otro expediente (Angular reutiliza el componente si el estado no cambia).
    effect(() => {
      this.expediente().id;
      untracked(() => {
        this.clasificacion.set(null);
        this.docentes.set([]);
        this.docenteElegido.set('');
        this.corrigiendo.set(false);
        this.error.set(null);
        this.aviso.set(null);
        this.cargar(true);
      });
    });
  }

  private cargar(primeraVez: boolean): void {
    const id = this.expediente().id;
    forkJoin({
      areas: this.tramite.areasEspecializacion(),
      sugerencia: this.tramite.docentesSugeridos(id),
      propuesta: this.tramite.asignacionPropuesta(id),
    }).subscribe({
      next: ({ areas, sugerencia, propuesta }) => {
        this.areas.set(areas);
        this.clasificacion.set(sugerencia.clasificacion);
        this.docentes.set(sugerencia.docentes);
        this.reiterativo.set(propuesta.esReiterativo);
        if (primeraVez || !this.docenteElegido()) {
          const sugerido = propuesta.docentePropuestoId ?? sugerencia.docentes.find((d) => d.sugerido)?.docenteId ?? '';
          this.docenteElegido.set(sugerido);
        }
      },
      error: () => this.error.set('No se pudo cargar la lista de docentes.'),
    });
  }

  nombreArea(codigo: string | null): string {
    return codigo ? (this.nombresArea()[codigo] ?? codigo) : '';
  }

  textoCoincidencia(coincidencia: CoincidenciaArea): string {
    return { Principal: 'Área principal', Secundaria: 'Área secundaria', Ninguna: '—', SinClasificar: '' }[coincidencia];
  }

  esAreaDelInforme(codigo: string): boolean {
    const c = this.clasificacion();
    return !!c && (codigo === c.areaPrincipal || codigo === c.areaSecundaria);
  }

  analizar(): void {
    this.error.set(null);
    this.aviso.set(null);
    this.analizando.set(true);
    this.tramite.clasificarInforme(this.expediente().id).subscribe({
      next: () => {
        this.analizando.set(false);
        this.corrigiendo.set(false);
        this.docenteElegido.set('');
        this.cargar(false);
      },
      error: (respuesta) => {
        this.analizando.set(false);
        this.aviso.set(this.extraerError(respuesta, 'La IA no respondió. Puedes elegir el área manualmente o asignar según la carga.'));
      },
    });
  }

  iniciarCorreccion(): void {
    const c = this.clasificacion();
    this.areaPrincipal.set(c?.areaPrincipal ?? '');
    this.areaSecundaria.set(c?.areaSecundaria ?? '');
    this.corrigiendo.set(true);
  }

  guardarCorreccion(): void {
    if (!this.areaPrincipal()) {
      this.error.set('Elige el área principal.');
      return;
    }
    this.error.set(null);
    this.tramite.corregirClasificacion(this.expediente().id, this.areaPrincipal(), this.areaSecundaria() || null).subscribe({
      next: () => {
        this.corrigiendo.set(false);
        this.docenteElegido.set('');
        this.cargar(false);
      },
      error: (respuesta) => this.error.set(this.extraerError(respuesta, 'No se pudo guardar el área.')),
    });
  }

  // El presidente acepta crear la especializacion sugerida por la IA: se agrega al catalogo y el informe queda en ella.
  crearAreaSugerida(area: AreaConfirmada): void {
    this.error.set(null);
    this.creandoArea.set(true);
    this.tramite.crearAreaYClasificar(this.expediente().id, area.nombre, area.descripcion).subscribe({
      next: () => {
        this.creandoArea.set(false);
        this.confirmandoArea.set(false);
        this.docenteElegido.set('');
        this.aviso.set(null);
        this.cargar(false);
      },
      error: (respuesta) => {
        this.creandoArea.set(false);
        this.confirmandoArea.set(false);
        this.error.set(this.extraerError(respuesta, 'No se pudo crear la especialización.'));
      },
    });
  }

  asignar(): void {
    if (!this.docenteElegido()) {
      this.error.set('Elige un docente.');
      return;
    }
    this.error.set(null);
    this.asignando.set(true);
    this.tramite.asignar(this.expediente().id, this.docenteElegido()).subscribe({
      next: () => {
        this.asignando.set(false);
        const docente = this.docentes().find((d) => d.docenteId === this.docenteElegido());
        this.asignado.emit(docente?.nombre ?? 'el docente');
      },
      error: (respuesta) => {
        this.asignando.set(false);
        this.error.set(this.extraerError(respuesta, 'No se pudo asignar el expediente.'));
      },
    });
  }

  private extraerError(respuesta: unknown, porDefecto: string): string {
    const problema = respuesta as { error?: { detail?: string } };
    return problema?.error?.detail ?? porDefecto;
  }
}
