import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

const VERSION_MINIMA_MYSQL = [8, 0, 16];
const TIEMPO_MAXIMO_MILISEGUNDOS = 5000;

function versionMySqlEsSuficiente(textoVersion) {
  const partes = textoVersion.split(/[.-]/).slice(0, 3).map(Number);
  for (let posicion = 0; posicion < VERSION_MINIMA_MYSQL.length; posicion += 1) {
    if ((partes[posicion] || 0) > VERSION_MINIMA_MYSQL[posicion]) return true;
    if ((partes[posicion] || 0) < VERSION_MINIMA_MYSQL[posicion]) return false;
  }
  return true;
}

export async function verificarMySql(entorno, { conectar = mysql.createConnection } = {}) {
  const host = entorno.MYSQL_HOST || '127.0.0.1';
  const puerto = Number(entorno.MYSQL_PUERTO || 3306);
  if (!entorno.MYSQL_USUARIO || !entorno.MYSQL_BASE_DATOS) {
    return { servicio: 'MySQL', cumple: false, detalle: 'Definir MYSQL_USUARIO y MYSQL_BASE_DATOS en .env' };
  }
  let conexion;
  try {
    conexion = await conectar({
      host,
      port: puerto,
      user: entorno.MYSQL_USUARIO,
      password: entorno.MYSQL_CLAVE || '',
      database: entorno.MYSQL_BASE_DATOS,
      connectTimeout: TIEMPO_MAXIMO_MILISEGUNDOS,
      allowPublicKeyRetrieval: ['127.0.0.1', 'localhost', '::1'].includes(host),
    });
    const [[datos]] = await conexion.query('SELECT VERSION() AS version, DATABASE() AS baseDatos');
    if (!versionMySqlEsSuficiente(datos.version)) {
      return { servicio: 'MySQL', cumple: false, detalle: `version ${datos.version}, se requiere 8.0.16 o superior` };
    }
    return { servicio: 'MySQL', cumple: true, detalle: `${host}:${puerto}, base ${datos.baseDatos}, version ${datos.version}` };
  } catch (error) {
    return { servicio: 'MySQL', cumple: false, detalle: `${host}:${puerto} no responde (${error.code || error.message})` };
  } finally {
    if (conexion) await conexion.end();
  }
}

export async function verificarServicioHttp(servicio, urlBase, { consultar = fetch } = {}) {
  const urlSalud = `${String(urlBase).replace(/\/+$/, '')}/healthz`;
  try {
    const respuesta = await consultar(urlSalud, { signal: AbortSignal.timeout(TIEMPO_MAXIMO_MILISEGUNDOS) });
    if (!respuesta.ok) return { servicio, cumple: false, detalle: `${urlSalud} respondio ${respuesta.status}` };
    return { servicio, cumple: true, detalle: `${urlSalud} responde` };
  } catch (error) {
    return { servicio, cumple: false, detalle: `${urlSalud} no responde (${error.cause?.code || error.name})` };
  }
}

export async function verificarInfraestructura(entorno, dependencias = {}) {
  return Promise.all([
    verificarMySql(entorno, dependencias.mysql),
    verificarServicioHttp('Qdrant', entorno.QDRANT_URL || 'http://localhost:6333', dependencias.http),
    verificarServicioHttp('n8n', entorno.N8N_URL_BASE || 'http://localhost:5678', dependencias.http),
  ]);
}

export function formatearResultado({ servicio, cumple, detalle }) {
  return `${cumple ? 'Cumple    ' : 'No cumple '} ${servicio}: ${detalle}`;
}

async function ejecutar() {
  const carpetaActual = path.dirname(fileURLToPath(import.meta.url));
  dotenv.config({ path: path.resolve(carpetaActual, '../../../.env') });
  const resultados = await verificarInfraestructura(process.env);
  for (const resultado of resultados) console.log(formatearResultado(resultado));
  return resultados.every(({ cumple }) => cumple) ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  ejecutar().then((codigoSalida) => process.exit(codigoSalida));
}
