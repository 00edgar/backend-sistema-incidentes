/**
 * Regla de negocio: la calificacion de utilidad es un entero entre 1 y 5.
 *
 * Responsable: Dev2 | Historia ClickUp: 2.6.2 | RF08
 *
 * TODO: Implementar validarPuntuacion y lanzar ErrorDeValidacion si no cumple.
 */

import { ErrorDeValidacion } from '../errores/errorDeValidacion.js';

export const PUNTUACION_MINIMA = 1;
export const PUNTUACION_MAXIMA = 5;

export function validarPuntuacion(puntuacion) {
  if (!Number.isInteger(puntuacion) || puntuacion < PUNTUACION_MINIMA || puntuacion > PUNTUACION_MAXIMA) {
    throw new ErrorDeValidacion('puntuacion debe ser un numero entero entre 1 y 5.');
  }
  return puntuacion;
}
