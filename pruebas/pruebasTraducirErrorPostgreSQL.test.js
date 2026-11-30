import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { traducirErrorPostgreSQL } from '../src/adaptadores/salida/persistencia/postgresql/traducirErrorPostgreSQL.js';
import { ErrorBaseDeDatosNoDisponible } from '../src/dominio/errores/errorBaseDeDatosNoDisponible.js';
import { ErrorDeValidacion } from '../src/dominio/errores/errorDeValidacion.js';
import { ErrorNoEncontrado } from '../src/dominio/errores/errorNoEncontrado.js';
import { ErrorReglaDeNegocio } from '../src/dominio/errores/errorReglaDeNegocio.js';

function errorDePostgreSQL(codigo, extras = {}) {
  return Object.assign(new Error(`error ${codigo}`), { code: codigo, ...extras });
}

describe('traducirErrorPostgreSQL', () => {
  it('traduce una llave unica duplicada a 409 con el nombre de la restriccion', () => {
    const error = traducirErrorPostgreSQL(errorDePostgreSQL('23505', { constraint: 'Usuario_correo_key', table: 'Usuario' }));
    assert.ok(error instanceof ErrorReglaDeNegocio);
    assert.equal(error.codigoHttp, 409);
    assert.equal(error.detalles.restriccion, 'Usuario_correo_key');
  });

  it('traduce una llave foranea violada a 409', () => {
    const error = traducirErrorPostgreSQL(errorDePostgreSQL('23503', { constraint: 'Incidente_idCategoria_fkey' }));
    assert.ok(error instanceof ErrorReglaDeNegocio);
    assert.equal(error.codigoHttp, 409);
  });

  for (const codigo of ['23502', '23514', '22P02', '22001']) {
    it(`traduce el codigo ${codigo} a 400`, () => {
      const error = traducirErrorPostgreSQL(errorDePostgreSQL(codigo));
      assert.ok(error instanceof ErrorDeValidacion);
      assert.equal(error.codigoHttp, 400);
    });
  }

  for (const codigo of ['ECONNREFUSED', 'ETIMEDOUT', '57P01', '08006', '53300']) {
    it(`traduce el codigo de conexion ${codigo} a 503`, () => {
      const error = traducirErrorPostgreSQL(errorDePostgreSQL(codigo));
      assert.ok(error instanceof ErrorBaseDeDatosNoDisponible);
      assert.equal(error.codigoHttp, 503);
      assert.equal(error.codigoError, 'BASE_DE_DATOS_NO_DISPONIBLE');
    });
  }

  it('traduce una tabla inexistente a 503 con instruccion de migrar', () => {
    const error = traducirErrorPostgreSQL(errorDePostgreSQL('42P01'));
    assert.ok(error instanceof ErrorBaseDeDatosNoDisponible);
    assert.match(error.message, /migraciones/);
  });

  it('traduce una consulta cancelada por tiempo a 503', () => {
    assert.equal(traducirErrorPostgreSQL(errorDePostgreSQL('57014')).codigoHttp, 503);
  });

  it('traduce errores de pg sin codigo que indican conexion perdida', () => {
    const error = traducirErrorPostgreSQL(new Error('Connection terminated due to connection timeout'));
    assert.ok(error instanceof ErrorBaseDeDatosNoDisponible);
  });

  it('no altera los errores de dominio', () => {
    const original = new ErrorNoEncontrado('no existe');
    assert.equal(traducirErrorPostgreSQL(original), original);
  });

  it('deja pasar los errores desconocidos sin traducir', () => {
    const original = errorDePostgreSQL('42601');
    assert.equal(traducirErrorPostgreSQL(original), original);
  });

  it('no filtra el texto SQL ni los valores en los mensajes traducidos', () => {
    const error = traducirErrorPostgreSQL(
      errorDePostgreSQL('23505', { detail: 'Key (correo)=(secreto@empresa.com) already exists.', constraint: 'Usuario_correo_key' }),
    );
    assert.equal(JSON.stringify(error.detalles).includes('secreto'), false);
    assert.equal(error.message.includes('secreto'), false);
  });
});
