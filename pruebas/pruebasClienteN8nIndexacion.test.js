import assert from 'node:assert/strict';
import http from 'node:http';
import { after, test } from 'node:test';
import { ClienteN8nIndexacion } from '../src/adaptadores/salida/orquestadorN8n/clienteN8nIndexacion.js';
import { ErrorServicioExterno } from '../src/dominio/errores/errorServicioExterno.js';

const solicitudesRecibidas = [];
let comportamiento = () => ({ codigo: 200, cuerpo: { indexados: 2, actualizados: 1, eliminados: 0 } });

const servidor = http.createServer((req, res) => {
  let texto = '';
  req.on('data', (fragmento) => { texto += fragmento; });
  req.on('end', () => {
    solicitudesRecibidas.push({ metodo: req.method, cabeceras: req.headers, cuerpo: texto ? JSON.parse(texto) : null });
    const { codigo, cuerpo, retrasoMilisegundos = 0, textoCrudo } = comportamiento();
    setTimeout(() => {
      res.writeHead(codigo, { 'content-type': 'application/json' });
      res.end(textoCrudo ?? JSON.stringify(cuerpo));
    }, retrasoMilisegundos);
  });
});
await new Promise((resolver) => servidor.listen(0, '127.0.0.1', resolver));
const urlWebhookIndexacion = `http://127.0.0.1:${servidor.address().port}/webhook/indexacion-articulos`;
after(() => servidor.close());

function crearCliente(sobrescritura = {}) {
  return new ClienteN8nIndexacion({
    configuracionN8n: { urlWebhookIndexacion, tokenSecreto: 'secreto-de-prueba', timeoutMilisegundos: 2000, ...sobrescritura },
  });
}

test('envia POST JSON con el token y devuelve los conteos del flujo', async () => {
  solicitudesRecibidas.length = 0;
  comportamiento = () => ({ codigo: 200, cuerpo: { indexados: 2, actualizados: 1, eliminados: 0, extra: 'ignorado' } });
  const resultado = await crearCliente().solicitarIndexacion({ modo: 'indexarSeleccionados', idsArticulos: [1, 2, 3] });
  assert.deepEqual(resultado, { indexados: 2, actualizados: 1, eliminados: 0 });
  assert.equal(solicitudesRecibidas.length, 1);
  assert.equal(solicitudesRecibidas[0].metodo, 'POST');
  assert.equal(solicitudesRecibidas[0].cabeceras['x-token-secreto'], 'secreto-de-prueba');
  assert.deepEqual(solicitudesRecibidas[0].cuerpo, { modo: 'indexarSeleccionados', idsArticulos: [1, 2, 3] });
});

test('convierte una respuesta de error de n8n en ErrorServicioExterno con el mensaje del flujo', async () => {
  comportamiento = () => ({ codigo: 502, cuerpo: { estado: 'Error', mensaje: 'La base vectorial no esta disponible' } });
  await assert.rejects(
    crearCliente().solicitarIndexacion({ modo: 'indexarTodos', idsArticulos: [] }),
    (error) => error instanceof ErrorServicioExterno
      && error.codigoHttp === 502
      && error.message === 'La base vectorial no esta disponible'
      && error.detalles.codigoHttpOrigen === 502,
  );
});

test('un 401 de n8n tambien se reporta como servicio externo sin filtrar el token', async () => {
  comportamiento = () => ({ codigo: 401, cuerpo: { estado: 'Error', mensaje: 'Token no autorizado' } });
  await assert.rejects(
    crearCliente().solicitarIndexacion({ modo: 'indexarTodos', idsArticulos: [] }),
    (error) => error instanceof ErrorServicioExterno && !JSON.stringify(error).includes('secreto-de-prueba'),
  );
});

test('rechaza respuestas que no cumplen el contrato', async () => {
  for (const cuerpo of [{ indexados: 'dos', actualizados: 0, eliminados: 0 }, { indexados: 1 }, { indexados: -1, actualizados: 0, eliminados: 0 }, null]) {
    comportamiento = () => ({ codigo: 200, cuerpo });
    await assert.rejects(
      crearCliente().solicitarIndexacion({ modo: 'indexarTodos', idsArticulos: [] }),
      (error) => error instanceof ErrorServicioExterno && /formato inesperado/.test(error.message),
      JSON.stringify(cuerpo),
    );
  }
  comportamiento = () => ({ codigo: 200, textoCrudo: 'no es json' });
  await assert.rejects(crearCliente().solicitarIndexacion({ modo: 'indexarTodos', idsArticulos: [] }), ErrorServicioExterno);
});

test('un timeout se convierte en ErrorServicioExterno', async () => {
  comportamiento = () => ({ codigo: 200, cuerpo: { indexados: 0, actualizados: 0, eliminados: 0 }, retrasoMilisegundos: 400 });
  await assert.rejects(
    crearCliente({ timeoutMilisegundos: 100 }).solicitarIndexacion({ modo: 'indexarTodos', idsArticulos: [] }),
    (error) => error instanceof ErrorServicioExterno && /a tiempo/.test(error.message),
  );
});

test('n8n apagado o sin direccion configurada se convierte en ErrorServicioExterno', async () => {
  await assert.rejects(
    crearCliente({ urlWebhookIndexacion: 'http://127.0.0.1:9/webhook/indexacion-articulos' }).solicitarIndexacion({ modo: 'indexarTodos', idsArticulos: [] }),
    (error) => error instanceof ErrorServicioExterno && /No se pudo contactar/.test(error.message),
  );
  await assert.rejects(
    crearCliente({ urlWebhookIndexacion: '' }).solicitarIndexacion({ modo: 'indexarTodos', idsArticulos: [] }),
    (error) => error instanceof ErrorServicioExterno && /no esta configurada/.test(error.message),
  );
});
