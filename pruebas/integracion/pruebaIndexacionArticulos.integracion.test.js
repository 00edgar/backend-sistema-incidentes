import assert from 'node:assert/strict';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const carpetaActual = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(carpetaActual, '../../.env') });

const entorno = process.env;
const COLECCION_PRUEBA = 'pruebasIndexacionArticulos';
const ID_ARTICULO_TEMPORAL = 900001;
const TITULO_TEMPORAL = '[Pruebas] Articulo temporal de la prueba de indexacion';

const baseDatos = new pg.Client({ connectionString: entorno.DATABASE_URL });

async function llamarFlujo(cuerpo, tokenSecreto = entorno.N8N_TOKEN_SECRETO) {
  const respuesta = await fetch(entorno.N8N_URL_WEBHOOK_INDEXACION, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(tokenSecreto === null ? {} : { 'x-token-secreto': tokenSecreto }) },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(60000),
  });
  return { codigoHttp: respuesta.status, datos: await respuesta.json() };
}

function indexar(modo, idsArticulos) {
  return llamarFlujo({ modo, idsArticulos, coleccion: COLECCION_PRUEBA });
}

async function consultarQdrant(ruta, opciones = {}) {
  const respuesta = await fetch(`${entorno.QDRANT_URL}${ruta}`, {
    ...opciones,
    headers: { 'content-type': 'application/json' },
    signal: AbortSignal.timeout(30000),
  });
  return { codigoHttp: respuesta.status, datos: await respuesta.json() };
}

async function listarPuntos() {
  const { codigoHttp, datos } = await consultarQdrant(`/collections/${COLECCION_PRUEBA}/points/scroll`, {
    method: 'POST',
    body: JSON.stringify({ limit: 1000, with_payload: true, with_vector: true }),
  });
  return codigoHttp === 200 ? datos.result.points : [];
}

async function idsDePuntos() {
  return (await listarPuntos()).map((punto) => punto.id).sort((a, b) => a - b);
}

async function idsElegiblesEnBaseDatos() {
  const { rows } = await baseDatos.query(
    `SELECT "id" FROM "ArticuloConocimiento" WHERE "estado" = 'Activo' AND "verificado" = true ORDER BY "id"`,
  );
  return rows.map((fila) => fila.id);
}

async function insertarArticuloTemporal() {
  await baseDatos.query(`DELETE FROM "ArticuloConocimiento" WHERE "id" = $1`, [ID_ARTICULO_TEMPORAL]);
  await baseDatos.query(
    `INSERT INTO "ArticuloConocimiento" ("id", "titulo", "problema", "sintomas", "causa", "solucion", "fecha", "estado", "verificado")
     VALUES ($1, $2, 'Problema temporal', 'Sintomas temporales', 'Causa temporal', 'Solucion temporal inicial', now(), 'Activo', true)`,
    [ID_ARTICULO_TEMPORAL, TITULO_TEMPORAL],
  );
}

function actualizarArticuloTemporal(columnas) {
  const nombres = Object.keys(columnas);
  const asignaciones = nombres.map((nombre, posicion) => `"${nombre}" = $${posicion + 2}`).join(', ');
  return baseDatos.query(`UPDATE "ArticuloConocimiento" SET ${asignaciones} WHERE "id" = $1`, [ID_ARTICULO_TEMPORAL, ...Object.values(columnas)]);
}

async function limpiar() {
  await baseDatos.query(`DELETE FROM "ArticuloConocimiento" WHERE "id" = $1`, [ID_ARTICULO_TEMPORAL]).catch(() => {});
  await consultarQdrant(`/collections/${COLECCION_PRUEBA}`, { method: 'DELETE' }).catch(() => {});
}

async function prepararEscenario() {
  try {
    if (COLECCION_PRUEBA === entorno.QDRANT_COLECCION) {
      return { motivoOmision: 'la coleccion de prueba coincide con la coleccion real' };
    }
    const sondeo = await llamarFlujo({ modo: 'modoInvalido' });
    if (sondeo.codigoHttp !== 400) {
      return { motivoOmision: `el webhook de indexacion no esta activo (HTTP ${sondeo.codigoHttp})` };
    }
    await baseDatos.connect();
    await limpiar();
    await insertarArticuloTemporal();
    const elegibles = await idsElegiblesEnBaseDatos();
    return { totalElegibles: elegibles.length };
  } catch (error) {
    return { motivoOmision: `infraestructura no disponible: ${error.message}` };
  }
}

const { totalElegibles, motivoOmision } = await prepararEscenario();
const opciones = { skip: motivoOmision };

after(async () => {
  if (!motivoOmision) {
    await limpiar();
  }
  await baseDatos.end().catch(() => {});
});

test('indexarTodos crea la coleccion e indexa solo los articulos activos y verificados', opciones, async () => {
  const { codigoHttp, datos } = await indexar('indexarTodos');
  assert.equal(codigoHttp, 200);
  assert.deepEqual(datos, { indexados: totalElegibles, actualizados: 0, eliminados: 0 });
  assert.deepEqual(await idsDePuntos(), await idsElegiblesEnBaseDatos());
});

test('cada punto usa el id del articulo y guarda el payload del contrato con un vector', opciones, async () => {
  const puntos = await listarPuntos();
  const temporal = puntos.find((punto) => punto.id === ID_ARTICULO_TEMPORAL);
  assert.deepEqual(Object.keys(temporal.payload).sort(), ['categoria', 'fecha', 'idArticulo', 'problema', 'solucion', 'titulo']);
  assert.equal(temporal.payload.idArticulo, ID_ARTICULO_TEMPORAL);
  assert.equal(temporal.payload.titulo, TITULO_TEMPORAL);
  assert.equal(temporal.payload.categoria, 'Pruebas');
  assert.match(temporal.payload.fecha, /^\d{4}-\d{2}-\d{2}T/);
  assert.ok(Array.isArray(temporal.vector) && temporal.vector.length > 0);
  const { datos } = await consultarQdrant(`/collections/${COLECCION_PRUEBA}`);
  assert.equal(datos.result.config.params.vectors.distance, 'Cosine');
  assert.equal(datos.result.config.params.vectors.size, temporal.vector.length);
});

test('reejecutar no duplica: actualiza los puntos existentes', opciones, async () => {
  const antes = await idsDePuntos();
  const { datos } = await indexar('indexarTodos');
  assert.deepEqual(datos, { indexados: 0, actualizados: totalElegibles, eliminados: 0 });
  assert.deepEqual(await idsDePuntos(), antes);
});

test('reejecutar actualiza el vector y el payload cuando el articulo cambia', opciones, async () => {
  const vectorAntes = (await listarPuntos()).find((punto) => punto.id === ID_ARTICULO_TEMPORAL).vector;
  await actualizarArticuloTemporal({ solucion: 'Solucion temporal actualizada con palabras nuevas sobre impresion y papel', causa: 'Causa distinta' });
  const { datos } = await indexar('indexarSeleccionados', [ID_ARTICULO_TEMPORAL]);
  assert.deepEqual(datos, { indexados: 0, actualizados: 1, eliminados: 0 });
  const despues = (await listarPuntos()).find((punto) => punto.id === ID_ARTICULO_TEMPORAL);
  assert.match(despues.payload.solucion, /actualizada/);
  assert.notDeepEqual(despues.vector, vectorAntes);
});

test('un articulo desactivado se elimina del indice y los demas no se tocan', opciones, async () => {
  await actualizarArticuloTemporal({ estado: 'Inactivo' });
  const { datos } = await indexar('indexarSeleccionados', [ID_ARTICULO_TEMPORAL]);
  assert.deepEqual(datos, { indexados: 0, actualizados: 0, eliminados: 1 });
  const ids = await idsDePuntos();
  assert.ok(!ids.includes(ID_ARTICULO_TEMPORAL));
  assert.equal(ids.length, totalElegibles - 1);
});

test('al reactivarlo vuelve a indexarse como nuevo', opciones, async () => {
  await actualizarArticuloTemporal({ estado: 'Activo' });
  const { datos } = await indexar('indexarSeleccionados', [ID_ARTICULO_TEMPORAL]);
  assert.deepEqual(datos, { indexados: 1, actualizados: 0, eliminados: 0 });
});

test('indexarTodos tambien retira del indice los articulos que dejan de estar verificados', opciones, async () => {
  await actualizarArticuloTemporal({ verificado: false });
  const { datos } = await indexar('indexarTodos');
  assert.deepEqual(datos, { indexados: 0, actualizados: totalElegibles - 1, eliminados: 1 });
  assert.ok(!(await idsDePuntos()).includes(ID_ARTICULO_TEMPORAL));
});

test('un articulo no verificado nunca entra al indice aunque se pida por id', opciones, async () => {
  const { datos } = await indexar('indexarSeleccionados', [ID_ARTICULO_TEMPORAL]);
  assert.deepEqual(datos, { indexados: 0, actualizados: 0, eliminados: 0 });
  assert.ok(!(await idsDePuntos()).includes(ID_ARTICULO_TEMPORAL));
});

test('eliminarDelIndice quita el punto y es idempotente', opciones, async () => {
  await actualizarArticuloTemporal({ verificado: true });
  await indexar('indexarSeleccionados', [ID_ARTICULO_TEMPORAL]);
  const primera = await indexar('eliminarDelIndice', [ID_ARTICULO_TEMPORAL]);
  assert.deepEqual(primera.datos, { indexados: 0, actualizados: 0, eliminados: 1 });
  assert.ok(!(await idsDePuntos()).includes(ID_ARTICULO_TEMPORAL));
  const segunda = await indexar('eliminarDelIndice', [ID_ARTICULO_TEMPORAL]);
  assert.deepEqual(segunda.datos, { indexados: 0, actualizados: 0, eliminados: 0 });
});

test('ids que no existen en la base no generan cambios ni errores', opciones, async () => {
  const { codigoHttp, datos } = await indexar('indexarSeleccionados', [987654]);
  assert.equal(codigoHttp, 200);
  assert.deepEqual(datos, { indexados: 0, actualizados: 0, eliminados: 0 });
});

test('eliminar sobre una coleccion que no existe responde 200 sin cambios', opciones, async () => {
  const { codigoHttp, datos } = await llamarFlujo({ modo: 'eliminarDelIndice', idsArticulos: [1], coleccion: 'coleccionQueNoExistePruebas' });
  assert.equal(codigoHttp, 200);
  assert.deepEqual(datos, { indexados: 0, actualizados: 0, eliminados: 0 });
});

test('lo indexado se puede encontrar con la busqueda semantica', opciones, async () => {
  await indexar('indexarTodos');
  const respuesta = await fetch(entorno.N8N_URL_WEBHOOK_BUSQUEDA_SEMANTICA, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-token-secreto': entorno.N8N_TOKEN_SECRETO },
    body: JSON.stringify({ descripcion: 'La impresora se atasca y saca las hojas arrugadas', coleccion: COLECCION_PRUEBA, umbralSimilitud: 0.13 }),
    signal: AbortSignal.timeout(60000),
  });
  const datos = await respuesta.json();
  assert.equal(respuesta.status, 200);
  assert.equal(datos.estado, 'Con resultados');
  assert.equal(datos.resultados[0].idArticulo, 7);
});

test('solicitudes invalidas responden 400 con mensaje claro', opciones, async () => {
  const modoInvalido = await llamarFlujo({ modo: 'borrarTodo' });
  assert.equal(modoInvalido.codigoHttp, 400);
  assert.equal(modoInvalido.datos.estado, 'Error');
  for (const cuerpo of [{ modo: 'indexarSeleccionados' }, { modo: 'eliminarDelIndice', idsArticulos: [] }, { modo: 'indexarSeleccionados', idsArticulos: ['a'] }, { modo: 'indexarTodos', coleccion: '../otra' }]) {
    assert.equal((await llamarFlujo(cuerpo)).codigoHttp, 400, JSON.stringify(cuerpo));
  }
});

test('sin token o con token incorrecto responde 401 y no modifica el indice', opciones, async () => {
  const antes = await idsDePuntos();
  assert.equal((await llamarFlujo({ modo: 'eliminarDelIndice', idsArticulos: [7], coleccion: COLECCION_PRUEBA }, 'token-incorrecto')).codigoHttp, 401);
  assert.equal((await llamarFlujo({ modo: 'eliminarDelIndice', idsArticulos: [7], coleccion: COLECCION_PRUEBA }, null)).codigoHttp, 401);
  assert.deepEqual(await idsDePuntos(), antes);
});
