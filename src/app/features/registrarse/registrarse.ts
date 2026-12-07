import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthPuerto } from '../../core/auth/auth.puerto';

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-registrarse',
  templateUrl: './registrarse.html',
})
export class Registrarse {
  private readonly constructorFormulario = inject(FormBuilder);
  private readonly auth = inject(AuthPuerto);
  private readonly router = inject(Router);

  readonly paso = signal<'codigo' | 'verificacion' | 'contrasena'>('codigo');
  readonly codigoEstudiante = signal<string>('');

  readonly formularioCodigo = this.constructorFormulario.group({
    codigo: ['', Validators.required],
  });

  readonly formularioVerificacion = this.constructorFormulario.group({
    codigoVerificacion: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  readonly formularioContrasena = this.constructorFormulario.group({
    contrasena: ['', [Validators.required, Validators.minLength(8)]],
    confirmarContrasena: ['', Validators.required],
  });

  readonly enviando = signal(false);
  readonly mensajeError = signal<string | null>(null);
  readonly mensajeExito = signal<string | null>(null);
  readonly mostrarContrasena = signal(false);
  readonly mostrarConfirmarContrasena = signal(false);

  // Paso 1: solo código de estudiante
  verificarRequisitos(): void {
    if (this.formularioCodigo.invalid) {
      return;
    }

    const { codigo } = this.formularioCodigo.getRawValue();
    this.enviando.set(true);
    this.mensajeError.set(null);
    this.mensajeExito.set(null);

    this.auth.iniciarAutorregistro(codigo!).subscribe({
      next: (respuesta) => {
        this.enviando.set(false);
        this.mensajeExito.set(respuesta.mensaje);
        this.codigoEstudiante.set(codigo!);
        this.paso.set('verificacion');
      },
      error: (respuesta) => {
        this.enviando.set(false);
        this.mensajeError.set(this.extraerError(respuesta));
      },
    });
  }

  // Paso 2: código de verificación recibido por correo
  verificarCodigo(): void {
    if (this.formularioVerificacion.invalid) {
      return;
    }

    const { codigoVerificacion } = this.formularioVerificacion.getRawValue();
    this.enviando.set(true);
    this.mensajeError.set(null);
    this.mensajeExito.set(null);

    this.auth.verificarCodigoRegistro(this.codigoEstudiante(), codigoVerificacion!).subscribe({
      next: (respuesta) => {
        this.enviando.set(false);
        this.mensajeExito.set(respuesta.mensaje);
        this.paso.set('contrasena');
      },
      error: (respuesta) => {
        this.enviando.set(false);
        this.formularioVerificacion.reset();
        this.mensajeError.set(this.extraerError(respuesta));
      },
    });
  }

  // Paso 3: crear la contraseña
  completarRegistro(): void {
    if (this.formularioContrasena.invalid) {
      return;
    }

    const valores = this.formularioContrasena.getRawValue();
    if (valores.contrasena !== valores.confirmarContrasena) {
      this.mensajeError.set('Las contrasenas no coinciden.');
      return;
    }

    this.enviando.set(true);
    this.mensajeError.set(null);
    this.mensajeExito.set(null);

    this.auth.completarAutorregistro(this.codigoEstudiante(), valores.contrasena!).subscribe({
      next: (respuesta) => {
        this.enviando.set(false);
        this.mensajeExito.set(respuesta.mensaje);
        setTimeout(() => this.router.navigateByUrl('/login'), 2000);
      },
      error: (respuesta) => {
        this.enviando.set(false);
        this.mensajeError.set(this.extraerError(respuesta));
      },
    });
  }

  private extraerError(respuesta: unknown): string {
    const error = respuesta as { error?: { detail?: string; title?: string; mensaje?: string } };
    return error?.error?.detail ?? error?.error?.title ?? error?.error?.mensaje ?? 'Ocurrio un error inesperado.';
  }

  volverACodigo(): void {
    this.paso.set('codigo');
    this.formularioVerificacion.reset();
    this.formularioContrasena.reset();
    this.mensajeError.set(null);
    this.mensajeExito.set(null);
  }

  irAlLogin(): void {
    this.router.navigateByUrl('/login');
  }
}