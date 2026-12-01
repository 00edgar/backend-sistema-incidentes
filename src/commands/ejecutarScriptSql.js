import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirConexion, cargarVariablesDesdeArchivoEnv, leerConfiguracionConexion, raizRepositorio } from '../database/configuracionConexion.js';

export async function ejecutarArchivoSql({ conexion, rutaArchivo }) {
  const contenidoSql = await readFile(rutaArchivo, 'utf8');
  if (contenidoSql.trim() === '') return { verificaciones: [] };
  const [resultados] = await conexion.query(contenidoSql);
  const conjuntosDeResultados = Array.isArray(resultados) && Array.isArray(resultados[0]) ? resultados : [resultados];
  const verificaciones = conjuntosDeResultados
    .filter(Array.isArray)
    .flat()
    .filter((fila) => fila && typeof fila === 'object' && 'resultado' in fila);
  return { verificaciones };
}

async function ejecutar() {
  const rutaRelativa = process.argv[2];
  if (!rutaRelativa) {
    console.error('Uso: node src/commands/ejecutarScriptSql.js <archivo.sql>');
    return 1;
  }
  cargarVariablesDesdeArchivoEnv();
  const configuracion = leerConfiguracionConexion();
  const conexion = await abrirConexion(configuracion, { multiplesSentencias: true });
  try {
    const { verificaciones } = await ejecutarArchivoSql({ conexion, rutaArchivo: path.resolve(raizRepositorio, rutaRelativa) });
    for (const { regla, resultado } of verificaciones) console.log(`${resultado.padEnd(10)} ${regla}`);
    if (verificaciones.length === 0) console.log(`Ejecutado ${rutaRelativa}`);
    return verificaciones.some(({ resultado }) => resultado !== 'Cumple') ? 1 : 0;
  } finally {
    await conexion.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  ejecutar().then((codigoSalida) => process.exit(codigoSalida)).catch((error) => {
    console.error(`No cumple: ${error.message}`);
    process.exit(1);
  });
}
