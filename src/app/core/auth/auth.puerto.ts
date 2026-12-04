import { Observable } from 'rxjs';
import { IniciarSesionRespuesta } from './modelos';

export abstract class AuthPuerto {
  abstract iniciarSesion(codigo: string, contrasena: string): Observable<IniciarSesionRespuesta>;
  abstract autorregistrarEstudiante(codigo: string, contrasena: string): Observable<void>;
  abstract solicitarRecuperacion(correo: string): Observable<void>;
  abstract confirmarRecuperacion(token: string, nuevaContrasena: string): Observable<void>;
}
