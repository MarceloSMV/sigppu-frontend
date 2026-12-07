import { Observable } from 'rxjs';
import { IniciarSesionRespuesta } from './modelos';

export interface IniciarAutorregistroRespuesta {
  mensaje: string;
}

export interface VerificarCodigoRegistroRespuesta {
  mensaje: string;
}

export interface CompletarAutorregistroRespuesta {
  mensaje: string;
}

export abstract class AuthPuerto {
  abstract iniciarSesion(codigo: string, contrasena: string): Observable<IniciarSesionRespuesta>;
  abstract iniciarAutorregistro(codigo: string): Observable<IniciarAutorregistroRespuesta>;
  abstract verificarCodigoRegistro(codigo: string, codigoVerificacion: string): Observable<VerificarCodigoRegistroRespuesta>;
  abstract completarAutorregistro(codigo: string, contrasena: string): Observable<CompletarAutorregistroRespuesta>;
  abstract solicitarRecuperacion(codigo: string): Observable<void>;
  abstract confirmarRecuperacion(token: string, nuevaContrasena: string): Observable<void>;
}
