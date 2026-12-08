import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SesionService } from '../../core/auth/sesion.service';
import { AsistenteRequisitos } from '../../shared/asistente-requisitos/asistente-requisitos';

@Component({
  imports: [ReactiveFormsModule, AsistenteRequisitos],
  selector: 'app-login',
  templateUrl: './login.html',
})
export class Login {
  private readonly constructorFormulario = inject(FormBuilder);
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  readonly formulario = this.constructorFormulario.group({
    codigo: ['', Validators.required],
    contrasena: ['', Validators.required],
  });

  readonly enviando = signal(false);
  readonly mensajeError = signal<string | null>(null);
  readonly sesionExpirada = inject(ActivatedRoute).snapshot.queryParamMap.get('sesion') === 'expirada';
  readonly mostrarContrasena = signal(false);

  iniciarSesion(): void {
    if (this.formulario.invalid) {
      return;
    }

    const { codigo, contrasena } = this.formulario.getRawValue();
    this.enviando.set(true);
    this.mensajeError.set(null);

    this.sesion.iniciarSesion(codigo!, contrasena!).subscribe({
      next: (usuario) => {
        this.enviando.set(false);
        this.router.navigateByUrl(this.sesion.rutaDeInicioPorRol(usuario.rol));
      },
      error: () => {
        this.enviando.set(false);
        this.mensajeError.set('El codigo o la contrasena no son validos.');
      },
    });
  }
}
