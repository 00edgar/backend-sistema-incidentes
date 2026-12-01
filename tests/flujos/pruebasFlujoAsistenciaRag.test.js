import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const carpetaActual = path.dirname(fileURLToPath(import.meta.url));
const textoFlujo = fs.readFileSync(path.resolve(carpetaActual, '../../src/commands/n8n/flujos/flujoAsistenciaRag.json'), 'utf8');
const flujo = JSON.parse(textoFlujo);

function buscarNodo(nombre) {
  return flujo.nodes.find((nodo) => nodo.name === nombre);
}

function ejecutarNodoCodigo(nombreNodo, { entrada, entorno = {}, nodosPrevios = {} }) {
  const codigo = buscarNodo(nombreNodo).parameters.jsCode;
  const funcion = new Function('$input', '$env', '$', codigo);
  const obtenerNodoPrevio = (nombre) => ({ first: () => ({ json: nodosPrevios[nombre] }) });
  return funcion({ first: () => ({ json: entrada }) }, entorno, obtenerNodoPrevio);
}

const ENTORNO_BASE = {
  N8N_TOKEN_SECRETO: 'secreto',
  UMBRAL_SIMILITUD: '0.6',
  LIMITE_MINIMO_FUENTES: '3',
  LIMITE_MAXIMO_FUENTES: '5',
  QDRANT_COLECCION: 'articulosConocimiento',
};

const SOLICITUD_BASE = { idConsulta: 10, idIncidente: 20, descripcion: 'equipo lento' };

function validar(cuerpo, { token = 'secreto', entorno = ENTORNO_BASE } = {}) {
  const cabeceras = token === null ? {} : { 'x-token-secreto': token };
  return ejecutarNodoCodigo('Validar solicitud', { entrada: { headers: cabeceras, body: cuerpo }, entorno })[0].json;
}

function fuenteDeBusqueda(idArticulo, similitud) {
  return { idArticulo, titulo: `Articulo ${idArticulo}`, categoria: 'Hardware', similitud, problema: `problema ${idArticulo}`, solucion: `solucion ${idArticulo}`, fecha: '2026-01-01' };
}

function evaluar(resultados, { limite = 5, limiteMinimo = 3, statusCode = 200, cuerpo } = {}) {
  return ejecutarNodoCodigo('Evaluar fuentes', {
    entrada: { statusCode, body: cuerpo ?? { resultados } },
    nodosPrevios: { 'Validar solicitud': { descripcion: 'equipo lento', limite, limiteMinimo } },
  })[0].json;
}

function armar(contenido) {
  return ejecutarNodoCodigo('Armar respuesta', {
    entrada: { choices: [{ message: { content: contenido } }] },
    nodosPrevios: { 'Evaluar fuentes': { fuentes: [{ idArticulo: 1, titulo: 'A', similitud: 0.9 }] } },
  })[0].json;
}

test('el flujo expone un webhook POST con respuesta controlada por nodo', () => {
  const webhook = flujo.nodes.find((nodo) => nodo.type === 'n8n-nodes-base.webhook');
  assert.equal(flujo.id, 'asistenciaRag');
  assert.equal(webhook.parameters.httpMethod, 'POST');
  assert.equal(webhook.parameters.path, 'asistencia-rag');
  assert.equal(webhook.parameters.responseMode, 'responseNode');
});

test('todas las conexiones apuntan a nodos existentes y no hay nodos huerfanos', () => {
  const nombres = new Set(flujo.nodes.map((nodo) => nodo.name));
  const conectados = new Set();
  for (const [origen, salidas] of Object.entries(flujo.connections)) {
    assert.ok(nombres.has(origen), `origen inexistente: ${origen}`);
    for (const destino of salidas.main.flat()) {
      assert.ok(nombres.has(destino.node), `destino inexistente: ${destino.node}`);
      conectados.add(destino.node);
    }
  }
  for (const nodo of flujo.nodes) {
    if (nodo.type !== 'n8n-nodes-base.webhook') {
      assert.ok(conectados.has(nodo.name), `nodo huerfano: ${nodo.name}`);
    }
  }
});

test('toda rama termina en el nodo Responder', () => {
  const salidasFinales = flujo.nodes.filter((nodo) => !flujo.connections[nodo.name]).map((nodo) => nodo.name);
  assert.deepEqual(salidasFinales, ['Responder']);
});

test('las llamadas externas usan variables de entorno, tienen tiempo limite y salida de error', () => {
  const busqueda = buscarNodo('Buscar fuentes');
  const generacion = buscarNodo('Generar solucion');
  assert.match(busqueda.parameters.url, /\$env\.N8N_URL_WEBHOOK_BUSQUEDA_SEMANTICA/);
  assert.match(JSON.stringify(busqueda.parameters.headerParameters), /\$env\.N8N_TOKEN_SECRETO/);
  assert.match(generacion.parameters.url, /\$env\.PROVEEDOR_MODELO_URL_BASE/);
  assert.match(generacion.parameters.jsonBody, /\$env\.PROVEEDOR_MODELO_NOMBRE_GENERACION/);
  assert.match(JSON.stringify(generacion.parameters.headerParameters), /\$env\.PROVEEDOR_MODELO_API_KEY/);
  for (const nodo of [busqueda, generacion]) {
    assert.match(nodo.parameters.options.timeout, /\$env\.N8N_TIMEOUT_MILISEGUNDOS/);
    assert.equal(nodo.onError, 'continueErrorOutput');
  }
});

test('no hay credenciales, claves ni direcciones fijas en el flujo exportado', () => {
  assert.doesNotMatch(textoFlujo, /localhost|127\.0\.0\.1/);
  assert.doesNotMatch(textoFlujo, /"credentials"/);
  assert.doesNotMatch(textoFlujo, /sk-[A-Za-z0-9]{10,}|token-local-pruebas|cambiar-por-un-valor-secreto/);
});

test('Validar solicitud aplica los valores por defecto de las variables de entorno', () => {
  assert.deepEqual(validar(SOLICITUD_BASE), {
    valida: true,
    idConsulta: 10,
    idIncidente: 20,
    descripcion: 'equipo lento',
    umbral: 0.6,
    limite: 5,
    limiteMinimo: 3,
    coleccion: 'articulosConocimiento',
  });
});

test('Validar solicitud respeta umbral, limite y coleccion de la solicitud', () => {
  const resultado = validar({ ...SOLICITUD_BASE, umbralSimilitud: 0.3, limiteResultados: 4, coleccion: 'otra-1' });
  assert.equal(resultado.umbral, 0.3);
  assert.equal(resultado.limite, 4);
  assert.equal(resultado.coleccion, 'otra-1');
});

test('Validar solicitud responde 401 sin token, con token incorrecto o sin token configurado', () => {
  assert.equal(validar(SOLICITUD_BASE, { token: null }).codigoHttp, 401);
  assert.equal(validar(SOLICITUD_BASE, { token: 'otro' }).codigoHttp, 401);
  assert.equal(validar(SOLICITUD_BASE, { token: '', entorno: { ...ENTORNO_BASE, N8N_TOKEN_SECRETO: '' } }).codigoHttp, 401);
});

test('Validar solicitud responde 400 e indica el campo invalido', () => {
  const casos = [
    [{ ...SOLICITUD_BASE, idConsulta: undefined }, 'idConsulta'],
    [{ ...SOLICITUD_BASE, idConsulta: 0 }, 'idConsulta'],
    [{ ...SOLICITUD_BASE, idConsulta: '5' }, 'idConsulta'],
    [{ ...SOLICITUD_BASE, idIncidente: -1 }, 'idIncidente'],
    [{ ...SOLICITUD_BASE, idIncidente: 1.5 }, 'idIncidente'],
    [{ ...SOLICITUD_BASE, descripcion: '   ' }, 'descripcion'],
    [{ ...SOLICITUD_BASE, descripcion: 5 }, 'descripcion'],
    [{ ...SOLICITUD_BASE, descripcion: 'a'.repeat(4001) }, 'descripcion'],
    [{ ...SOLICITUD_BASE, umbralSimilitud: 1.2 }, 'umbralSimilitud'],
    [{ ...SOLICITUD_BASE, umbralSimilitud: 'alto' }, 'umbralSimilitud'],
    [{ ...SOLICITUD_BASE, limiteResultados: 2 }, 'limiteResultados'],
    [{ ...SOLICITUD_BASE, limiteResultados: 6 }, 'limiteResultados'],
    [{ ...SOLICITUD_BASE, limiteResultados: '4' }, 'limiteResultados'],
    [{ ...SOLICITUD_BASE, coleccion: '../x' }, 'coleccion'],
  ];
  for (const [cuerpo, campo] of casos) {
    const resultado = validar(cuerpo);
    assert.equal(resultado.codigoHttp, 400, campo);
    assert.ok(resultado.respuesta.errores.some((error) => error.campo === campo), campo);
  }
  assert.equal(validar(null).codigoHttp, 400);
  assert.equal(validar([]).codigoHttp, 400);
});

test('Evaluar fuentes ordena por similitud, limita y arma el contexto con las fuentes', () => {
  const resultado = evaluar([fuenteDeBusqueda(1, 0.5), fuenteDeBusqueda(2, 0.9), fuenteDeBusqueda(3, 0.7), fuenteDeBusqueda(4, 0.6)], { limite: 3 });
  assert.equal(resultado.generar, true);
  assert.deepEqual(resultado.fuentes.map((fuente) => fuente.idArticulo), [2, 3, 4]);
  assert.deepEqual(Object.keys(resultado.fuentes[0]), ['idArticulo', 'titulo', 'similitud']);
  assert.equal(resultado.mensajes[0].role, 'system');
  assert.match(resultado.mensajes[1].content, /equipo lento/);
  assert.match(resultado.mensajes[1].content, /solucion 2/);
  assert.doesNotMatch(resultado.mensajes[1].content, /solucion 1\b/);
});

test('Evaluar fuentes devuelve Sin resultados sin llamar al modelo cuando hay menos fuentes que el minimo', () => {
  for (const resultados of [[], [fuenteDeBusqueda(1, 0.9), fuenteDeBusqueda(2, 0.8)]]) {
    const resultado = evaluar(resultados);
    assert.equal(resultado.generar, false);
    assert.equal(resultado.codigoHttp, 200);
    assert.deepEqual(resultado.respuesta, { estado: 'Sin resultados', mensaje: 'No hay informacion suficiente' });
  }
});

test('Evaluar fuentes ignora resultados malformados de la busqueda', () => {
  const resultado = evaluar([null, { idArticulo: 'x', titulo: 't', similitud: 1 }, fuenteDeBusqueda(1, 0.9)]);
  assert.equal(resultado.generar, false);
});

test('Evaluar fuentes responde 502 con mensaje controlado cuando la busqueda falla', () => {
  const coleccion = evaluar(null, { statusCode: 502, cuerpo: { estado: 'Error', mensaje: 'La coleccion no existe. Ejecutar primero la indexacion de articulos' } });
  assert.equal(coleccion.codigoHttp, 502);
  assert.match(coleccion.respuesta.mensaje, /indexacion/);
  const extrano = evaluar(null, { statusCode: 500, cuerpo: { mensaje: 'detalle interno con ECONNREFUSED 10.0.0.5' } });
  assert.equal(extrano.respuesta.mensaje, 'La busqueda de articulos no esta disponible');
  const sinCuerpo = evaluar(null, { statusCode: 200, cuerpo: 'texto' });
  assert.equal(sinCuerpo.codigoHttp, 502);
});

test('Armar respuesta acepta JSON directo, en bloque de codigo o rodeado de texto', () => {
  const objeto = { solucionSugerida: 'Reiniciar el servicio', pasos: ['Abrir servicios', 'Reiniciar'] };
  for (const contenido of [JSON.stringify(objeto), `\`\`\`json\n${JSON.stringify(objeto)}\n\`\`\``, `Aqui va:\n${JSON.stringify(objeto)}\nListo.`]) {
    const { codigoHttp, respuesta } = armar(contenido);
    assert.equal(codigoHttp, 200);
    assert.equal(respuesta.estado, 'Respondida');
    assert.equal(respuesta.solucionSugerida, 'Reiniciar el servicio');
    assert.deepEqual(respuesta.pasos, ['Abrir servicios', 'Reiniciar']);
    assert.deepEqual(respuesta.fuentes, [{ idArticulo: 1, titulo: 'A', similitud: 0.9 }]);
  }
});

test('Armar respuesta limpia numeracion, descarta pasos vacios y limita a ocho', () => {
  const pasos = ['1. Uno', '2) Dos', '   ', ...Array.from({ length: 10 }, (_, indice) => `Paso ${indice}`)];
  const { respuesta } = armar(JSON.stringify({ solucionSugerida: 's', pasos }));
  assert.equal(respuesta.pasos[0], 'Uno');
  assert.equal(respuesta.pasos[1], 'Dos');
  assert.equal(respuesta.pasos.length, 8);
});

test('Armar respuesta responde 502 con salidas del modelo no validas', () => {
  const invalidas = [
    '',
    '   ',
    'sin json',
    '{"solucionSugerida": "x", "pasos": [',
    JSON.stringify({ solucionSugerida: 'x', pasos: [] }),
    JSON.stringify({ solucionSugerida: 'x' }),
    JSON.stringify({ solucionSugerida: '', pasos: ['a'] }),
    JSON.stringify({ solucionSugerida: 'x', pasos: [1, 2] }),
  ];
  for (const contenido of invalidas) {
    const { codigoHttp, respuesta } = armar(contenido);
    assert.equal(codigoHttp, 502, contenido);
    assert.equal(respuesta.estado, 'Error');
  }
  const sinChoices = ejecutarNodoCodigo('Armar respuesta', { entrada: {}, nodosPrevios: { 'Evaluar fuentes': { fuentes: [] } } })[0].json;
  assert.equal(sinChoices.codigoHttp, 502);
});

test('los nodos de error responden 502 sin exponer detalles internos', () => {
  for (const nombre of ['Error de busqueda', 'Error del modelo']) {
    const { codigoHttp, respuesta } = ejecutarNodoCodigo(nombre, { entrada: { error: { message: 'connect ECONNREFUSED 127.0.0.1:8081' } } })[0].json;
    assert.equal(codigoHttp, 502);
    assert.equal(respuesta.estado, 'Error');
    assert.doesNotMatch(respuesta.mensaje, /ECONNREFUSED|127\.0\.0\.1/);
  }
});
