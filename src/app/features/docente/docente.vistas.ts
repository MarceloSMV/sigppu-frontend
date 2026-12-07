import { EstadoExpediente, ExpedienteResumen } from '../../core/tramite/modelos';
import { VistaBandeja } from '../../shared/lista-expedientes/vista-bandeja';

export const RUTA_DOCENTE = '/docente';

const en = (...estados: EstadoExpediente[]) => (e: ExpedienteResumen) => estados.includes(e.estado);

// Opciones de la bandeja del docente evaluador, en el orden del tramite (cambio #44). Del servidor solo llegan los
// expedientes que tiene o tuvo asignados (RN-15). "Por evaluar" espera una accion suya.
export const VISTAS_DOCENTE: VistaBandeja[] = [
  {
    clave: 'por-evaluar',
    menu: 'Por evaluar',
    titulo: 'Por evaluar',
    descripcion:
      'Asignados a ti, incluidos los que el presidente te devolvió y las versiones corregidas. Abre uno para leer el informe y evaluarlo a la vez. Los más antiguos primero.',
    incluye: en('Asignado'),
    accion: true,
    antiguosPrimero: true,
  },
  {
    clave: 'entregados',
    menu: 'Entregados',
    titulo: 'Entregados al presidente',
    descripcion: 'Emitiste tu evaluación (con observaciones o con tu informe de aprobación firmado); el presidente la está verificando.',
    incluye: en('EnVerificacionPresidente'),
  },
  {
    clave: 'en-correccion',
    menu: 'En corrección',
    titulo: 'En corrección del estudiante',
    descripcion: 'La comisión los observó. Cuando el estudiante entregue la versión corregida, vuelven a "Por evaluar".',
    incluye: en('Observado'),
  },
  {
    clave: 'finalizados',
    menu: 'Finalizados',
    titulo: 'Finalizados',
    descripcion: 'Tu informe de aprobación ya fue firmado por el presidente, o ya se avisó al estudiante que recoja su constancia.',
    incluye: en('Aprobado', 'Concluido'),
  },
  {
    clave: 'todos',
    menu: 'Todos',
    titulo: 'Todos mis expedientes',
    descripcion: 'Del más reciente al más antiguo, de 15 en 15.',
    incluye: () => true,
    todos: true,
  },
];
