import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { traducirErrorBaseDatos } from '../src/adaptadores/salida/persistencia/mysql/traductorErroresMySql.js';
import { ErrorBaseDatosNoDisponible } from '../src/dominio/errores/errorBaseDatosNoDisponible.js';
import { ErrorConflictoDeDatos } from '../src/dominio/errores/errorConflictoDeDatos.js';
import { ErrorIntegridadDeDatos } from '../src/dominio/errores/errorIntegridadDeDatos.js';
import { ErrorNoEncontrado } from '../src/dominio/errores/errorNoEncontrado.js';

function errorConCodigo(codigo) {
  const error = new Error(`falla ${codigo} con detalle interno SELECT * FROM usuarios`);
  error.code = codigo;
  return error;
}

describe('traductor de errores de MySQL', () => {
  const casosDeConflicto = ['ER_DUP_ENTRY', 'ER_ROW_IS_REFERENCED', 'ER_ROW_IS_REFERENCED_2'];
  const casosDeIntegridad = [
    'ER_NO_REFERENCED_ROW', 'ER_NO_REFERENCED_ROW_2', 'ER_CHECK_CONSTRAINT_VIOLATED', 'ER_BAD_NULL_ERROR', 'ER_NO_DEFAULT_FOR_FIELD',
    'ER_DATA_TOO_LONG', 'WARN_DATA_TRUNCATED', 'ER_TRUNCATED_WRONG_VALUE', 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD', 'ER_WARN_DATA_OUT_OF_RANGE', 'ER_DATA_OUT_OF_RANGE',
  ];
  const casosDeNoDisponibilidad = [
    'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'EPIPE', 'EHOSTUNREACH', 'PROTOCOL_CONNECTION_LOST',
    'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR', 'PROTOCOL_SEQUENCE_TIMEOUT', 'POOL_CLOSED', 'ER_ACCESS_DENIED_ERROR', 'ER_DBACCESS_DENIED_ERROR',
    'ER_BAD_DB_ERROR', 'ER_CON_COUNT_ERROR', 'ER_SERVER_SHUTDOWN', 'ER_QUERY_INTERRUPTED', 'ER_LOCK_WAIT_TIMEOUT', 'ER_LOCK_DEADLOCK',
  ];

  for (const codigo of casosDeConflicto) {
    test(`${codigo} se traduce en conflicto 409`, () => {
      const traducido = traducirErrorBaseDatos(errorConCodigo(codigo));
      assert.ok(traducido instanceof ErrorConflictoDeDatos);
      assert.equal(traducido.codigoHttp, 409);
      assert.equal(traducido.codigoError, 'CONFLICTO_DE_DATOS');
    });
  }

  for (const codigo of casosDeIntegridad) {
    test(`${codigo} se traduce en integridad 400`, () => {
      const traducido = traducirErrorBaseDatos(errorConCodigo(codigo));
      assert.ok(traducido instanceof ErrorIntegridadDeDatos);
      assert.equal(traducido.codigoHttp, 400);
      assert.equal(traducido.codigoError, 'INTEGRIDAD_DE_DATOS');
    });
  }

  for (const codigo of casosDeNoDisponibilidad) {
    test(`${codigo} se traduce en base de datos no disponible 503`, () => {
      const traducido = traducirErrorBaseDatos(errorConCodigo(codigo));
      assert.ok(traducido instanceof ErrorBaseDatosNoDisponible);
      assert.equal(traducido.codigoHttp, 503);
      assert.equal(traducido.codigoError, 'BASE_DE_DATOS_NO_DISPONIBLE');
    });
  }

  test('el mensaje traducido no filtra el SQL ni el texto interno del motor', () => {
    for (const codigo of [...casosDeConflicto, ...casosDeIntegridad, ...casosDeNoDisponibilidad]) {
      const traducido = traducirErrorBaseDatos(errorConCodigo(codigo));
      assert.doesNotMatch(traducido.message, /SELECT|usuarios|falla/);
    }
  });

  test('el pool cerrado se reconoce por su mensaje', () => {
    assert.ok(traducirErrorBaseDatos(new Error('Pool is closed.')) instanceof ErrorBaseDatosNoDisponible);
  });

  test('un error de dominio pasa sin cambios', () => {
    const original = new ErrorNoEncontrado('no existe');
    assert.equal(traducirErrorBaseDatos(original), original);
  });

  test('un error desconocido pasa sin cambios para que responda 500', () => {
    const original = errorConCodigo('ER_ALGO_RARO');
    assert.equal(traducirErrorBaseDatos(original), original);
  });

  test('un valor nulo o sin codigo no provoca fallas', () => {
    assert.equal(traducirErrorBaseDatos(null), null);
    const sinCodigo = new Error('x');
    assert.equal(traducirErrorBaseDatos(sinCodigo), sinCodigo);
  });
});
