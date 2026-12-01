import assert from 'node:assert/strict';
import http from 'node:http';
import { after, test } from 'node:test';
import { crearAplicacion } from '../src/aplicacion.js';
import { construirContenedorDependencias } from '../src/configuracion/contenedorDependencias.js';
import { cargarConfiguracion } from '../src/configuracion/variablesEntorno.js';

const solicitudesAlFlujo = [];
const servidorN8nFalso = http.createServer((req, res) => {
  let texto = '';
  req.on('data', (fragmento) => { texto += fragmento; });
  req.on('end', () => {
    solicitudesAlFlujo.push(JSON.parse(texto));
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ indexados: 3, actualizados: 1, eliminados: 2 }));
  });
});
await new Promise((resolver) => servidorN8nFalso.listen(0, '127.0.0.1', resolver));

function levantarBackend(urlWebhookIndexacion) {
  const configuracion = cargarConfiguracion({ N8N_URL_WEBHOOK_INDEXACION: urlWebhookIndexacion, N8N_TOKEN_SECRETO: 'secreto', N8N_TIMEOUT_MILISEGUNDOS: '1000' });
  const { controladores } = construirContenedorDependencias(configuracion);
  const servidor = crearAplicacion({ configuracion, controladores }).listen(0);
  return { servidor, url: `http://127.0.0.1:${servidor.address().port}/api/articulos/indexacion` };
}

const backend = levantarBackend(`http://127.0.0.1:${servidorN8nFalso.address().port}/webhook/indexacion-articulos`);
after(() => {
  backend.servidor.close();
  servidorN8nFalso.close();
});

function publicar(cuerpo, url = backend.url) {
  return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
}

test('POST /api/articulos/indexacion responde 200 con los conteos del flujo', async () => {
  solicitudesAlFlujo.length = 0;
  const respuesta = await publicar({ modo: 'indexarSeleccionados', idsArticulos: [4, 5] });
  assert.equal(respuesta.status, 200);
  assert.deepEqual(await respuesta.json(), { indexados: 3, actualizados: 1, eliminados: 2 });
  assert.deepEqual(solicitudesAlFlujo, [{ modo: 'indexarSeleccionados', idsArticulos: [4, 5] }]);
});

test('indexarTodos no necesita ids', async () => {
  solicitudesAlFlujo.length = 0;
  const respuesta = await publicar({ modo: 'indexarTodos' });
  assert.equal(respuesta.status, 200);
  assert.deepEqual(solicitudesAlFlujo, [{ modo: 'indexarTodos', idsArticulos: [] }]);
});

test('las solicitudes invalidas responden 400 con detalles y no llegan a n8n', async () => {
  solicitudesAlFlujo.length = 0;
  const casosInvalidos = [
    {},
    { modo: 'borrarTodo' },
    { modo: 'indexarSeleccionados' },
    { modo: 'eliminarDelIndice', idsArticulos: [] },
    { modo: 'indexarSeleccionados', idsArticulos: ['x'] },
    { modo: 'indexarSeleccionados', idsArticulos: [-1] },
  ];
  for (const cuerpo of casosInvalidos) {
    const respuesta = await publicar(cuerpo);
    assert.equal(respuesta.status, 400, JSON.stringify(cuerpo));
    const datos = await respuesta.json();
    assert.equal(datos.error.codigo, 'VALIDACION_FALLIDA');
    assert.ok(datos.error.detalles.length > 0);
  }
  assert.equal(solicitudesAlFlujo.length, 0);
});

test('si n8n no esta disponible responde 502 con un mensaje controlado', async () => {
  const sinN8n = levantarBackend('http://127.0.0.1:9/webhook/indexacion-articulos');
  try {
    const respuesta = await publicar({ modo: 'indexarTodos' }, sinN8n.url);
    assert.equal(respuesta.status, 502);
    const datos = await respuesta.json();
    assert.equal(datos.error.codigo, 'SERVICIO_EXTERNO');
    assert.doesNotMatch(JSON.stringify(datos), /secreto/);
  } finally {
    sinN8n.servidor.close();
  }
});
