import { EstadoExpediente, ExpedienteResumen } from '../../core/tramite/modelos';
import { VistaBandeja } from '../../shared/lista-expedientes/vista-bandeja';

export const RUTA_PRESIDENTE = '/presidente';

const en = (...estados: EstadoExpediente[]) => (e: ExpedienteResumen) => estados.includes(e.estado);

// Opciones de la bandeja del presidente de la comision, en el orden del tramite (cambio #39). "Por asignar" y
// "Por verificar" esperan una accion suya. Del servidor no llegan Borradores.
export const VISTAS_PRESIDENTE: VistaBandeja[] = [
  {
    clave: 'por-asignar',
    menu: 'Por asignar',
    titulo: 'Por asignar docente',
    descripcion: 'Recibidos de la Secretaría. Elige al docente evaluador (los reiterativos vuelven a su docente). Los más antiguos primero.',
    incluye: en('Derivado'),
    accion: true,
    antiguosPrimero: true,
  },
  {
    clave: 'en-evaluacion',
    menu: 'En evaluación',
    titulo: 'En evaluación',
    descripcion: 'El docente evaluador está revisando el informe.',
    incluye: en('Asignado'),
  },
  {
    clave: 'por-verificar',
    menu: 'Por verificar',
    titulo: 'Por verificar',
    descripcion: 'El docente emitió su informe de evaluación. Verifícalo: devuélvelo al docente o confírmalo (con doble firma si aprueba).',
    incluye: en('EnVerificacionPresidente'),
    accion: true,
    antiguosPrimero: true,
  },
  {
    clave: 'entregados',
    menu: 'Entregados',
    titulo: 'Entregados a la Secretaría',
    descripcion: 'Verificados por la comisión: observados (la Secretaría notifica al estudiante) o aprobados y concluidos.',
    incluye: en('Observado', 'Aprobado', 'Concluido'),
  },
  {
    clave: 'todos',
    menu: 'Todos',
    titulo: 'Todos los expedientes',
    descripcion: 'Del más reciente al más antiguo, de 15 en 15.',
    incluye: () => true,
    todos: true,
  },
];

export function requiereAccionPresidente(e: ExpedienteResumen): boolean {
  return VISTAS_PRESIDENTE.some((v) => v.accion && v.incluye(e));
}
