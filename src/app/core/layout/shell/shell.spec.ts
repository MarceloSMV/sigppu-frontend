import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthPuerto } from '../../auth/auth.puerto';
import { Shell } from './shell';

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

describe('Shell', () => {
  let component: Shell;
  let fixture: ComponentFixture<Shell>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Shell],
      providers: [provideRouter([]), { provide: AuthPuerto, useClass: AuthFalso }],
    }).compileComponents();

    fixture = TestBed.createComponent(Shell);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
