import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { consultarBusquedaSemantica } from '../../src/commands/busquedaSemantica/clienteBusquedaSemantica.js';
import { indexarColeccionDePrueba } from '../../src/commands/busquedaSemantica/indexarColeccionDePrueba.js';

const carpetaActual = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(carpetaActual, '../../.env') });

const COLECCION_PRUEBA = 'pruebasBusquedaSemantica';
const UMBRAL_PERMISIVO = 0.02;
const entorno = process.env;
const consultas = JSON.parse(
  fs.readFileSync(path.resolve(carpetaActual, '../../src/commands/busquedaSemantica/consultasEjemploBusqueda.json'), 'utf8'),
);
const CONSULTA_RELEVANTE = consultas.consultasRelevantes[0].consulta;

async function consultarAsistente(cuerpo, tokenSecreto = entorno.N8N_TOKEN_SECRETO) {
  const cabeceras = { 'content-type': 'application/json' };
  if (tokenSecreto !== null) {
    cabeceras['x-token-secreto'] = tokenSecreto;
  }
  const respuesta = await fetch(entorno.N8N_URL_WEBHOOK_ASISTENTE_RAG, {
    method: 'POST',
    headers: cabeceras,
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(60000),
  });
  const texto = await respuesta.text();
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch {
    datos = { texto };
  }
  return { codigoHttp: respuesta.status, datos, texto };
}

function solicitar(parcial = {}, tokenSecreto) {
  return consultarAsistente(
    { idConsulta: 1, idIncidente: 2, descripcion: CONSULTA_RELEVANTE, coleccion: COLECCION_PRUEBA, umbralSimilitud: UMBRAL_PERMISIVO, ...parcial },
    tokenSecreto,
  );
}

async function llamadasDeGeneracion() {
  const respuesta = await fetch(`${entorno.PROVEEDOR_MODELO_URL_BASE}/salud`);
  return (await respuesta.json()).llamadasGeneracion;
}

async function prepararEscenario() {
  try {
    const sondeo = await solicitar({ descripcion: '' });
    if (sondeo.codigoHttp !== 400) {
      return { motivoOmision: `el webhook del asistente no esta activo (HTTP ${sondeo.codigoHttp})` };
    }
    if (typeof (await llamadasDeGeneracion()) !== 'number') {
      return { motivoOmision: 'el proveedor local de generacion no esta disponible' };
    }
    const indexacion = await indexarColeccionDePrueba({ entorno, coleccion: COLECCION_PRUEBA });
    if (indexacion.indexados < 17) {
      return { motivoOmision: `faltan articulos elegibles (${indexacion.indexados})` };
    }
    return {};
  } catch (error) {
    return { motivoOmision: `infraestructura no disponible: ${error.message}` };
  }
}

const { motivoOmision } = await prepararEscenario();
const opciones = { skip: motivoOmision };

test('una consulta con articulos relacionados devuelve solucion, pasos y de tres a cinco fuentes ordenadas', opciones, async () => {
  const { codigoHttp, datos } = await solicitar();
  assert.equal(codigoHttp, 200);
  assert.equal(datos.estado, 'Respondida');
  assert.ok(datos.solucionSugerida.length > 0);
  assert.ok(Array.isArray(datos.pasos) && datos.pasos.length > 0);
  assert.ok(datos.fuentes.length >= 3 && datos.fuentes.length <= 5);
  const similitudes = datos.fuentes.map((fuente) => fuente.similitud);
  assert.deepEqual(similitudes, [...similitudes].sort((a, b) => b - a));
  assert.equal(datos.fuentes[0].idArticulo, consultas.consultasRelevantes[0].idArticuloEsperado);
  for (const fuente of datos.fuentes) {
    assert.deepEqual(Object.keys(fuente).sort(), ['idArticulo', 'similitud', 'titulo']);
  }
});

test('las fuentes coinciden con las que devuelve la busqueda semantica para la misma consulta', opciones, async () => {
  const asistente = await solicitar();
  const busqueda = await consultarBusquedaSemantica({
    urlWebhook: entorno.N8N_URL_WEBHOOK_BUSQUEDA_SEMANTICA,
    tokenSecreto: entorno.N8N_TOKEN_SECRETO,
    cuerpo: { descripcion: CONSULTA_RELEVANTE, coleccion: COLECCION_PRUEBA, umbralSimilitud: UMBRAL_PERMISIVO, limiteResultados: 5 },
  });
  assert.deepEqual(
    asistente.datos.fuentes.map((fuente) => [fuente.idArticulo, fuente.similitud]),
    busqueda.datos.resultados.map((resultado) => [resultado.idArticulo, resultado.similitud]),
  );
});

test('el limite de la solicitud reduce la cantidad de fuentes', opciones, async () => {
  const { datos } = await solicitar({ limiteResultados: 3 });
  assert.equal(datos.estado, 'Respondida');
  assert.equal(datos.fuentes.length, 3);
});

test('una consulta sin relacion devuelve Sin resultados sin llamar al modelo de generacion', opciones, async () => {
  const antes = await llamadasDeGeneracion();
  for (const { consulta } of consultas.consultasSinRelacion) {
    const { codigoHttp, datos } = await solicitar({ descripcion: consulta, umbralSimilitud: 0.13 });
    assert.equal(codigoHttp, 200, consulta);
    assert.deepEqual(datos, { estado: 'Sin resultados', mensaje: 'No hay informacion suficiente' }, consulta);
  }
  assert.equal(await llamadasDeGeneracion(), antes);
});

test('con menos fuentes que el minimo devuelve Sin resultados sin llamar al modelo', opciones, async () => {
  const antes = await llamadasDeGeneracion();
  const { codigoHttp, datos } = await solicitar({ umbralSimilitud: 0.2 });
  assert.equal(codigoHttp, 200);
  assert.equal(datos.estado, 'Sin resultados');
  assert.equal(await llamadasDeGeneracion(), antes);
});

test('el umbral de la solicitud cambia la cantidad de fuentes', opciones, async () => {
  const permisivo = await solicitar({ umbralSimilitud: 0.02 });
  const estricto = await solicitar({ umbralSimilitud: 0.5 });
  assert.equal(permisivo.datos.estado, 'Respondida');
  assert.equal(estricto.datos.estado, 'Sin resultados');
});

test('el modelo puede devolver el JSON en bloque de codigo, con texto alrededor o con pasos numerados', opciones, async () => {
  for (const modo of ['bloque', 'texto', 'numerados']) {
    const { codigoHttp, datos } = await solicitar({ descripcion: `${CONSULTA_RELEVANTE} [modo:${modo}]` });
    assert.equal(codigoHttp, 200, modo);
    assert.equal(datos.estado, 'Respondida', modo);
    assert.ok(datos.pasos.length > 0, modo);
    for (const paso of datos.pasos) {
      assert.doesNotMatch(paso, /^\d+\.\s/, modo);
    }
  }
});

test('una salida no valida del modelo o una falla del modelo responde 502 controlado', opciones, async () => {
  for (const modo of ['malformado', 'vacio', 'sinPasos']) {
    const { codigoHttp, datos } = await solicitar({ descripcion: `${CONSULTA_RELEVANTE} [modo:${modo}]` });
    assert.equal(codigoHttp, 502, modo);
    assert.equal(datos.estado, 'Error', modo);
    assert.equal(datos.mensaje, 'El modelo de generacion devolvio una respuesta no valida', modo);
  }
  const cierre = await solicitar({ descripcion: `${CONSULTA_RELEVANTE} [modo:cierre]` });
  assert.equal(cierre.codigoHttp, 502);
  assert.equal(cierre.datos.mensaje, 'El modelo de generacion no esta disponible');
});

test('una falla del proveedor de embeddings responde 502 sin detalles internos', opciones, async () => {
  const { codigoHttp, datos } = await solicitar({ descripcion: `${CONSULTA_RELEVANTE} [modo:error500]` });
  assert.equal(codigoHttp, 502);
  assert.equal(datos.estado, 'Error');
  assert.match(datos.mensaje, /no esta disponible/);
});

test('una coleccion inexistente responde 502 con la indicacion de indexar primero', opciones, async () => {
  const { codigoHttp, datos } = await solicitar({ coleccion: 'coleccionQueNoExiste' });
  assert.equal(codigoHttp, 502);
  assert.match(datos.mensaje, /indexacion/);
});

test('las solicitudes invalidas responden 400 con el campo afectado', opciones, async () => {
  const casos = [
    [{ idConsulta: undefined }, 'idConsulta'],
    [{ idIncidente: 0 }, 'idIncidente'],
    [{ descripcion: '   ' }, 'descripcion'],
    [{ umbralSimilitud: 1.5 }, 'umbralSimilitud'],
    [{ limiteResultados: 2 }, 'limiteResultados'],
    [{ limiteResultados: 6 }, 'limiteResultados'],
    [{ coleccion: '../otra' }, 'coleccion'],
  ];
  for (const [parcial, campo] of casos) {
    const { codigoHttp, datos } = await solicitar(parcial);
    assert.equal(codigoHttp, 400, campo);
    assert.ok(datos.errores.some((error) => error.campo === campo), campo);
  }
});

test('sin token o con token incorrecto responde 401', opciones, async () => {
  assert.equal((await solicitar({}, 'token-incorrecto')).codigoHttp, 401);
  assert.equal((await solicitar({}, null)).codigoHttp, 401);
});

test('ninguna respuesta de error expone credenciales ni direcciones internas', opciones, async () => {
  const respuestas = [
    await solicitar({}, 'token-incorrecto'),
    await solicitar({ coleccion: 'coleccionQueNoExiste' }),
    await solicitar({ descripcion: `${CONSULTA_RELEVANTE} [modo:cierre]` }),
    await solicitar({ descripcion: `${CONSULTA_RELEVANTE} [modo:error500]` }),
  ];
  for (const { texto } of respuestas) {
    assert.doesNotMatch(texto, /localhost|127\.0\.0\.1|ECONNREFUSED|Bearer/);
    assert.ok(!texto.includes(entorno.N8N_TOKEN_SECRETO));
    if (entorno.PROVEEDOR_MODELO_API_KEY) {
      assert.ok(!texto.includes(entorno.PROVEEDOR_MODELO_API_KEY));
    }
  }
});
