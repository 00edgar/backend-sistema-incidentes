import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
import '../../src/configuracion/variablesEntorno.js';
import { separarEsquemaDeUrl } from '../../src/configuracion/clientePostgreSQL.js';

const carpetaMigraciones =
  process.env.RUTA_MIGRACIONES_BASE_DATOS ?? path.resolve(import.meta.dirname, '../../../base-datos-sistema-incidentes/migraciones');

export async function detectarMotivoDeOmision() {
  const urlBaseDatos = process.env.DATABASE_URL ?? '';
  if (!urlBaseDatos) return 'DATABASE_URL no esta definida';
  if (!existsSync(carpetaMigraciones)) {
    return `no se encontro la carpeta de migraciones (${carpetaMigraciones}); clone base-datos-sistema-incidentes o defina RUTA_MIGRACIONES_BASE_DATOS`;
  }
  const cliente = new pg.Client({ connectionString: separarEsquemaDeUrl(urlBaseDatos).urlConexion });
  try {
    await cliente.connect();
    await cliente.end();
    return null;
  } catch (error) {
    return `PostgreSQL no responde: ${error.message}`;
  }
}

export async function prepararEsquemaDePrueba() {
  const { urlConexion } = separarEsquemaDeUrl(process.env.DATABASE_URL);
  const esquema = `pruebas_backend_${process.pid}_${Date.now()}`;
  const cliente = new pg.Client({ connectionString: urlConexion });
  await cliente.connect();
  await cliente.query(`CREATE SCHEMA "${esquema}"`);
  await cliente.query(`SET search_path TO "${esquema}"`);
  const archivos = (await readdir(carpetaMigraciones)).filter((nombre) => nombre.endsWith('.sql')).sort();
  for (const archivo of archivos) {
    const contenido = (await readFile(path.join(carpetaMigraciones, archivo), 'utf8')).replace(/^﻿/, '');
    await cliente.query(contenido);
  }
  const url = new URL(urlConexion);
  url.searchParams.set('schema', esquema);
  return {
    esquema,
    urlBaseDatos: url.toString(),
    consultaDirecta: (sentencia, parametros = []) => cliente.query(sentencia, parametros),
    liberar: async () => {
      await cliente.query(`DROP SCHEMA IF EXISTS "${esquema}" CASCADE`);
      await cliente.end();
    },
  };
}

export function crearConfiguracionBaseDatos(urlBaseDatos) {
  return {
    url: urlBaseDatos,
    conexionesMaximas: 5,
    timeoutConexionMilisegundos: 2000,
    timeoutConsultaMilisegundos: 10000,
  };
}
