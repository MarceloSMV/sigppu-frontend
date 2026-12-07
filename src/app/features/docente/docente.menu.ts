import { OpcionMenu } from '../../core/layout/menu';
import { opcionesMenu } from '../../shared/lista-expedientes/vista-bandeja';
import { RUTA_DOCENTE, VISTAS_DOCENTE } from './docente.vistas';

export const MENU_DOCENTE: OpcionMenu[] = opcionesMenu(RUTA_DOCENTE, VISTAS_DOCENTE);
