import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export async function indexarColeccionDePrueba({ entorno, coleccion }) {
  if (!coleccion) {
    throw new Error('Indicar el nombre de la coleccion de prueba');
  }
  if (coleccion === entorno.QDRANT_COLECCION) {
    throw new Error('Esta herramienta no puede escribir en la coleccion real; usar otro nombre');
  }
  await fetch(`${entorno.QDRANT_URL}/collections/${coleccion}`, { method: 'DELETE' });
  const respuesta = await fetch(entorno.N8N_URL_WEBHOOK_INDEXACION, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-token-secreto': entorno.N8N_TOKEN_SECRETO },
    body: JSON.stringify({ modo: 'indexarTodos', coleccion }),
    signal: AbortSignal.timeout(120000),
  });
  const texto = await respuesta.text();
  if (!respuesta.ok) {
    throw new Error(`La indexacion respondio ${respuesta.status}: ${texto}`);
  }
  return { coleccion, ...JSON.parse(texto) };
}

const esEjecucionDirecta = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (esEjecucionDirecta) {
  const carpetaActual = path.dirname(fileURLToPath(import.meta.url));
  dotenv.config({ path: path.resolve(carpetaActual, '../../../.env') });
  const indiceArgumento = process.argv.indexOf('--coleccion');
  const coleccion = indiceArgumento >= 0 ? process.argv[indiceArgumento + 1] : undefined;
  const resultado = await indexarColeccionDePrueba({ entorno: process.env, coleccion });
  console.log(`Coleccion ${resultado.coleccion}: ${resultado.indexados} articulos indexados`);
}
