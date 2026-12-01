import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

const carpetaActual = path.dirname(fileURLToPath(import.meta.url));
export const raizRepositorio = path.resolve(carpetaActual, '../..');

export function cargarVariablesDesdeArchivoEnv() {
  dotenv.config({ path: path.join(raizRepositorio, '.env') });
}

export function leerConfiguracionConexion(entorno = process.env) {
  return {
    host: entorno.MYSQL_HOST || '127.0.0.1',
    puerto: Number(entorno.MYSQL_PUERTO || 3306),
    usuario: entorno.MYSQL_USUARIO || '',
    clave: entorno.MYSQL_CLAVE || '',
    baseDatos: entorno.MYSQL_BASE_DATOS || '',
  };
}

const HOSTS_LOCALES = new Set(['127.0.0.1', 'localhost', '::1']);

export async function abrirConexion(configuracion, { multiplesSentencias = false, conBaseDatos = true } = {}) {
  return mysql.createConnection({
    host: configuracion.host,
    port: configuracion.puerto,
    user: configuracion.usuario,
    password: configuracion.clave,
    database: conBaseDatos ? configuracion.baseDatos || undefined : undefined,
    multipleStatements: multiplesSentencias,
    charset: 'utf8mb4',
    timezone: 'Z',
    connectTimeout: 10000,
    allowPublicKeyRetrieval: HOSTS_LOCALES.has(configuracion.host),
  });
}
