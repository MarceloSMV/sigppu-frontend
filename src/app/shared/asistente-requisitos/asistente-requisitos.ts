import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { OrientacionPuerto, PreguntaFrecuente } from '../../core/orientacion/orientacion.puerto';

interface Mensaje {
  autor: 'estudiante' | 'asistente';
  texto: string;
}

// Chatbot de requisitos para obtener la constancia de practicas preprofesionales (cambio #58). Las preguntas
// frecuentes se responden al instante con los datos de la base; las demas, con la IA.
@Component({
  imports: [FormsModule],
  selector: 'app-asistente-requisitos',
  templateUrl: './asistente-requisitos.html',
  styleUrl: './asistente-requisitos.css',
})
export class AsistenteRequisitos {
  private readonly orientacion = inject(OrientacionPuerto);
  private readonly conversacion = viewChild<ElementRef<HTMLElement>>('conversacion');

  readonly maximoCaracteres = 500;
  readonly abierto = signal(false);
  readonly frecuentes = signal<PreguntaFrecuente[]>([]);
  readonly mensajes = signal<Mensaje[]>([
    {
      autor: 'asistente',
      texto: 'Hola, soy el asistente de la Secretaría de la Escuela. Te oriento sobre los requisitos para obtener tu constancia de prácticas preprofesionales. Elige una pregunta o escribe la tuya.',
    },
  ]);
  readonly pensando = signal(false);
  pregunta = '';
  private cargado = false;

  alternar(): void {
    this.abierto.set(!this.abierto());
    if (this.abierto() && !this.cargado) {
      this.cargado = true;
      this.orientacion.obtener().subscribe({
        next: (o) => this.frecuentes.set(o.preguntasFrecuentes),
        error: () => {
          this.cargado = false;
          this.agregar('asistente', 'No pude cargar los requisitos. Intenta de nuevo en un momento.');
        },
      });
    }
  }

  elegir(frecuente: PreguntaFrecuente): void {
    this.agregar('estudiante', frecuente.pregunta);
    this.agregar('asistente', frecuente.respuesta);
  }

  enviar(): void {
    const pregunta = this.pregunta.trim();
    if (!pregunta || this.pensando()) {
      return;
    }

    this.pregunta = '';
    this.agregar('estudiante', pregunta);
    this.pensando.set(true);
    this.orientacion.preguntar(pregunta).subscribe({
      next: (r) => {
        this.pensando.set(false);
        this.agregar('asistente', r.respuesta);
      },
      error: (e: HttpErrorResponse) => {
        this.pensando.set(false);
        this.agregar('asistente', e.error?.detail ?? 'No pude responder ahora. Revisa las preguntas frecuentes o consulta en la Secretaría de la Escuela.');
      },
    });
  }

  private agregar(autor: Mensaje['autor'], texto: string): void {
    this.mensajes.update((m) => [...m, { autor, texto }]);
    setTimeout(() => {
      const caja = this.conversacion()?.nativeElement;
      caja?.scrollTo({ top: caja.scrollHeight, behavior: 'smooth' });
    });
  }
}
