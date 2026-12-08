import { Observable } from 'rxjs';

// Asistente de requisitos de la pantalla de inicio de sesion (cambio #58). Las preguntas frecuentes se arman con los
// datos vigentes de la base; la pregunta libre la responde la IA con esa misma informacion.
export interface PreguntaFrecuente {
  pregunta: string;
  respuesta: string;
}

export interface OrientacionRequisitos {
  preguntasFrecuentes: PreguntaFrecuente[];
}

export interface RespuestaOrientacion {
  respuesta: string;
}

// Puerto del asistente; la implementacion HTTP se provee en app.config.
export abstract class OrientacionPuerto {
  abstract obtener(): Observable<OrientacionRequisitos>;
  abstract preguntar(pregunta: string): Observable<RespuestaOrientacion>;
}
