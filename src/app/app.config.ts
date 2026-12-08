import { HabilitacionHttp } from './core/identidad/habilitacion.http';
import { HabilitacionPuerto } from './core/identidad/habilitacion.puerto';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { AuthPuerto } from './core/auth/auth.puerto';
import { AuthHttp } from './core/auth/auth.http';
import { jwtInterceptor } from './core/auth/jwt.interceptor';
import { TramitePuerto } from './core/tramite/tramite.puerto';
import { TramiteHttp } from './core/tramite/tramite.http';
import { OrientacionPuerto } from './core/orientacion/orientacion.puerto';
import { OrientacionHttp } from './core/orientacion/orientacion.http';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([jwtInterceptor])),
    { provide: AuthPuerto, useClass: AuthHttp },
    { provide: TramitePuerto, useClass: TramiteHttp },
    { provide: HabilitacionPuerto, useClass: HabilitacionHttp },
    { provide: OrientacionPuerto, useClass: OrientacionHttp },
  ],
};
