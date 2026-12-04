import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthPuerto } from '../../core/auth/auth.puerto';

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-registrarse',
  styleUrl: './registrarse.scss',
  templateUrl: './registrarse.html',
})
export class Registrarse {
  private readonly constructorFormulario = inject(FormBuilder);
  private readonly auth = inject(AuthPuerto);
  private readonly router = inject(Router);

  readonly formulario = this.constructorFormulario.group({
    codigo: ['', Validators.required],
    contrasena: ['', [Validators.required, Validators.minLength(8)]],
    confirmarContrasena: ['', Validators.required],
  });

  readonly enviando = signal(false);
  readonly mensajeError = signal<string | null>(null);
  readonly mensajeExito = signal<string | null>(null);

  registrar(): void {
    if (this.formulario.invalid) {
      return;
    }

    const valores = this.formulario.getRawValue();
    if (valores.contrasena !== valores.confirmarContrasena) {
      this.mensajeError.set('Las contrasenas no coinciden.');
      return;
    }

    this.enviando.set(true);
    this.mensajeError.set(null);
    this.mensajeExito.set(null);

    this.auth.autorregistrarEstudiante(valores.codigo!, valores.contrasena!).subscribe({
      next: () => {
        this.enviando.set(false);
        this.mensajeExito.set('Registro exitoso. Revisa tu correo para el codigo de verificacion.');
      },
      error: (respuesta) => {
        this.enviando.set(false);
        this.mensajeError.set(this.extraerError(respuesta));
      },
    });
  }

  private extraerError(respuesta: unknown): string {
    const error = respuesta as { error?: { detail?: string; title?: string } };
    return error?.error?.detail ?? error?.error?.title ?? 'Ocurrio un error inesperado.';
  }

  irAlLogin(): void {
    this.router.navigateByUrl('/login');
  }
}