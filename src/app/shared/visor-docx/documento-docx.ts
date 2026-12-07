import { Component, DestroyRef, ElementRef, effect, inject, input, signal, viewChild } from '@angular/core';

// Dibuja un .docx dentro de la pagina con docx-preview (paginas, fuentes, tablas y comentarios de Word). Es solo
// lectura: el archivo original no se modifica. Lo usan el visor emergente y el panel de informe del docente.
@Component({
  selector: 'app-documento-docx',
  template: `
    @if (error()) {
      <div class="alert alert-warning m-3">{{ error() }}</div>
    }
    <div #contenedor></div>
  `,
})
export class DocumentoDocx {
  readonly contenido = input<Blob | null>(null);
  // Reduce la pagina para que quepa en el ancho disponible (panel angosto); nunca la agranda.
  readonly ajustarAncho = input(false);
  private readonly contenedor = viewChild.required<ElementRef<HTMLDivElement>>('contenedor');
  protected readonly error = signal<string | null>(null);

  constructor() {
    // Reajusta la escala cuando cambia el ancho del panel (plegar el otro panel, cambiar el tamano de la ventana).
    const observador = new ResizeObserver(() => this.ajustar());
    observador.observe(inject(ElementRef<HTMLElement>).nativeElement);
    inject(DestroyRef).onDestroy(() => observador.disconnect());

    effect(async () => {
      const contenido = this.contenido();
      const destino = this.contenedor().nativeElement;
      destino.innerHTML = '';
      if (!contenido) {
        return;
      }

      this.error.set(null);
      try {
        const { renderAsync } = await import('docx-preview');
        await renderAsync(contenido, destino, undefined, {
          className: 'docx',
          inWrapper: true,
          breakPages: true,
          renderComments: true,
          experimental: true,
        });
        this.ajustar();
      } catch {
        this.error.set('No se pudo mostrar el documento. Descárgalo para abrirlo en Word.');
      }
    });
  }

  private ajustar(): void {
    const envoltura = this.contenedor().nativeElement.querySelector<HTMLElement>('.docx-wrapper');
    if (!envoltura) {
      return;
    }
    envoltura.style.removeProperty('zoom');
    if (!this.ajustarAncho()) {
      return;
    }
    const disponible = this.contenedor().nativeElement.clientWidth;
    const necesario = envoltura.scrollWidth;
    if (disponible > 0 && necesario > disponible) {
      envoltura.style.setProperty('zoom', (disponible / necesario).toFixed(3));
    }
  }

  // Lleva la vista al primer titulo que empieza con alguno de los textos (sin tildes ni mayusculas) y lo resalta.
  // Prefiere los parrafos con estilo de titulo, para no caer en la linea del indice. Devuelve si lo encontro.
  irA(textos: string[]): boolean {
    const buscados = textos.map(normalizar).filter((t) => t.length > 0);
    const parrafos = Array.from(this.contenedor().nativeElement.querySelectorAll<HTMLElement>('p'));
    const coincide = (p: HTMLElement) => {
      const texto = normalizar(p.textContent ?? '');
      return buscados.some((b) => texto.startsWith(b) && !/[a-z0-9]/.test(texto.charAt(b.length)));
    };
    const destino =
      parrafos.find((p) => /heading/i.test(p.className) && coincide(p)) ?? parrafos.find((p) => coincide(p));
    if (!destino) {
      return false;
    }

    destino.scrollIntoView({ behavior: 'smooth', block: 'start' });
    destino.classList.add('docx-resaltado');
    setTimeout(() => destino.classList.remove('docx-resaltado'), 2000);
    return true;
  }
}

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
