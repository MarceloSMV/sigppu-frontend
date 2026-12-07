import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { VisorDocx } from '../../../shared/visor-docx/visor-docx';
import { NOMBRE_ROL } from '../../auth/modelos';
import { SesionService } from '../../auth/sesion.service';
import { CLAVE_MENU, OpcionMenu } from '../menu';
import { ContadorMenu, ContadoresMenu } from '../contadores-menu';

// Layout del sistema (usuarios con sesion). El menu lateral no se decide aqui: lo trae la ruta activa del rol.
@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, VisorDocx],
  selector: 'app-shell',
  styleUrl: './shell.scss',
  templateUrl: './shell.html',
})
export class Shell {
  protected readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly contadores = inject(ContadoresMenu);

  protected contador(ruta: string, vista: string): ContadorMenu | undefined {
    return this.contadores.todos()[ContadoresMenu.clave(ruta, vista)];
  }
  protected readonly nombreRol = NOMBRE_ROL;
  protected readonly activoExacto = { paths: 'exact', queryParams: 'exact', matrixParams: 'ignored', fragment: 'ignored' } as const;
  protected readonly activoRuta = { paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' } as const;

  protected readonly menu = toSignal(
    this.router.events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
      startWith(null),
      map(() => this.menuDeRutaActiva()),
    ),
    { initialValue: [] as OpcionMenu[] },
  );

  private menuDeRutaActiva(): OpcionMenu[] {
    let actual = this.ruta.snapshot;
    while (actual.firstChild) {
      actual = actual.firstChild;
    }
    return (actual.data[CLAVE_MENU] as OpcionMenu[] | undefined) ?? [];
  }

  cerrarSesion(): void {
    this.sesion.cerrarSesion();
    this.router.navigateByUrl('/login');
  }
}
