import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthPuerto } from '../../../core/auth/auth.puerto';
import { TramitePuerto } from '../../../core/tramite/tramite.puerto';
import { Bandeja } from './bandeja';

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

class TramiteFalso extends TramitePuerto {
  override requisitos() {
    return of([]);
  }
  override registrar() {
    return of({ id: 'e1' });
  }
  override listar() {
    return of([]);
  }
  override consultarUno() {
    return of({
      id: 'e1',
      empresaNombre: '',
      empresaRuc: null,
      estado: 'Borrador' as const,
      esReiterativo: false,
      fechaRegistro: '',
      fechaPresentacion: null,
      documentos: [],
      versionesInforme: 0,
    });
  }
  override adjuntarDocumento() {
    return of(void 0);
  }
  override retirarDocumento() {
    return of(void 0);
  }
  override adjuntarVersion() {
    return of(void 0);
  }
  override enviar() {
    return of(void 0);
  }
  override recepcionar() {
    return of(void 0);
  }
  override devolverPorIncompleto() {
    return of(void 0);
  }
  override derivar() {
    return of(void 0);
  }
  override cargaDocente() {
    return of([]);
  }
  override asignacionPropuesta() {
    return of({ esReiterativo: false, docentePropuestoId: null });
  }
  override asignar() {
    return of(void 0);
  }
  override puntosGuia() {
    return of([]);
  }
  override bancoObservaciones() {
    return of([]);
  }
  override emitirEvaluacion() {
    return of(void 0);
  }
  override verificarEvaluacion() {
    return of(void 0);
  }
  override emitirConstancia() {
    return of(void 0);
  }
  override registrarDevolucion() {
    return of(void 0);
  }
  override presentarVersionCorregida() {
    return of(void 0);
  }
  override historial() {
    return of([]);
  }
  override reportes() {
    return of([]);
  }
}

describe('Bandeja', () => {
  let component: Bandeja;
  let fixture: ComponentFixture<Bandeja>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Bandeja],
      providers: [
        { provide: AuthPuerto, useClass: AuthFalso },
        { provide: TramitePuerto, useClass: TramiteFalso },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Bandeja);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
