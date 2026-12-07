import { OpcionMenu } from '../../core/layout/menu';
import { opcionesMenu } from '../../shared/lista-expedientes/vista-bandeja';
import { RUTA_PRESIDENTE, VISTAS_PRESIDENTE } from './presidente.vistas';

export const MENU_PRESIDENTE: OpcionMenu[] = [
  ...opcionesMenu(RUTA_PRESIDENTE, VISTAS_PRESIDENTE),
  { texto: 'Docentes y áreas', ruta: '/presidente/docentes-areas' },
];
