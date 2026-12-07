import { EstadoExpediente, ExpedienteResumen } from '../../core/tramite/modelos';
import { VistaBandeja } from '../../shared/lista-expedientes/vista-bandeja';

export const RUTA_SECRETARIA = '/secretaria';

const en = (...estados: EstadoExpediente[]) => (e: ExpedienteResumen) => estados.includes(e.estado);

// Opciones de la bandeja de la Secretaria de la Escuela, en el orden del tramite (cambio #39). Las que esperan una
// accion suya resaltan su contador en el menu. Del servidor solo llegan Borradores que ya se presentaron alguna vez.
export const VISTAS_SECRETARIA: VistaBandeja[] = [
  {
    clave: 'recibidos',
    menu: 'Recibidos',
    titulo: 'Expedientes recibidos',
    descripcion: 'Enviados por los estudiantes. Verifica que estén completos y acéptalos o devuélvelos. Los más antiguos primero.',
    // Recibido solo queda en expedientes aceptados antes de que "Aceptar" derivara en el mismo paso.
    incluye: en('Presentado', 'Recibido'),
    accion: true,
    antiguosPrimero: true,
  },
  {
    clave: 'en-comision',
    menu: 'En la comisión',
    titulo: 'En la comisión',
    descripcion: 'Enviados al presidente: por asignar docente, en evaluación o en verificación del presidente.',
    incluye: en('Derivado', 'Asignado', 'EnVerificacionPresidente'),
  },
  {
    clave: 'por-notificar',
    menu: 'Por notificar observaciones',
    titulo: 'Observaciones por notificar',
    descripcion: 'La comisión verificó el informe con observaciones. Registra la devolución para notificar al estudiante.',
    incluye: (e) => e.estado === 'Observado' && e.devolucionPorNotificar,
    accion: true,
    antiguosPrimero: true,
  },
  {
    clave: 'en-subsanacion',
    menu: 'En subsanación',
    titulo: 'En subsanación',
    descripcion: 'Devolución notificada: el estudiante corrige su informe. Al reenviarlo vuelve directo al mismo docente.',
    incluye: (e) => e.estado === 'Observado' && !e.devolucionPorNotificar,
  },
  {
    clave: 'por-constancia',
    menu: 'Por entregar constancia',
    titulo: 'Constancias por entregar',
    descripcion:
      'Informe de aprobación firmado por el docente evaluador y el presidente. Cuando la escuela te entregue la constancia firmada, avisa al estudiante para que la recoja.',
    incluye: en('Aprobado'),
    accion: true,
    antiguosPrimero: true,
  },
  {
    clave: 'concluidos',
    menu: 'Concluidos',
    titulo: 'Concluidos',
    descripcion: 'Se avisó al estudiante que recoja su constancia. Del más reciente al más antiguo.',
    incluye: en('Concluido'),
  },
  {
    clave: 'devueltos',
    menu: 'Devueltos por incompleto',
    titulo: 'Devueltos por incompleto',
    descripcion: 'Devueltos al estudiante en la recepción; vuelven a "Recibidos" cuando los reenvía.',
    incluye: en('Borrador'),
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

// Expediente que espera una accion de la Secretaria (etiqueta "Requiere acción" en las listas).
export function requiereAccionSecretaria(e: ExpedienteResumen): boolean {
  return VISTAS_SECRETARIA.some((v) => v.accion && v.incluye(e));
}
