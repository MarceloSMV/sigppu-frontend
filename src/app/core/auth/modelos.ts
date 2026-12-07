export type Rol = 'Estudiante' | 'Secretaria' | 'Presidente' | 'Docente';

// Nombre visible del rol. Secretaría es una oficina (la Secretaría de la Escuela), no una persona.
export const NOMBRE_ROL: Record<Rol, string> = {
  Estudiante: 'Estudiante',
  Secretaria: 'Secretaría de la Escuela',
  Presidente: 'Presidencia de comisión',
  Docente: 'Docente evaluador',
};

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
