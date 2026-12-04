import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthPuerto } from '../../core/auth/auth.puerto';
import { Login } from './login';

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

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), { provide: AuthPuerto, useClass: AuthFalso }],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('no envia el formulario si es invalido', () => {
    component.iniciarSesion();
    expect(component.mensajeError()).toBeNull();
  });
});
