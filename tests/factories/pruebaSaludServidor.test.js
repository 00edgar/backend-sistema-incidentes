import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cargarConfiguracion } from '../../src/config/variablesEntorno.js';
import { crearServicios } from '../../src/factories/fabricaServicios.js';
import { crearAplicacion } from '../../src/factories/fabricaAplicacion.js';

test('GET /api/salud responde ok', async () => {
  const configuracion = cargarConfiguracion({});
  const { servicios } = crearServicios(configuracion);
  const aplicacion = crearAplicacion({ configuracion, servicios });
  const servidor = aplicacion.listen(0);
  try {
    const { port } = servidor.address();
    const respuesta = await fetch(`http://127.0.0.1:${port}/api/salud`);
    assert.equal(respuesta.status, 200);
    assert.equal((await respuesta.json()).estado, 'ok');
  } finally {
    servidor.close();
  }
});

test('una ruta inexistente responde 404 con el formato de error', async () => {
  const configuracion = cargarConfiguracion({});
  const { servicios } = crearServicios(configuracion);
  const aplicacion = crearAplicacion({ configuracion, servicios });
  const servidor = aplicacion.listen(0);
  try {
    const { port } = servidor.address();
    const respuesta = await fetch(`http://127.0.0.1:${port}/api/ruta-inexistente`);
    assert.equal(respuesta.status, 404);
    assert.equal((await respuesta.json()).error.codigo, 'RUTA_NO_ENCONTRADA');
  } finally {
    servidor.close();
  }
});
