import { OpcionMenu } from '../../core/layout/menu';
import { opcionesMenu } from '../../shared/lista-expedientes/vista-bandeja';
import { RUTA_SECRETARIA, VISTAS_SECRETARIA } from './secretaria.vistas';

export const MENU_SECRETARIA: OpcionMenu[] = [
  // Habilitacion del tramite tras recibir el FUTD (cambio #46).
  { texto: 'Habilitación', ruta: '/secretaria/habilitacion' },
  ...opcionesMenu(RUTA_SECRETARIA, VISTAS_SECRETARIA),
  { texto: 'Reportes', ruta: RUTA_SECRETARIA, vista: 'reportes' },
];
