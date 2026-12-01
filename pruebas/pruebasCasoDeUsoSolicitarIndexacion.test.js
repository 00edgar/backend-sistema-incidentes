import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CasoDeUsoSolicitarIndexacionArticulos } from '../src/aplicacion/casosDeUso/articulos/casoDeUsoSolicitarIndexacionArticulos.js';
import { ErrorDeValidacion } from '../src/dominio/errores/errorDeValidacion.js';

function crearCasoDeUso() {
  const solicitudes = [];
  const indexadorArticulos = {
    solicitarIndexacion: async (solicitud) => {
      solicitudes.push(solicitud);
      return { indexados: 1, actualizados: 0, eliminados: 0 };
    },
  };
  return { casoDeUso: new CasoDeUsoSolicitarIndexacionArticulos({ indexadorArticulos }), solicitudes };
}

test('indexarTodos no envia ids aunque lleguen', async () => {
  const { casoDeUso, solicitudes } = crearCasoDeUso();
  const resultado = await casoDeUso.ejecutar({ modo: 'indexarTodos', idsArticulos: [1, 2] });
  assert.deepEqual(solicitudes, [{ modo: 'indexarTodos', idsArticulos: [] }]);
  assert.deepEqual(resultado, { indexados: 1, actualizados: 0, eliminados: 0 });
});

test('indexarSeleccionados y eliminarDelIndice envian los ids sin repetir', async () => {
  const { casoDeUso, solicitudes } = crearCasoDeUso();
  await casoDeUso.ejecutar({ modo: 'indexarSeleccionados', idsArticulos: [3, 3, 1] });
  await casoDeUso.ejecutar({ modo: 'eliminarDelIndice', idsArticulos: [5] });
  assert.deepEqual(solicitudes, [
    { modo: 'indexarSeleccionados', idsArticulos: [3, 1] },
    { modo: 'eliminarDelIndice', idsArticulos: [5] },
  ]);
});

test('rechaza modos desconocidos, ids faltantes y exceso de ids sin llamar a n8n', async () => {
  const { casoDeUso, solicitudes } = crearCasoDeUso();
  await assert.rejects(casoDeUso.ejecutar({ modo: 'borrarTodo' }), ErrorDeValidacion);
  await assert.rejects(casoDeUso.ejecutar({ modo: 'indexarSeleccionados' }), ErrorDeValidacion);
  await assert.rejects(casoDeUso.ejecutar({ modo: 'eliminarDelIndice', idsArticulos: [] }), ErrorDeValidacion);
  const demasiadosIds = Array.from({ length: 501 }, (_, indice) => indice + 1);
  await assert.rejects(casoDeUso.ejecutar({ modo: 'indexarSeleccionados', idsArticulos: demasiadosIds }), ErrorDeValidacion);
  assert.equal(solicitudes.length, 0);
});
