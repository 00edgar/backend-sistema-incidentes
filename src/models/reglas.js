import {
  ESTADOS_ARTICULO, ESTADOS_INCIDENTE, PUNTUACION_MAXIMA, PUNTUACION_MINIMA,
} from './constantes.js';
import { ErrorDeValidacion } from './errores.js';

export function validarPuntuacion(puntuacion) {
  if (!Number.isInteger(puntuacion) || puntuacion < PUNTUACION_MINIMA || puntuacion > PUNTUACION_MAXIMA) {
    throw new ErrorDeValidacion('puntuacion debe ser un numero entero entre 1 y 5.');
  }
  return puntuacion;
}

export const TRANSICIONES_PERMITIDAS = Object.freeze({
  [ESTADOS_INCIDENTE.ABIERTO]: [ESTADOS_INCIDENTE.EN_PROGRESO],
  [ESTADOS_INCIDENTE.EN_PROGRESO]: [ESTADOS_INCIDENTE.ABIERTO, ESTADOS_INCIDENTE.RESUELTO],
  [ESTADOS_INCIDENTE.RESUELTO]: [ESTADOS_INCIDENTE.EN_PROGRESO, ESTADOS_INCIDENTE.CERRADO],
  [ESTADOS_INCIDENTE.CERRADO]: [],
});

export function esTransicionPermitida(estadoActual, estadoNuevo) {
  return (TRANSICIONES_PERMITIDAS[estadoActual] ?? []).includes(estadoNuevo);
}

export function esArticuloElegibleComoFuente(articulo) {
  return articulo?.estado === ESTADOS_ARTICULO.ACTIVO && articulo?.verificado === true;
}
