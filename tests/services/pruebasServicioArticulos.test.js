import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ServicioArticulos } from '../../src/services/servicioArticulos.js';
import { ErrorDeValidacion } from '../../src/models/errores.js';

function crearServicio() {
  const solicitudes = [];
  const indexadorArticulos = {
    solicitarIndexacion: async (solicitud) => {
      solicitudes.push(solicitud);
      return { indexados: 1, actualizados: 0, eliminados: 0 };
    },
  };
  return { servicio: new ServicioArticulos({ indexadorArticulos }), solicitudes };
}

test('indexarTodos no envia ids aunque lleguen', async () => {
  const { servicio, solicitudes } = crearServicio();
  const resultado = await servicio.solicitarIndexacion({ modo: 'indexarTodos', idsArticulos: [1, 2] });
  assert.deepEqual(solicitudes, [{ modo: 'indexarTodos', idsArticulos: [] }]);
  assert.deepEqual(resultado, { indexados: 1, actualizados: 0, eliminados: 0 });
});

test('indexarSeleccionados y eliminarDelIndice envian los ids sin repetir', async () => {
  const { servicio, solicitudes } = crearServicio();
  await servicio.solicitarIndexacion({ modo: 'indexarSeleccionados', idsArticulos: [3, 3, 1] });
  await servicio.solicitarIndexacion({ modo: 'eliminarDelIndice', idsArticulos: [5] });
  assert.deepEqual(solicitudes, [
    { modo: 'indexarSeleccionados', idsArticulos: [3, 1] },
    { modo: 'eliminarDelIndice', idsArticulos: [5] },
  ]);
});

test('rechaza modos desconocidos, ids faltantes y exceso de ids sin llamar a n8n', async () => {
  const { servicio, solicitudes } = crearServicio();
  await assert.rejects(servicio.solicitarIndexacion({ modo: 'borrarTodo' }), ErrorDeValidacion);
  await assert.rejects(servicio.solicitarIndexacion({ modo: 'indexarSeleccionados' }), ErrorDeValidacion);
  await assert.rejects(servicio.solicitarIndexacion({ modo: 'eliminarDelIndice', idsArticulos: [] }), ErrorDeValidacion);
  const demasiadosIds = Array.from({ length: 501 }, (_, indice) => indice + 1);
  await assert.rejects(servicio.solicitarIndexacion({ modo: 'indexarSeleccionados', idsArticulos: demasiadosIds }), ErrorDeValidacion);
  assert.equal(solicitudes.length, 0);
});
