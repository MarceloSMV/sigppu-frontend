import { TestBed } from '@angular/core/testing';
import { provideRouter, UrlTree } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { AuthPuerto } from './auth.puerto';
import { rolGuard } from './rol.guard';
import { SesionService } from './sesion.service';

class AuthFalso extends AuthPuerto {
  override iniciarSesion() {
    return of({ token: 't', expiraUtc: '', nombres: 'Ana', rol: 'Estudiante' as const });
  }

  override solicitarRecuperacion() {
    return of(void 0);
  }

  override confirmarRecuperacion() {
    return of(void 0);
  }
}

describe('rolGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthPuerto, useClass: AuthFalso }],
    });
  });

  it('RF02_permite_el_acceso_al_rol_correcto', async () => {
    const sesion = TestBed.inject(SesionService);
    await firstValueFrom(sesion.iniciarSesion('a', 'b'));

    const resultado = TestBed.runInInjectionContext(() => rolGuard('Estudiante')({} as any, {} as any));

    expect(resultado).toBe(true);
  });

  it('RF02_deniega_el_acceso_a_un_rol_distinto', async () => {
    const sesion = TestBed.inject(SesionService);
    await firstValueFrom(sesion.iniciarSesion('a', 'b'));

    const resultado = TestBed.runInInjectionContext(() => rolGuard('Secretaria')({} as any, {} as any));

    expect(resultado instanceof UrlTree).toBe(true);
  });

  it('RF02_deniega_el_acceso_sin_sesion', () => {
    const resultado = TestBed.runInInjectionContext(() => rolGuard('Estudiante')({} as any, {} as any));
    expect(resultado instanceof UrlTree).toBe(true);
  });
});
