import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { crearServidorEmbeddingsLocal } from '../../src/commands/proveedorModeloLocal/servidorEmbeddingsLocal.js';

let servidor;
let urlBase;

before(async () => {
  servidor = crearServidorEmbeddingsLocal();
  await new Promise((resolver) => servidor.listen(0, '127.0.0.1', resolver));
  urlBase = `http://127.0.0.1:${servidor.address().port}`;
});

after(() => new Promise((resolver) => servidor.close(resolver)));

const CONTEXTO = 'Incidente:\nequipo lento\n\nArticulos de conocimiento:\nArticulo 1: Lentitud\nProblema: p1\nSolucion: reiniciar servicio\n\nArticulo 2: Disco\nProblema: p2\nSolucion: liberar espacio';

function generar(contenidoUsuario) {
  return fetch(`${urlBase}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'm', messages: [{ role: 'system', content: 's' }, { role: 'user', content: contenidoUsuario }] }),
  });
}

test('la generacion responde con solucion y pasos tomados de los articulos', async () => {
  const respuesta = await generar(CONTEXTO);
  assert.equal(respuesta.status, 200);
  const datos = await respuesta.json();
  const contenido = JSON.parse(datos.choices[0].message.content);
  assert.deepEqual(contenido.pasos, ['reiniciar servicio', 'liberar espacio']);
  assert.match(contenido.solucionSugerida, /Lentitud/);
});

test('los modos de control producen salidas distintas', async () => {
  const bloque = (await (await generar(`${CONTEXTO} [modo:bloque]`)).json()).choices[0].message.content;
  assert.match(bloque, /^```json/);
  const vacio = (await (await generar(`${CONTEXTO} [modo:vacio]`)).json()).choices[0].message.content;
  assert.equal(vacio, '');
  const sinPasos = JSON.parse((await (await generar(`${CONTEXTO} [modo:sinPasos]`)).json()).choices[0].message.content);
  assert.deepEqual(sinPasos.pasos, []);
  assert.equal((await generar(`${CONTEXTO} [modo:error500]`)).status, 500);
  await assert.rejects(generar(`${CONTEXTO} [modo:cierre]`));
});

test('la salud informa cuantas llamadas de generacion se atendieron', async () => {
  const antes = (await (await fetch(`${urlBase}/salud`)).json()).llamadasGeneracion;
  await generar(CONTEXTO);
  const despues = (await (await fetch(`${urlBase}/salud`)).json()).llamadasGeneracion;
  assert.equal(despues, antes + 1);
});

test('una solicitud sin mensajes o con cuerpo invalido responde 400', async () => {
  const sinMensajes = await fetch(`${urlBase}/v1/chat/completions`, { method: 'POST', body: JSON.stringify({ messages: [] }) });
  assert.equal(sinMensajes.status, 400);
  const invalido = await fetch(`${urlBase}/v1/chat/completions`, { method: 'POST', body: 'no json' });
  assert.equal(invalido.status, 400);
});
