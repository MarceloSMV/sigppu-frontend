import { Observable } from 'rxjs';

// Datos del padron de la universidad para el panel de habilitacion (cambio #46). motivoNoHabilitable: por que no se
// puede agregar a la lista (null = se puede).
export interface EstudianteParaHabilitar {
  codigo: string;
  nombres: string;
  apellidos: string;
  correo: string | null;
  carrera: string;
  ciclo: number;
  creditos: number;
  matriculado: boolean;
  cumpleRequisitos: boolean;
  estadoEnSigppu: string | null;
  motivoNoHabilitable: string | null;
}

export interface EstudianteHabilitado {
  codigo: string;
  nombreCompleto: string;
}

// Puerto de la habilitacion del tramite por la Secretaria de la Escuela; la implementacion HTTP se provee en app.config.
export abstract class HabilitacionPuerto {
  // null si el codigo no existe en el padron.
  abstract buscar(codigo: string): Observable<EstudianteParaHabilitar | null>;
  abstract habilitar(codigos: string[]): Observable<EstudianteHabilitado[]>;
}
