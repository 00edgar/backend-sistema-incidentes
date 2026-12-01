import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import {
  aplicarMigraciones,
  calcularChecksum,
  consultarEstadoMigraciones,
  ErrorMigracion,
  leerMigracionesDeCarpeta,
} from '../../src/database/ejecutorMigraciones.js';
import { carpetaMigraciones, prepararBaseDatosDePrueba } from '../ayudantes/baseDatosDePruebaModelo.js';

describe('lectura de migraciones sin base de datos', () => {
  test('el checksum ignora la diferencia entre saltos de linea de Windows y Linux', () => {
    assert.equal(calcularChecksum('SELECT 1;\r\nSELECT 2;'), calcularChecksum('SELECT 1;\nSELECT 2;'));
  });

  test('el checksum cambia cuando cambia el contenido', () => {
    assert.notEqual(calcularChecksum('SELECT 1;'), calcularChecksum('SELECT 2;'));
  });

  test('las migraciones del repositorio estan ordenadas, numeradas y sin repetidos', async () => {
    const migraciones = await leerMigracionesDeCarpeta(carpetaMigraciones);
    assert.ok(migraciones.length >= 4);
    assert.deepEqual(migraciones.map((m) => m.nombre), [...migraciones.map((m) => m.nombre)].sort());
    migraciones.forEach((migracion) => assert.match(migracion.checksum, /^[0-9a-f]{64}$/));
  });

  test('rechaza un archivo con nombre que no cumple el formato', async () => {
    const carpeta = await mkdtemp(path.join(os.tmpdir(), 'migraciones-'));
    await writeFile(path.join(carpeta, 'crear_tabla.sql'), 'SELECT 1;');
    await assert.rejects(() => leerMigracionesDeCarpeta(carpeta), (error) => error instanceof ErrorMigracion && error.codigo === 'NOMBRE_INVALIDO');
  });

  test('rechaza numeros de migracion repetidos', async () => {
    const carpeta = await mkdtemp(path.join(os.tmpdir(), 'migraciones-'));
    await writeFile(path.join(carpeta, '001_primera.sql'), 'SELECT 1;');
    await writeFile(path.join(carpeta, '001_segunda.sql'), 'SELECT 1;');
    await assert.rejects(() => leerMigracionesDeCarpeta(carpeta), (error) => error.codigo === 'NUMERO_REPETIDO');
  });
});

describe('ejecutor de migraciones contra MySQL real', () => {
  let entorno;

  before(async () => {
    entorno = await prepararBaseDatosDePrueba({ aplicarModelo: false });
  });

  after(async () => {
    if (entorno.disponible) await entorno.limpiar();
  });

  test('aplica todas las migraciones en una base limpia y las registra', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const resultado = await aplicarMigraciones({ conexion: entorno.conexion, carpetaMigraciones });
    assert.equal(resultado.aplicadas.length, 4);
    assert.equal(resultado.omitidas.length, 0);
    const [tablas] = await entorno.conexion.query('SHOW TABLES');
    const nombresTablas = tablas.map((fila) => Object.values(fila)[0]).sort();
    assert.deepEqual(nombresTablas, [
      'articulos_conocimiento', 'calificaciones', 'categorias', 'consultas_asistente', 'fuentes_respuesta',
      'incidentes', 'registro_migraciones', 'respuestas_asistente', 'usuarios',
    ]);
  });

  test('una segunda ejecucion no cambia nada (idempotencia)', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const resultado = await aplicarMigraciones({ conexion: entorno.conexion, carpetaMigraciones });
    assert.equal(resultado.aplicadas.length, 0);
    assert.equal(resultado.omitidas.length, 4);
    const estados = await consultarEstadoMigraciones({ conexion: entorno.conexion, carpetaMigraciones });
    assert.ok(estados.every((estado) => estado.estado === 'Aplicada'));
  });

  test('detecta una migracion aplicada cuyo contenido fue modificado (checksum)', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const carpeta = await mkdtemp(path.join(os.tmpdir(), 'migraciones-'));
    await writeFile(path.join(carpeta, '001_tablaUno.sql'), 'CREATE TABLE IF NOT EXISTS tabla_uno (id INT) ENGINE=InnoDB;');
    await aplicarMigraciones({ conexion: entorno.conexion, carpetaMigraciones: carpeta });
    await writeFile(path.join(carpeta, '001_tablaUno.sql'), 'CREATE TABLE IF NOT EXISTS tabla_uno (id INT, extra INT) ENGINE=InnoDB;');
    await assert.rejects(
      () => aplicarMigraciones({ conexion: entorno.conexion, carpetaMigraciones: carpeta }),
      (error) => error instanceof ErrorMigracion && error.codigo === 'CHECKSUM_DISTINTO' && error.migracion === '001_tablaUno.sql',
    );
    const estados = await consultarEstadoMigraciones({ conexion: entorno.conexion, carpetaMigraciones: carpeta });
    assert.equal(estados[0].estado, 'Modificada');
  });

  test('una migracion con SQL invalido falla sin quedar registrada y las siguientes no se aplican', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const carpeta = await mkdtemp(path.join(os.tmpdir(), 'migraciones-'));
    await writeFile(path.join(carpeta, '001_correcta.sql'), 'CREATE TABLE IF NOT EXISTS tabla_correcta (id INT) ENGINE=InnoDB;');
    await writeFile(path.join(carpeta, '002_rota.sql'), 'CREATE TABLE tabla_rota (id INT, FOREIGN KEY (id) REFERENCES no_existe (id));');
    await writeFile(path.join(carpeta, '003_posterior.sql'), 'CREATE TABLE IF NOT EXISTS tabla_posterior (id INT) ENGINE=InnoDB;');
    await assert.rejects(
      () => aplicarMigraciones({ conexion: entorno.conexion, carpetaMigraciones: carpeta }),
      (error) => error.codigo === 'FALLO_SQL' && error.migracion === '002_rota.sql',
    );
    const [registradas] = await entorno.conexion.query("SELECT nombre FROM registro_migraciones WHERE nombre IN ('001_correcta.sql', '002_rota.sql', '003_posterior.sql') ORDER BY nombre");
    assert.deepEqual(registradas.map((fila) => fila.nombre), ['001_correcta.sql']);
    const [posterior] = await entorno.conexion.query("SHOW TABLES LIKE 'tabla_posterior'");
    assert.equal(posterior.length, 0);
  });

  test('libera el bloqueo aunque una migracion falle', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const [[estadoBloqueo]] = await entorno.conexion.query("SELECT IS_FREE_LOCK('migraciones_sistema_incidentes') AS libre");
    assert.equal(Number(estadoBloqueo.libre), 1);
  });
});
