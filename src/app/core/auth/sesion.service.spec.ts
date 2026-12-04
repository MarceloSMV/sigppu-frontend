import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { AuthPuerto } from './auth.puerto';
import { SesionService } from './sesion.service';

class AuthFalso extends AuthPuerto {
  override iniciarSesion() {
    return of({ token: 'abc', expiraUtc: '2026-01-01', nombres: 'Ana', rol: 'Estudiante' as const });
  }

  override solicitarRecuperacion() {
    return of(void 0);
  }

  override confirmarRecuperacion() {
    return of(void 0);
  }
}

describe('SesionService', () => {
  let servicio: SesionService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: AuthPuerto, useClass: AuthFalso }],
    });
    servicio = TestBed.inject(SesionService);
  });

  it('RF01_no_esta_autenticado_sin_iniciar_sesion', () => {
    expect(servicio.estaAutenticado()).toBe(false);
  });

  it('RF01_iniciar_sesion_guarda_el_usuario_y_lo_persiste', async () => {
    await firstValueFrom(servicio.iniciarSesion('2223010001', 'Clave123'));

    expect(servicio.estaAutenticado()).toBe(true);
    expect(servicio.tieneRol('Estudiante')).toBe(true);
    expect(localStorage.getItem('sigppu.sesion')).not.toBeNull();
  });

  it('RF02_rutaDeInicioPorRol_devuelve_la_ruta_de_cada_rol', () => {
    expect(servicio.rutaDeInicioPorRol('Estudiante')).toBe('/estudiante');
    expect(servicio.rutaDeInicioPorRol('Secretaria')).toBe('/secretaria');
    expect(servicio.rutaDeInicioPorRol('Presidente')).toBe('/presidente');
    expect(servicio.rutaDeInicioPorRol('Docente')).toBe('/docente');
  });

  it('cerrarSesion_limpia_el_estado_y_el_almacenamiento', async () => {
    await firstValueFrom(servicio.iniciarSesion('2223010001', 'Clave123'));

    servicio.cerrarSesion();

    expect(servicio.estaAutenticado()).toBe(false);
    expect(localStorage.getItem('sigppu.sesion')).toBeNull();
  });
});
