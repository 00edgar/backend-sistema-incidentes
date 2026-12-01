import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ErrorDeValidacion } from '../../src/models/errores.js';
import { esArticuloElegibleComoFuente, esTransicionPermitida, validarPuntuacion } from '../../src/models/reglas.js';

test('transiciones de estado de incidente validas e invalidas', () => {
  const permitidas = [['Abierto', 'En progreso'], ['En progreso', 'Resuelto'], ['En progreso', 'Abierto'], ['Resuelto', 'Cerrado'], ['Resuelto', 'En progreso']];
  for (const [desde, hacia] of permitidas) assert.equal(esTransicionPermitida(desde, hacia), true, `${desde} -> ${hacia}`);
  const prohibidas = [['Abierto', 'Resuelto'], ['Abierto', 'Cerrado'], ['Abierto', 'Abierto'], ['Cerrado', 'Abierto'], ['Cerrado', 'En progreso'], ['Resuelto', 'Abierto'], ['Inexistente', 'Abierto']];
  for (const [desde, hacia] of prohibidas) assert.equal(esTransicionPermitida(desde, hacia), false, `${desde} -> ${hacia}`);
});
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
