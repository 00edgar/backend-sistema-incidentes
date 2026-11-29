import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  IDENTIFICADOR_CREDENCIAL_POSTGRES,
  NOMBRE_CREDENCIAL_POSTGRES,
  armarCredencialPostgres,
} from '../scripts/infraestructuraLocal/armarCredencialPostgresN8n.js';

test('arma la credencial de n8n a partir de DATABASE_URL', () => {
  const [credencial] = armarCredencialPostgres('postgresql://incidentes_app:clave@localhost:5433/incidentes?schema=public');
  assert.equal(credencial.id, IDENTIFICADOR_CREDENCIAL_POSTGRES);
  assert.equal(credencial.name, NOMBRE_CREDENCIAL_POSTGRES);
  assert.equal(credencial.type, 'postgres');
  assert.deepEqual(
    { host: credencial.data.host, port: credencial.data.port, database: credencial.data.database, user: credencial.data.user, password: credencial.data.password },
    { host: 'localhost', port: 5433, database: 'incidentes', user: 'incidentes_app', password: 'clave' },
  );
});

test('decodifica caracteres especiales de la clave y usa el puerto 5432 por defecto', () => {
  const [credencial] = armarCredencialPostgres('postgres://usuario%40area:p%40ss%3A%2Fword@servidor/base');
  assert.equal(credencial.data.user, 'usuario@area');
  assert.equal(credencial.data.password, 'p@ss:/word');
  assert.equal(credencial.data.port, 5432);
});

test('falla con mensajes claros si DATABASE_URL falta o no es valida', () => {
  assert.throws(() => armarCredencialPostgres(''), /Definir DATABASE_URL/);
  assert.throws(() => armarCredencialPostgres('mysql://a:b@localhost/base'), /postgresql/);
  assert.throws(() => armarCredencialPostgres('postgresql://a:b@localhost'), /nombre de la base/);
});
