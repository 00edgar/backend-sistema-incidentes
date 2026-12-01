import http from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { DIMENSIONES_EMBEDDING, generarEmbeddingLexico } from './generadorEmbeddingsLexicos.js';

const MODELO_LOCAL = 'embeddings-lexicos-local';
const MODELO_GENERACION_LOCAL = 'generacion-local-de-pruebas';
const TAMANO_MAXIMO_CUERPO_BYTES = 1_000_000;
const MARCADOR_MODO = /\[modo:([a-zA-Z0-9]+)\]/;
const estadisticas = { llamadasGeneracion: 0 };

function leerCuerpo(peticion) {
  return new Promise((resolver, rechazar) => {
    const fragmentos = [];
    let tamanoAcumulado = 0;
    peticion.on('data', (fragmento) => {
      tamanoAcumulado += fragmento.length;
      if (tamanoAcumulado > TAMANO_MAXIMO_CUERPO_BYTES) {
        rechazar(new Error('cuerpo demasiado grande'));
        peticion.destroy();
        return;
      }
      fragmentos.push(fragmento);
    });
    peticion.on('end', () => resolver(Buffer.concat(fragmentos).toString('utf8')));
    peticion.on('error', rechazar);
  });
}

function responderJson(respuesta, codigo, cuerpo) {
  respuesta.writeHead(codigo, { 'content-type': 'application/json' });
  respuesta.end(JSON.stringify(cuerpo));
}

function responderError(respuesta, codigo, mensaje) {
  responderJson(respuesta, codigo, { error: { message: mensaje, type: 'invalid_request_error' } });
}

async function atenderEmbeddings(peticion, respuesta) {
  let solicitud;
  try {
    solicitud = JSON.parse(await leerCuerpo(peticion));
  } catch {
    responderError(respuesta, 400, 'El cuerpo debe ser JSON valido');
    return;
  }
  const entradas = Array.isArray(solicitud?.input) ? solicitud.input : [solicitud?.input];
  if (entradas.length === 0 || entradas.some((entrada) => typeof entrada !== 'string')) {
    responderError(respuesta, 400, 'input debe ser un texto o una lista de textos');
    return;
  }
  if (entradas.some((entrada) => MARCADOR_MODO.exec(entrada)?.[1] === 'error500')) {
    responderError(respuesta, 500, 'Fallo simulado del modelo de embeddings');
    return;
  }
  const embeddings = entradas.map((entrada) => generarEmbeddingLexico(entrada));
  if (embeddings.some((embedding) => embedding === null)) {
    responderError(respuesta, 400, 'input no contiene palabras con significado');
    return;
  }
  responderJson(respuesta, 200, {
    object: 'list',
    model: solicitud.model || MODELO_LOCAL,
    data: embeddings.map((embedding, indice) => ({ object: 'embedding', index: indice, embedding })),
    usage: { prompt_tokens: 0, total_tokens: 0 },
  });
}

function extraerTitulosYSoluciones(contenidoUsuario) {
  const titulos = [...contenidoUsuario.matchAll(/^Articulo \d+: (.*)$/gm)].map((coincidencia) => coincidencia[1]);
  const soluciones = [...contenidoUsuario.matchAll(/^Solucion: (.*)$/gm)].map((coincidencia) => coincidencia[1].replace(MARCADOR_MODO, '').trim());
  return titulos.map((titulo, indice) => ({ titulo, solucion: soluciones[indice] ?? '' }));
}

function construirContenidoValido(contenidoUsuario) {
  const articulos = extraerTitulosYSoluciones(contenidoUsuario);
  const pasos = articulos.map((articulo) => articulo.solucion).filter((solucion) => solucion.length > 0);
  return {
    solucionSugerida: `Aplicar lo indicado en: ${articulos.map((articulo) => articulo.titulo).join('; ')}`,
    pasos,
  };
}

function contenidoSegunModo(modo, contenidoUsuario) {
  const valido = construirContenidoValido(contenidoUsuario);
  switch (modo) {
    case 'bloque':
      return `\`\`\`json\n${JSON.stringify(valido)}\n\`\`\``;
    case 'texto':
      return `Respuesta sugerida:\n${JSON.stringify(valido)}\nEspero que sirva.`;
    case 'malformado':
      return '{"solucionSugerida": "incompleta", "pasos": [';
    case 'vacio':
      return '';
    case 'sinPasos':
      return JSON.stringify({ solucionSugerida: valido.solucionSugerida, pasos: [] });
    case 'numerados':
      return JSON.stringify({ ...valido, pasos: valido.pasos.map((paso, indice) => `${indice + 1}. ${paso}`) });
    default:
      return JSON.stringify(valido);
  }
}

async function atenderGeneracion(peticion, respuesta) {
  let solicitud;
  try {
    solicitud = JSON.parse(await leerCuerpo(peticion));
  } catch {
    responderError(respuesta, 400, 'El cuerpo debe ser JSON valido');
    return;
  }
  if (!Array.isArray(solicitud?.messages) || solicitud.messages.length === 0) {
    responderError(respuesta, 400, 'messages debe ser una lista con mensajes');
    return;
  }
  estadisticas.llamadasGeneracion += 1;
  const contenidoUsuario = [...solicitud.messages].reverse().find((mensaje) => mensaje.role === 'user')?.content ?? '';
  const modo = contenidoUsuario.match(MARCADOR_MODO)?.[1] ?? 'valido';
  if (modo === 'error500') {
    responderError(respuesta, 500, 'Fallo simulado del modelo');
    return;
  }
  if (modo === 'cierre') {
    peticion.socket.destroy();
    return;
  }
  responderJson(respuesta, 200, {
    id: `generacion-local-${estadisticas.llamadasGeneracion}`,
    object: 'chat.completion',
    model: solicitud.model || MODELO_GENERACION_LOCAL,
    choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: contenidoSegunModo(modo, contenidoUsuario) } }],
    usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
  });
}

export function crearServidorEmbeddingsLocal() {
  return http.createServer(async (peticion, respuesta) => {
    const ruta = new URL(peticion.url, 'http://localhost').pathname;
    if (peticion.method === 'GET' && ruta === '/salud') {
      responderJson(respuesta, 200, { estado: 'ok', modelo: MODELO_LOCAL, dimensiones: DIMENSIONES_EMBEDDING, llamadasGeneracion: estadisticas.llamadasGeneracion });
      return;
    }
    if (peticion.method === 'POST' && ruta === '/v1/embeddings') {
      await atenderEmbeddings(peticion, respuesta);
      return;
    }
    if (peticion.method === 'POST' && ruta === '/v1/chat/completions') {
      await atenderGeneracion(peticion, respuesta);
      return;
    }
    responderError(respuesta, 404, 'Ruta no encontrada');
  });
}

const esEjecucionDirecta = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (esEjecucionDirecta) {
  const puerto = Number(process.env.PROVEEDOR_MODELO_LOCAL_PUERTO ?? 8081);
  crearServidorEmbeddingsLocal().listen(puerto, '127.0.0.1', () => {
    console.log(`Proveedor de embeddings local escuchando en http://127.0.0.1:${puerto}`);
  });
}
