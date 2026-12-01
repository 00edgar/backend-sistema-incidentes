import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ErrorDeValidacion } from '../../src/models/errores.js';
import { esArticuloElegibleComoFuente, validarPuntuacion } from '../../src/models/reglas.js';

test('transiciones de estado de incidente validas e invalidas', { todo: true }, () => {});
test('solo articulos activos y verificados son elegibles como fuente', () => {
  assert.equal(esArticuloElegibleComoFuente({ estado: 'Activo', verificado: true }), true);
  assert.equal(esArticuloElegibleComoFuente({ estado: 'Activo', verificado: false }), false);
  assert.equal(esArticuloElegibleComoFuente({ estado: 'Inactivo', verificado: true }), false);
  assert.equal(esArticuloElegibleComoFuente(null), false);
});
test('la puntuacion de calificacion debe ser un entero entre 1 y 5', () => {
  for (const puntuacion of [1, 2, 3, 4, 5]) {
    assert.equal(validarPuntuacion(puntuacion), puntuacion);
  }
  for (const puntuacion of [0, 6, 2.5, '3', null]) {
    assert.throws(() => validarPuntuacion(puntuacion), ErrorDeValidacion);
  }
});
