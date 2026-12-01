export const ESTADOS_INCIDENTE = Object.freeze({
  ABIERTO: 'Abierto',
  EN_PROGRESO: 'En progreso',
  RESUELTO: 'Resuelto',
  CERRADO: 'Cerrado',
});

export const LISTA_ESTADOS_INCIDENTE = Object.freeze(Object.values(ESTADOS_INCIDENTE));

export const PRIORIDADES_INCIDENTE = Object.freeze({
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
  CRITICA: 'Critica',
});

export const LISTA_PRIORIDADES_INCIDENTE = Object.freeze(Object.values(PRIORIDADES_INCIDENTE));

export const ESTADOS_ARTICULO = Object.freeze({
  ACTIVO: 'Activo',
  INACTIVO: 'Inactivo',
});

export const LISTA_ESTADOS_ARTICULO = Object.freeze(Object.values(ESTADOS_ARTICULO));

export const ESTADOS_CONSULTA_ASISTENTE = Object.freeze({
  PENDIENTE: 'Pendiente',
  RESPONDIDA: 'Respondida',
  SIN_RESULTADOS: 'Sin resultados',
  ERROR: 'Error',
});

export const LISTA_ESTADOS_CONSULTA_ASISTENTE = Object.freeze(Object.values(ESTADOS_CONSULTA_ASISTENTE));

export const MODOS_INDEXACION = Object.freeze({
  TODOS: 'indexarTodos',
  UNO_O_VARIOS: 'indexarSeleccionados',
  ELIMINAR: 'eliminarDelIndice',
});

export const LISTA_MODOS_INDEXACION = Object.freeze(Object.values(MODOS_INDEXACION));

export const MAXIMO_IDS_POR_SOLICITUD_INDEXACION = 500;

export const PUNTUACION_MINIMA = 1;

export const PUNTUACION_MAXIMA = 5;
