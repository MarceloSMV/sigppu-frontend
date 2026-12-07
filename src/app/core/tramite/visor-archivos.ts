import { Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';

export interface DocumentoEnVisor {
  titulo: string;
  nombreArchivo: string;
  contenido: Blob;
}

// Los archivos se piden con el token (la API verifica el acceso, RN-15) y se abren desde memoria:
// los PDF en una pestana nueva (visor del navegador); el .docx se muestra en el visor Word de la pagina
// (componente VisorDocx con docx-preview) o se descarga para abrirlo en Word.
@Injectable({ providedIn: 'root' })
export class VisorArchivos {
  readonly docxAbierto = signal<DocumentoEnVisor | null>(null);
  readonly cargandoDocx = signal(false);

  abrir(archivo$: Observable<Blob>, nombre: string, alFallar: (mensaje: string) => void): void {
    const esPdf = nombre.toLowerCase().endsWith('.pdf');
    // La pestana se abre en el mismo clic para que el navegador no la bloquee como ventana emergente.
    const pestana = esPdf ? window.open('', '_blank') : null;

    archivo$.subscribe({
      next: (blob) => {
        if (pestana) {
          const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
          pestana.location.href = url;
          setTimeout(() => URL.revokeObjectURL(url), 60_000);
        } else {
          this.descargar(blob, nombre);
        }
      },
      error: () => {
        pestana?.close();
        alFallar('No se pudo abrir el archivo.');
      },
    });
  }

  verDocx(archivo$: Observable<Blob>, titulo: string, nombreArchivo: string, alFallar: (mensaje: string) => void): void {
    this.cargandoDocx.set(true);
    archivo$.subscribe({
      next: (contenido) => {
        this.cargandoDocx.set(false);
        this.docxAbierto.set({ titulo, nombreArchivo, contenido });
      },
      error: () => {
        this.cargandoDocx.set(false);
        alFallar('No se pudo abrir el informe.');
      },
    });
  }

  descargarDe(archivo$: Observable<Blob>, nombre: string, alFallar: (mensaje: string) => void): void {
    archivo$.subscribe({
      next: (blob) => this.descargar(blob, nombre),
      error: () => alFallar('No se pudo descargar el archivo.'),
    });
  }

  cerrarDocx(): void {
    this.docxAbierto.set(null);
  }

  descargar(blob: Blob, nombre: string): void {
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
