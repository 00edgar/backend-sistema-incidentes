import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const carpetaActual = path.dirname(fileURLToPath(import.meta.url));
const textoFlujo = fs.readFileSync(path.resolve(carpetaActual, '../../src/commands/n8n/flujos/flujoIndexacionArticulos.json'), 'utf8');
const flujo = JSON.parse(textoFlujo);

function buscarNodo(nombre) {
  const nodo = flujo.nodes.find((candidato) => candidato.name === nombre);
  assert.ok(nodo, `no existe el nodo ${nombre}`);
  return nodo;
}

function ejecutarNodoCodigo(nombreNodo, { entrada, entorno = {}, nodosPrevios = {} }) {
  const codigo = buscarNodo(nombreNodo).parameters.jsCode;
  const funcion = new Function('$input', '$env', '$', codigo);
  const obtenerNodoPrevio = (nombre) => ({ first: () => ({ json: nodosPrevios[nombre] }) });
  const entradaNodo = { first: () => ({ json: entrada }), all: () => (entrada.filas ?? []).map((fila) => ({ json: fila })) };
  return funcion(entradaNodo, entorno, obtenerNodoPrevio);
}

const ENTORNO_BASE = { N8N_TOKEN_SECRETO: 'secreto', QDRANT_COLECCION: 'articulosConocimiento' };

function validar(cuerpo, { token = 'secreto', entorno = ENTORNO_BASE } = {}) {
  const cabeceras = token === null ? {} : { 'x-token-secreto': token };
  return ejecutarNodoCodigo('Validar solicitud', { entrada: { headers: cabeceras, body: cuerpo }, entorno })[0].json;
}

function articulo(id, sobrescritura = {}) {
  return {
    id,
    titulo: `[Hardware] Articulo ${id}`,
    problema: `problema ${id}`,
    sintomas: `sintomas ${id}`,
    causa: `causa ${id}`,
    solucion: `solucion ${id}`,
    fecha: '2026-10-09T10:00:00.000Z',
    estado: 'Activo',
    verificado: 1,
    ...sobrescritura,
  };
}

test('el flujo expone un webhook POST con respuesta controlada por nodo', () => {
  const webhook = flujo.nodes.find((nodo) => nodo.type === 'n8n-nodes-base.webhook');
  assert.equal(webhook.parameters.httpMethod, 'POST');
  assert.equal(webhook.parameters.path, 'indexacion-articulos');
  assert.equal(webhook.parameters.responseMode, 'responseNode');
});

test('todas las conexiones apuntan a nodos existentes y ningun nodo queda huerfano', () => {
  const nombres = new Set(flujo.nodes.map((nodo) => nodo.name));
  const destinosConectados = new Set();
  for (const [origen, salidas] of Object.entries(flujo.connections)) {
    assert.ok(nombres.has(origen), `origen inexistente: ${origen}`);
    for (const destino of salidas.main.flat()) {
      assert.ok(nombres.has(destino.node), `destino inexistente: ${destino.node}`);
      destinosConectados.add(destino.node);
    }
  }
  for (const nodo of flujo.nodes) {
    if (nodo.type !== 'n8n-nodes-base.webhook') {
      assert.ok(destinosConectados.has(nodo.name), `nodo huerfano: ${nodo.name}`);
    }
  }
});

test('todos los nodos tienen identificador unico', () => {
  const identificadores = flujo.nodes.map((nodo) => nodo.id);
  assert.equal(new Set(identificadores).size, identificadores.length);
});

test('los nodos que llaman a servicios externos tienen salida de error conectada', () => {
  const nodosConSalidaDeError = [
    'Consultar puntos existentes',
    'Generar embeddings de articulos',
    'Asegurar coleccion',
    'Guardar puntos en Qdrant',
    'Eliminar puntos del indice',
  ];
  for (const nombre of nodosConSalidaDeError) {
    assert.equal(buscarNodo(nombre).onError, 'continueErrorOutput', nombre);
    assert.equal(flujo.connections[nombre].main.length, 2, `${nombre} sin salida de error`);
    assert.ok(flujo.connections[nombre].main[1].length > 0, `${nombre} sin destino de error`);
  }
});

test('el flujo exige el token secreto y no lo deja escrito', () => {
  const codigoValidacion = buscarNodo('Validar solicitud').parameters.jsCode;
  assert.match(codigoValidacion, /x-token-secreto/);
  assert.match(codigoValidacion, /\$env\.N8N_TOKEN_SECRETO/);
  assert.doesNotMatch(textoFlujo, /token-local-pruebas|cambiar-por-un-valor-secreto/);
});

test('la consulta a MySQL es parametrizada y solo referencia la credencial por nombre', () => {
  const consulta = buscarNodo('Consultar articulos');
  assert.equal(consulta.type, 'n8n-nodes-base.mySql');
  assert.match(consulta.parameters.query, /FROM articulos_conocimiento/);
  assert.deepEqual(consulta.parameters.query.match(/\$\d/g), ['$1', '$2']);
  assert.doesNotMatch(consulta.parameters.query, /\{\{/);
  assert.deepEqual(consulta.credentials, { mySql: { id: 'mysqlIncidentes', name: 'MySQL incidentes' } });
  assert.equal(consulta.alwaysOutputData, true);
  assert.equal(consulta.onError, 'continueRegularOutput');
});

test('una falla de MySQL se detecta tras la consulta y responde por la rama de error', () => {
  assert.match(buscarNodo('Clasificar articulos').parameters.jsCode, /fallaBaseDatos: true/);
  const destinos = flujo.connections['Consulta de MySQL correcta'].main;
  assert.equal(destinos[0][0].node, 'Consultar puntos existentes');
  assert.equal(destinos[1][0].node, 'Error de MySQL');
});

test('las llamadas a embeddings y Qdrant usan variables de entorno y la distancia coseno', () => {
  assert.match(buscarNodo('Generar embeddings de articulos').parameters.url, /\$env\.PROVEEDOR_MODELO_URL_BASE/);
  assert.match(buscarNodo('Generar embeddings de articulos').parameters.jsonBody, /\$env\.PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS/);
  for (const nombre of ['Consultar puntos existentes', 'Asegurar coleccion', 'Guardar puntos en Qdrant', 'Eliminar puntos del indice']) {
    assert.match(buscarNodo(nombre).parameters.url, /\$env\.QDRANT_URL/, nombre);
  }
  assert.match(buscarNodo('Asegurar coleccion').parameters.jsonBody, /Cosine/);
});

test('no hay contrasenas, claves ni direcciones fijas en el flujo exportado', () => {
  assert.doesNotMatch(textoFlujo, /localhost|127\.0\.0\.1/);
  assert.doesNotMatch(textoFlujo, /"password"|"apiKey"|"api_key"/);
  assert.doesNotMatch(textoFlujo, /ClaveLocalPruebas|sk-[A-Za-z0-9]{10,}/);
  const credencialesDelFlujo = JSON.stringify(flujo.nodes.map((nodo) => nodo.credentials).filter(Boolean));
  assert.equal(credencialesDelFlujo, '[{"mySql":{"id":"mysqlIncidentes","name":"MySQL incidentes"}}]');
});

test('Validar solicitud acepta los tres modos y usa la coleccion por defecto del entorno', () => {
  assert.deepEqual(validar({ modo: 'indexarTodos' }), {
    valida: true,
    modo: 'indexarTodos',
    coleccion: 'articulosConocimiento',
    idsArticulos: [],
    idsTexto: '',
  });
  const seleccionados = validar({ modo: 'indexarSeleccionados', idsArticulos: [3, 1, 3], coleccion: 'otra-1' });
  assert.equal(seleccionados.valida, true);
  assert.deepEqual(seleccionados.idsArticulos, [3, 1]);
  assert.equal(seleccionados.idsTexto, '3,1');
  assert.equal(seleccionados.coleccion, 'otra-1');
  assert.equal(validar({ modo: 'eliminarDelIndice', idsArticulos: [4] }).valida, true);
});

test('Validar solicitud rechaza con 401 sin token, con token incorrecto o sin token configurado', () => {
  assert.equal(validar({ modo: 'indexarTodos' }, { token: null }).codigoHttp, 401);
  assert.equal(validar({ modo: 'indexarTodos' }, { token: 'otro' }).codigoHttp, 401);
  assert.equal(validar({ modo: 'indexarTodos' }, { entorno: { ...ENTORNO_BASE, N8N_TOKEN_SECRETO: '' }, token: '' }).codigoHttp, 401);
});

test('Validar solicitud rechaza con 400 modos, ids y colecciones invalidos', () => {
  const solicitudesInvalidas = [
    { modo: 'borrarTodo' },
    {},
    { modo: 'indexarSeleccionados' },
    { modo: 'eliminarDelIndice', idsArticulos: [] },
    { modo: 'indexarSeleccionados', idsArticulos: ['a'] },
    { modo: 'indexarSeleccionados', idsArticulos: [0] },
    { modo: 'indexarSeleccionados', idsArticulos: [1.5] },
    { modo: 'indexarSeleccionados', idsArticulos: 'uno' },
    { modo: 'indexarTodos', coleccion: '../otra' },
    { modo: 'indexarTodos', coleccion: 'a'.repeat(65) },
    { modo: 'indexarSeleccionados', idsArticulos: Array.from({ length: 501 }, (_, indice) => indice + 1) },
  ];
  for (const cuerpo of solicitudesInvalidas) {
    const resultado = validar(cuerpo);
    assert.equal(resultado.valida, false, JSON.stringify(cuerpo).slice(0, 80));
    assert.equal(resultado.codigoHttp, 400);
    assert.equal(resultado.respuesta.estado, 'Error');
  }
});

test('Clasificar articulos separa elegibles de no elegibles en indexarTodos', () => {
  const filas = [
    articulo(1),
    articulo(2, { estado: 'Inactivo' }),
    articulo(3, { verificado: 0 }),
    articulo(4, { titulo: 'Sin categoria entre corchetes' }),
  ];
  const { elegibles, idsADarDeBaja, idsAConsultar } = ejecutarNodoCodigo('Clasificar articulos', {
    entrada: { filas },
    nodosPrevios: { 'Validar solicitud': { modo: 'indexarTodos', idsArticulos: [] } },
  })[0].json;
  assert.deepEqual(elegibles.map((fila) => fila.id), [1, 4]);
  assert.deepEqual(idsADarDeBaja, [2, 3]);
  assert.deepEqual(idsAConsultar, [1, 4, 2, 3]);
  assert.deepEqual(elegibles[0].payload, {
    idArticulo: 1,
    titulo: '[Hardware] Articulo 1',
    categoria: 'Hardware',
    problema: 'problema 1',
    solucion: 'solucion 1',
    fecha: '2026-10-09T10:00:00.000Z',
  });
  assert.equal(elegibles[1].payload.categoria, null);
  assert.equal(elegibles[0].texto, '[Hardware] Articulo 1\nproblema 1\nsintomas 1\ncausa 1\nsolucion 1');
});

test('Clasificar articulos da de baja los ids seleccionados que ya no existen en la base', () => {
  const resultado = ejecutarNodoCodigo('Clasificar articulos', {
    entrada: { filas: [articulo(1)] },
    nodosPrevios: { 'Validar solicitud': { modo: 'indexarSeleccionados', idsArticulos: [1, 77] } },
  })[0].json;
  assert.deepEqual(resultado.elegibles.map((fila) => fila.id), [1]);
  assert.deepEqual(resultado.idsADarDeBaja, [77]);
});

test('Clasificar articulos tolera la lista vacia y en eliminarDelIndice solo da de baja', () => {
  const sinFilas = ejecutarNodoCodigo('Clasificar articulos', {
    entrada: { filas: [] },
    nodosPrevios: { 'Validar solicitud': { modo: 'indexarTodos', idsArticulos: [] } },
  })[0].json;
  assert.deepEqual(sinFilas, { elegibles: [], idsADarDeBaja: [], idsAConsultar: [], fallaBaseDatos: false });
  const conFalla = ejecutarNodoCodigo('Clasificar articulos', {
    entrada: { filas: [{ error: 'fallo' }] },
    nodosPrevios: { 'Validar solicitud': { modo: 'indexarTodos', idsArticulos: [] } },
  })[0].json;
  assert.deepEqual(conFalla, { fallaBaseDatos: true });
  const eliminar = ejecutarNodoCodigo('Clasificar articulos', {
    entrada: { filas: [articulo(1)] },
    nodosPrevios: { 'Validar solicitud': { modo: 'eliminarDelIndice', idsArticulos: [1, 2] } },
  })[0].json;
  assert.deepEqual(eliminar.elegibles, []);
  assert.deepEqual(eliminar.idsADarDeBaja, [1, 2]);
});

test('Determinar operaciones cuenta nuevos, actualizados y eliminados reales', () => {
  const nodosPrevios = {
    'Clasificar articulos': { elegibles: [{ id: 1 }, { id: 2 }, { id: 3 }], idsADarDeBaja: [8, 9] },
  };
  const resultado = ejecutarNodoCodigo('Determinar operaciones', {
    entrada: { statusCode: 200, body: { result: [{ id: 1 }, { id: 8 }] } },
    nodosPrevios,
  })[0].json;
  assert.deepEqual(resultado, { hayPorIndexar: true, indexados: 2, actualizados: 1, idsAEliminar: [8] });
});

test('Determinar operaciones trata una coleccion inexistente como indice vacio y falla con otros codigos', () => {
  const nodosPrevios = { 'Clasificar articulos': { elegibles: [{ id: 1 }], idsADarDeBaja: [8] } };
  const sinColeccion = ejecutarNodoCodigo('Determinar operaciones', { entrada: { statusCode: 404, body: {} }, nodosPrevios })[0].json;
  assert.deepEqual(sinColeccion, { hayPorIndexar: true, indexados: 1, actualizados: 0, idsAEliminar: [] });
  assert.throws(() => ejecutarNodoCodigo('Determinar operaciones', { entrada: { statusCode: 500, body: {} }, nodosPrevios }), /500/);
});

test('Preparar puntos arma un punto por articulo con id determinista y respeta el orden del proveedor', () => {
  const nodosPrevios = {
    'Clasificar articulos': { elegibles: [{ id: 10, payload: { idArticulo: 10 } }, { id: 20, payload: { idArticulo: 20 } }] },
  };
  const resultado = ejecutarNodoCodigo('Preparar puntos', {
    entrada: { data: [{ index: 1, embedding: [0, 1, 0] }, { index: 0, embedding: [1, 0, 0] }] },
    nodosPrevios,
  })[0].json;
  assert.deepEqual(resultado.puntos, [
    { id: 10, vector: [1, 0, 0], payload: { idArticulo: 10 } },
    { id: 20, vector: [0, 1, 0], payload: { idArticulo: 20 } },
  ]);
  assert.equal(resultado.tamanoVector, 3);
  assert.throws(
    () => ejecutarNodoCodigo('Preparar puntos', { entrada: { data: [{ index: 0, embedding: [1] }] }, nodosPrevios }),
    /cantidad de vectores/,
  );
});

test('Armar respuesta entrega el formato del contrato', () => {
  const resultado = ejecutarNodoCodigo('Armar respuesta', {
    entrada: {},
    nodosPrevios: { 'Determinar operaciones': { indexados: 2, actualizados: 1, idsAEliminar: [8, 9] } },
  })[0].json;
  assert.deepEqual(resultado, { codigoHttp: 200, respuesta: { indexados: 2, actualizados: 1, eliminados: 2 } });
});

test('los errores de servicios responden 502 con un mensaje controlado', () => {
  assert.equal(ejecutarNodoCodigo('Error de MySQL', { entrada: {} })[0].json.codigoHttp, 502);
  assert.equal(ejecutarNodoCodigo('Error de embeddings', { entrada: {} })[0].json.respuesta.estado, 'Error');
  const dimension = ejecutarNodoCodigo('Error de Qdrant', { entrada: { error: { message: '400 - Bad Request' } } })[0].json;
  assert.match(dimension.respuesta.mensaje, /dimension/);
  const caido = ejecutarNodoCodigo('Error de Qdrant', { entrada: { error: { message: 'ECONNREFUSED' } } })[0].json;
  assert.equal(caido.codigoHttp, 502);
  assert.match(caido.respuesta.mensaje, /no esta disponible/);
});
