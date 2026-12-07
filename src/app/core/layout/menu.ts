// Opcion del menu lateral. Cada rol declara su menu en su propia carpeta (features/<rol>/<rol>.menu.ts)
// y lo entrega al Shell por los datos de la ruta: el layout no conoce a los roles.
export interface OpcionMenu {
  texto: string;
  ruta: string;
  vista?: string;
}

export const CLAVE_MENU = 'menu';
