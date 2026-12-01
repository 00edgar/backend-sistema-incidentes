/**
 * Pruebas unitarias de las reglas de dominio. Se marcan como pendientes hasta que se implementen.
 *
 * Responsable: Dev3 | Historia ClickUp: 1.9.2 / 1.10.2 | RF01, RF02
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ErrorDeValidacion } from '../src/dominio/errores/errorDeValidacion.js';
import { validarPuntuacion } from '../src/dominio/reglas/reglaPuntuacionCalificacion.js';

test('transiciones de estado de incidente validas e invalidas', { todo: true }, () => {});
test('solo articulos activos y verificados son elegibles como fuente', { todo: true }, () => {});
test('la puntuacion de calificacion debe ser un entero entre 1 y 5', () => {
  for (const puntuacion of [1, 2, 3, 4, 5]) {
    assert.equal(validarPuntuacion(puntuacion), puntuacion);
  }
  for (const puntuacion of [0, 6, 2.5, '3', null]) {
    assert.throws(() => validarPuntuacion(puntuacion), ErrorDeValidacion);
  }
});
