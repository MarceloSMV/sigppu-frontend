import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthPuerto } from '../../core/auth/auth.puerto';

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-recuperar',
  styleUrl: './recuperar.scss',
  templateUrl: './recuperar.html',
})
export class Recuperar {
  private readonly constructorFormulario = inject(FormBuilder);
  private readonly auth = inject(AuthPuerto);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly token = this.route.snapshot.queryParamMap.get('token');
  readonly esConfirmacion = signal(this.token !== null);

  readonly formularioSolicitar = this.constructorFormulario.group({
    correo: ['', [Validators.required, Validators.email]],
  });

  readonly formularioConfirmar = this.constructorFormulario.group({
    nuevaContrasena: ['', [Validators.required, Validators.minLength(8)]],
    confirmarContrasena: ['', Validators.required],
  });

  readonly enviando = signal(false);
  readonly mensajeError = signal<string | null>(null);
  readonly mensajeExito = signal<string | null>(null);

  solicitar(): void {
    if (this.formularioSolicitar.invalid) {
      return;
    }

    const { correo } = this.formularioSolicitar.getRawValue();
    this.enviando.set(true);
    this.mensajeError.set(null);
    this.mensajeExito.set(null);

    this.auth.solicitarRecuperacion(correo!).subscribe({
      next: () => {
        this.enviando.set(false);
        this.mensajeExito.set('Si el correo existe, recibirás un enlace de recuperacion.');
      },
      error: (respuesta) => {
        this.enviando.set(false);
        this.mensajeError.set(this.extraerError(respuesta));
      },
    });
  }

  confirmar(): void {
    if (this.formularioConfirmar.invalid || !this.token) {
      return;
    }

    const valores = this.formularioConfirmar.getRawValue();
    if (valores.nuevaContrasena !== valores.confirmarContrasena) {
      this.mensajeError.set('Las contrasenas no coinciden.');
      return;
    }

    this.enviando.set(true);
    this.mensajeError.set(null);
    this.mensajeExito.set(null);

    this.auth.confirmarRecuperacion(this.token, valores.nuevaContrasena!).subscribe({
      next: () => {
        this.enviando.set(false);
        this.mensajeExito.set('Contrasena actualizada. Redirigiendo al login...');
        setTimeout(() => this.router.navigateByUrl('/login'), 2000);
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