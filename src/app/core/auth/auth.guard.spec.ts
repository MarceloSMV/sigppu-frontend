import { TestBed } from '@angular/core/testing';
import { provideRouter, UrlTree } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { AuthPuerto } from './auth.puerto';
import { authGuard } from './auth.guard';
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

describe('authGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthPuerto, useClass: AuthFalso }],
    });
  });

  it('EC01_deniega_el_acceso_sin_sesion_y_redirige_a_login', () => {
    const resultado = TestBed.runInInjectionContext(() => authGuard({} as any, {} as any));
    expect(resultado instanceof UrlTree).toBe(true);
  });

  it('permite_el_acceso_con_sesion_activa', async () => {
    const sesion = TestBed.inject(SesionService);
    await firstValueFrom(sesion.iniciarSesion('a', 'b'));

    const resultado = TestBed.runInInjectionContext(() => authGuard({} as any, {} as any));

    expect(resultado).toBe(true);
  });
});
