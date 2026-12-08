import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { interval } from 'rxjs';
import { EstadoExpediente, PanelMonitoreo } from '../../../core/tramite/modelos';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import { RUTA_SECRETARIA } from '../secretaria.vistas';

const NOMBRE_ESTADO: Record<EstadoExpediente, string> = {
  Borrador: 'Borrador o devuelto',
  Presentado: 'Presentado',
  Recibido: 'Recibido',
  Derivado: 'Derivado',
  Asignado: 'Asignado a docente',
  EnVerificacionPresidente: 'En verificación',
  Observado: 'Observado',
  Aprobado: 'Aprobado',
  Concluido: 'Concluido',
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Paleta categorica validada (skill dataviz, slots 1-5 en orden fijo): pasa las pruebas de daltonismo. Como varios
// colores quedan bajo 3:1 sobre blanco, la dona siempre lleva leyenda con la cifra (nunca solo color).
const COLORES_SITUACION = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'];

// Vista de la bandeja a la que lleva cada pendiente de la Secretaria (mismo orden que devuelve el servidor).
const VISTA_PENDIENTE = ['recibidos', 'por-notificar', 'por-constancia'];

const SEGUNDOS_ACTUALIZACION = 60;
const RADIO_DONA = 52;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO_DONA;
const SEPARACION_DONA = 2; // 2px de superficie entre segmentos

interface SegmentoDona {
  nombre: string;
  cantidad: number;
  porcentaje: number;
  color: string;
  dash: string;
  offset: number;
}

// Cambio #48: centro de monitoreo de la Secretaria de la Escuela. Graficos en SVG/HTML propios (sin libreria).
@Component({
  selector: 'app-panel-monitoreo',
  imports: [CommonModule, RouterLink],
  templateUrl: './panel-monitoreo.html',
  styleUrl: './panel-monitoreo.scss',
})
export class PanelMonitoreoComponente {
  private readonly tramite = inject(TramitePuerto);
  protected readonly rutaSecretaria = RUTA_SECRETARIA;
  protected readonly segundosActualizacion = SEGUNDOS_ACTUALIZACION;
  protected readonly circunferencia = CIRCUNFERENCIA;
  protected readonly radioDona = RADIO_DONA;


  protected readonly panel = signal<PanelMonitoreo | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly embudo = computed(() => {
    const p = this.panel();
    if (!p) return [];
    const maximo = Math.max(1, ...p.porEstado.map((e) => e.cantidad));
    return p.porEstado.map((e) => ({
      nombre: NOMBRE_ESTADO[e.estado] ?? e.estado,
      cantidad: e.cantidad,
      ancho: (e.cantidad / maximo) * 100,
    }));
  });

  protected readonly dona = computed<SegmentoDona[]>(() => {
    const p = this.panel();
    if (!p) return [];
    const i = p.indicadores;
    const datos = [
      { nombre: 'Borrador o devuelto', cantidad: i.enBorrador },
      { nombre: 'Acción de la Secretaría', cantidad: i.accionSecretaria },
      { nombre: 'En la comisión', cantidad: i.enComision },
      { nombre: 'En subsanación', cantidad: i.enSubsanacion },
      { nombre: 'Concluidos', cantidad: i.concluidos },
    ];
    const total = datos.reduce((suma, d) => suma + d.cantidad, 0);
    const conDatos = datos.filter((d) => d.cantidad > 0).length;
    let acumulado = 0;
    return datos.map((d, indice) => {
      const largo = total ? (d.cantidad / total) * CIRCUNFERENCIA : 0;
      const visible = Math.max(0, largo - (conDatos > 1 ? SEPARACION_DONA : 0));
      const segmento: SegmentoDona = {
        ...d,
        porcentaje: total ? Math.round((d.cantidad / total) * 100) : 0,
        color: COLORES_SITUACION[indice],
        dash: `${visible} ${CIRCUNFERENCIA - visible}`,
        offset: -acumulado,
      };
      acumulado += largo;
      return segmento;
    });
  });

  protected readonly meses = computed(() => {
    const p = this.panel();
    if (!p) return [];
    const maximo = Math.max(1, ...p.presentacionesPorMes.map((m) => m.cantidad));
    return p.presentacionesPorMes.map((m) => ({
      etiqueta: `${MESES[m.mes - 1]} ${String(m.anio).slice(2)}`,
      cantidad: m.cantidad,
      alto: (m.cantidad / maximo) * 100,
    }));
  });

  protected readonly docentes = computed(() => {
    const p = this.panel();
    if (!p) return [];
    const maximo = Math.max(1, ...p.cargaDocentes.map((d) => d.enEvaluacion));
    return p.cargaDocentes.map((d) => ({ ...d, ancho: (d.enEvaluacion / maximo) * 100 }));
  });

  protected readonly pendientes = computed(() =>
    (this.panel()?.pendientesSecretaria ?? []).map((p, indice) => ({ ...p, vista: VISTA_PENDIENTE[indice] })),
  );

  protected readonly porcentajeSinObservaciones = computed(() => {
    const t = this.panel()?.tiempos;
    return t && t.aprobados > 0 ? Math.round((t.aprobadosSinObservaciones / t.aprobados) * 100) : null;
  });

  constructor() {
    this.actualizar();
    interval(SEGUNDOS_ACTUALIZACION * 1000)
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.actualizar());
  }

  actualizar(): void {
    this.cargando.set(true);
    this.tramite.panelMonitoreo().subscribe({
      next: (panel) => {
        this.panel.set(panel);
        this.error.set(null);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('No se pudo cargar el panel. Se reintentará en un minuto.');
        this.cargando.set(false);
      },
    });
  }
}
