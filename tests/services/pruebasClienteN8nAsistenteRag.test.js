import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import { ErrorServicioExterno } from '../../src/models/errores.js';
import { ClienteN8nAsistenteRag } from '../../src/services/clienteN8nAsistenteRag.js';

let servidor;
let respuestaActual;
let url;

before(async () => {
  servidor = http.createServer((req, res) => {
    req.resume();
    req.on('end', () => {
      res.writeHead(respuestaActual.codigo, { 'content-type': 'application/json' });
      res.end(typeof respuestaActual.cuerpo === 'string' ? respuestaActual.cuerpo : JSON.stringify(respuestaActual.cuerpo));
    });
  });
  await new Promise((resolver) => servidor.listen(0, '127.0.0.1', resolver));
  url = `http://127.0.0.1:${servidor.address().port}/`;
});

after(() => new Promise((resolver) => servidor.close(resolver)));

const solicitud = { idConsulta: 1, idIncidente: 1, descripcion: 'equipo lento', umbralSimilitud: 0.6, limiteResultados: 5 };

function crearCliente(urlWebhookAsistenteRag = url) {
  return new ClienteN8nAsistenteRag({ configuracionN8n: { urlWebhookAsistenteRag, tokenSecreto: 't', timeoutMilisegundos: 500 } });
}

test('rechaza si la direccion del flujo no esta configurada', async () => {
  await assert.rejects(() => crearCliente('').solicitarOrientacion(solicitud), ErrorServicioExterno);
});

test('normaliza una respuesta valida y descarta campos extra de las fuentes', async () => {
  respuestaActual = {
    codigo: 200,
    cuerpo: { estado: 'Respondida', solucionSugerida: ' Reiniciar ', pasos: [' Paso uno '], fuentes: [{ idArticulo: 3, titulo: 'A', similitud: 0.9 }] },
  };
  assert.deepEqual(await crearCliente().solicitarOrientacion(solicitud), {
    estado: 'Respondida',
    solucionSugerida: 'Reiniciar',
    pasos: ['Paso uno'],
    fuentes: [{ idArticulo: 3, similitud: 0.9 }],
  });
});

test('acepta la respuesta Sin resultados', async () => {
  respuestaActual = { codigo: 200, cuerpo: { estado: 'Sin resultados', mensaje: 'No hay informacion suficiente' } };
  assert.equal((await crearCliente().solicitarOrientacion(solicitud)).estado, 'Sin resultados');
});

test('rechaza respuestas con similitud fuera de rango, sin pasos o que no son JSON', async () => {
  respuestaActual = { codigo: 200, cuerpo: { estado: 'Respondida', solucionSugerida: 'x', pasos: ['a'], fuentes: [{ idArticulo: 1, similitud: 1.5 }] } };
  await assert.rejects(() => crearCliente().solicitarOrientacion(solicitud), ErrorServicioExterno);
  respuestaActual = { codigo: 200, cuerpo: { estado: 'Respondida', solucionSugerida: 'x', pasos: [], fuentes: [] } };
  await assert.rejects(() => crearCliente().solicitarOrientacion(solicitud), ErrorServicioExterno);
  respuestaActual = { codigo: 200, cuerpo: 'no es json' };
  await assert.rejects(() => crearCliente().solicitarOrientacion(solicitud), ErrorServicioExterno);
});

test('convierte un codigo de error del flujo en un error de servicio externo con su mensaje', async () => {
  respuestaActual = { codigo: 401, cuerpo: { estado: 'Error', mensaje: 'Token no autorizado' } };
  await assert.rejects(() => crearCliente().solicitarOrientacion(solicitud), (error) => error instanceof ErrorServicioExterno && error.message === 'Token no autorizado');
});
