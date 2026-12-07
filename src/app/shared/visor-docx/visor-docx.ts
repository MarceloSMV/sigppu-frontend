import { Component, inject } from '@angular/core';
import { VisorArchivos } from '../../core/tramite/visor-archivos';
import { DocumentoDocx } from './documento-docx';

// Visor de Word emergente: muestra el .docx abierto desde la lista de archivos del expediente.
@Component({
  imports: [DocumentoDocx],
  selector: 'app-visor-docx',
  templateUrl: './visor-docx.html',
  styleUrl: './visor-docx.scss',
})
export class VisorDocx {
  protected readonly visor = inject(VisorArchivos);

  descargar(): void {
    const documento = this.visor.docxAbierto();
    if (documento) {
      this.visor.descargar(documento.contenido, documento.nombreArchivo);
    }
  }
}
