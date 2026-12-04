import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { App } from './app';
import { AuthPuerto } from './core/auth/auth.puerto';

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

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), { provide: AuthPuerto, useClass: AuthFalso }],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the shell header', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.cabecera__titulo')?.textContent).toContain('SIGPPU');
  });
});
