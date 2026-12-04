import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SesionService } from '../../core/auth/sesion.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.scss',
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
