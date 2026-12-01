import assert from 'node:assert/strict';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { ejecutarArchivoSql } from '../../src/commands/ejecutarScriptSql.js';
import { raizRepositorio } from '../../src/database/configuracionConexion.js';
import { prepararBaseDatosDePrueba } from '../ayudantes/baseDatosDePruebaModelo.js';

const rutaSemilla = path.join(raizRepositorio, 'src/database/seeds', 'datosArticulosConocimiento.sql');
const rutaVerificacion = path.join(raizRepositorio, 'src/database/verificacion', 'verificarArticulosConocimiento.sql');

describe('articulos de conocimiento en MySQL real', () => {
  let entorno;

  before(async () => {
    entorno = await prepararBaseDatosDePrueba();
  });

  after(async () => {
    if (entorno.disponible) await entorno.limpiar();
  });

  async function contarArticulos() {
    const [[{ total }]] = await entorno.conexion.query('SELECT COUNT(*) AS total FROM articulos_conocimiento');
    return Number(total);
  }

  test('la carga es idempotente', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    await ejecutarArchivoSql({ conexion: entorno.conexion, rutaArchivo: rutaSemilla });
    await ejecutarArchivoSql({ conexion: entorno.conexion, rutaArchivo: rutaSemilla });
    assert.equal(await contarArticulos(), 25);
  });

  test('la verificacion cumple todas las reglas', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    await ejecutarArchivoSql({ conexion: entorno.conexion, rutaArchivo: rutaSemilla });
    const { verificaciones } = await ejecutarArchivoSql({ conexion: entorno.conexion, rutaArchivo: rutaVerificacion });
    assert.equal(verificaciones.length, 13);
    assert.deepEqual(verificaciones.filter(({ resultado }) => resultado !== 'Cumple'), []);
  });

  test('la verificacion detecta articulos faltantes', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    await ejecutarArchivoSql({ conexion: entorno.conexion, rutaArchivo: rutaSemilla });
    await entorno.conexion.query('DELETE FROM articulos_conocimiento WHERE id = 25');
    const { verificaciones } = await ejecutarArchivoSql({ conexion: entorno.conexion, rutaArchivo: rutaVerificacion });
    const reglasIncumplidas = verificaciones.filter(({ resultado }) => resultado === 'No cumple').map(({ regla }) => regla);
    assert.ok(reglasIncumplidas.includes('Hay 25 articulos'));
  });

  test('los campos descriptivos tienen contenido suficiente', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    await ejecutarArchivoSql({ conexion: entorno.conexion, rutaArchivo: rutaSemilla });
    const [[{ cortos }]] = await entorno.conexion.query(
      'SELECT COUNT(*) AS cortos FROM articulos_conocimiento WHERE CHAR_LENGTH(problema) < 20 OR CHAR_LENGTH(sintomas) < 20 OR CHAR_LENGTH(causa) < 20 OR CHAR_LENGTH(solucion) < 40',
    );
    assert.equal(Number(cortos), 0);
  });
});
