import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const TEXTO_DE_PRUEBA = 'El equipo no enciende al presionar el boton de poder';
const TIEMPO_LIMITE_MILISEGUNDOS = 15000;

export function leerConfiguracionProveedor(entorno) {
  const urlBase = (entorno.PROVEEDOR_MODELO_URL_BASE ?? '').replace(/\/+$/, '');
  const modelo = entorno.PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS ?? '';
  if (!urlBase) {
    throw new Error('Definir PROVEEDOR_MODELO_URL_BASE en .env');
  }
  if (!modelo) {
    throw new Error('Definir PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS en .env');
  }
  return { urlBase, modelo, claveApi: entorno.PROVEEDOR_MODELO_API_KEY ?? '' };
}

export async function probarEmbedding(entorno, solicitar = fetch) {
  const { urlBase, modelo, claveApi } = leerConfiguracionProveedor(entorno);
  let respuesta;
  try {
    respuesta = await solicitar(`${urlBase}/v1/embeddings`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${claveApi || 'sin-clave'}`,
      },
      body: JSON.stringify({ model: modelo, input: [TEXTO_DE_PRUEBA] }),
      signal: AbortSignal.timeout(TIEMPO_LIMITE_MILISEGUNDOS),
    });
  } catch (error) {
    throw new Error(`No se pudo contactar al proveedor en ${urlBase}: ${error.message}`);
  }
  if (!respuesta.ok) {
    throw new Error(`El proveedor respondio ${respuesta.status}`);
  }
  const cuerpo = await respuesta.json().catch(() => null);
  const vector = cuerpo?.data?.[0]?.embedding;
  if (!Array.isArray(vector) || vector.length === 0 || !vector.every(Number.isFinite)) {
    throw new Error('El proveedor no devolvio un vector numerico');
  }
  return { modelo, dimensiones: vector.length };
}

const esEjecucionDirecta = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (esEjecucionDirecta) {
  dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../.env') });
  try {
    const resultado = await probarEmbedding(process.env);
    console.log(`Cumple     Proveedor de modelos: ${resultado.modelo}, ${resultado.dimensiones} dimensiones`);
  } catch (error) {
    console.log(`No cumple  Proveedor de modelos: ${error.message}`);
    process.exitCode = 1;
  }
}
