import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirConexion, cargarVariablesDesdeArchivoEnv, leerConfiguracionConexion, raizRepositorio } from '../database/configuracionConexion.js';
import { ejecutarArchivoSql } from './ejecutarScriptSql.js';

const ARCHIVOS_DE_CARGA = [
  'src/database/seeds/datosCatalogos.sql',
  'src/database/seeds/datosArticulosConocimiento.sql',
  'src/database/seeds/datosIncidentesHistoricos.sql',
];

const ARCHIVO_DE_VERIFICACION = 'src/database/verificacion/verificarIntegridadDatos.sql';

export async function cargarDatosIniciales({ conexion, registrar = console.log }) {
  for (const rutaRelativa of ARCHIVOS_DE_CARGA) {
    await ejecutarArchivoSql({ conexion, rutaArchivo: path.resolve(raizRepositorio, rutaRelativa) });
    registrar(`Cargado ${rutaRelativa}`);
  }
  const { verificaciones } = await ejecutarArchivoSql({
    conexion,
    rutaArchivo: path.resolve(raizRepositorio, ARCHIVO_DE_VERIFICACION),
  });
  const incumplidas = verificaciones.filter(({ resultado }) => resultado !== 'Cumple');
  for (const { regla, resultado } of incumplidas) registrar(`${resultado.padEnd(10)} ${regla}`);
  registrar(`Verificaciones de integridad: ${verificaciones.length - incumplidas.length} de ${verificaciones.length} cumplen.`);
  return incumplidas.length === 0;
}

async function ejecutar() {
  cargarVariablesDesdeArchivoEnv();
  const conexion = await abrirConexion(leerConfiguracionConexion(), { multiplesSentencias: true });
  try {
    return (await cargarDatosIniciales({ conexion })) ? 0 : 1;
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
