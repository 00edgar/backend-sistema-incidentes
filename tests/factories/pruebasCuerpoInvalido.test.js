import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cargarConfiguracion } from '../../src/config/variablesEntorno.js';
import { crearAplicacion } from '../../src/factories/fabricaAplicacion.js';
import { crearServicios } from '../../src/factories/fabricaServicios.js';

let servidor;
let url;

before(() => {
  const configuracion = cargarConfiguracion({});
  const { servicios } = crearServicios(configuracion);
  servidor = crearAplicacion({ configuracion, servicios }).listen(0);
  url = `http://127.0.0.1:${servidor.address().port}/api`;
});

after(() => {
  servidor.close();
});

async function enviar(ruta, { metodo = 'POST', cuerpo } = {}) {
  const respuesta = await fetch(`${url}${ruta}`, {
    method: metodo,
    headers: { 'content-type': 'application/json' },
    body: cuerpo,
  });
  return { estado: respuesta.status, datos: await respuesta.json() };
}

test('un JSON mal formado responde 400 con el formato de error del sistema', async () => {
  const { estado, datos } = await enviar('/incidentes', { cuerpo: '{malo' });
  assert.equal(estado, 400);
  assert.equal(datos.error.codigo, 'VALIDACION_FALLIDA');
  assert.ok(datos.error.detalles.length > 0);
});

test('un incidente invalido responde 400 con un detalle por campo', async () => {
  const { estado, datos } = await enviar('/incidentes', { cuerpo: JSON.stringify({ titulo: 'x' }) });
  assert.equal(estado, 400);
  assert.deepEqual(datos.error.detalles.map((detalle) => detalle.campo), ['descripcion', 'idCategoria', 'prioridad', 'idUsuarioResponsable']);
});

test('un identificador no numerico responde 400', async () => {
  const { estado, datos } = await enviar('/incidentes/abc', { metodo: 'GET' });
  assert.equal(estado, 400);
  assert.equal(datos.error.detalles[0].campo, 'idIncidente');
});

test('una solicitud valida sin base de datos disponible responde 503', async () => {
  const cuerpo = JSON.stringify({ titulo: 'a', descripcion: 'b', idCategoria: 1, prioridad: 'Alta', idUsuarioResponsable: 1 });
  const { estado, datos } = await enviar('/incidentes', { cuerpo });
  assert.equal(estado, 503);
  assert.equal(datos.error.codigo, 'BASE_DE_DATOS_NO_DISPONIBLE');
});
