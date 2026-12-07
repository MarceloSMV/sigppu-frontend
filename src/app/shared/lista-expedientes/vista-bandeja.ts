import { OpcionMenu } from '../../core/layout/menu';
import { ContadorMenu, ContadoresMenu } from '../../core/layout/contadores-menu';
import { ExpedienteResumen } from '../../core/tramite/modelos';

// Opcion de la bandeja de un rol: que expedientes agrupa y como se muestran. Cada rol define las suyas en su carpeta y
// de ellas salen su menu lateral, su lista y los contadores del menu (cambio #39).
export interface VistaBandeja {
  clave: string;
  menu: string;
  titulo: string;
  descripcion: string;
  incluye: (expediente: ExpedienteResumen) => boolean;
  // Todos sus expedientes esperan una accion de este rol: el contador del menu se resalta.
  accion?: boolean;
  // Se atienden por orden de llegada (los mas antiguos primero); por defecto, los mas recientes primero.
  antiguosPrimero?: boolean;
  // Vista "Todos": paginada y con color por situacion.
  todos?: boolean;
}

export function opcionesMenu(ruta: string, vistas: VistaBandeja[]): OpcionMenu[] {
  return vistas.map((v) => ({ texto: v.menu, ruta, vista: v.clave }));
}

export function contarPorVista(ruta: string, vistas: VistaBandeja[], expedientes: ExpedienteResumen[]): Record<string, ContadorMenu> {
  return Object.fromEntries(
    vistas.map((v) => [
      ContadoresMenu.clave(ruta, v.clave),
      { cantidad: expedientes.filter(v.incluye).length, accion: !!v.accion },
    ]),
  );
}

export interface LeyendaColor {
  clase: string;
  texto: string;
}
