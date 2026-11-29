export const MODOS_INDEXACION = Object.freeze({
  TODOS: 'indexarTodos',
  UNO_O_VARIOS: 'indexarSeleccionados',
  ELIMINAR: 'eliminarDelIndice',
});

export const LISTA_MODOS_INDEXACION = Object.freeze(Object.values(MODOS_INDEXACION));

export const MAXIMO_IDS_POR_SOLICITUD_INDEXACION = 500;
