export type Rol = 'Estudiante' | 'Secretaria' | 'Presidente' | 'Docente';

export interface IniciarSesionRespuesta {
  token: string;
  expiraUtc: string;
  nombres: string;
  rol: Rol;
}

export interface UsuarioSesion {
  token: string;
  expiraUtc: string;
  nombres: string;
  rol: Rol;
}
