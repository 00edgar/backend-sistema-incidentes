import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  IDENTIFICADOR_CREDENCIAL_MYSQL,
  NOMBRE_CREDENCIAL_MYSQL,
  armarCredencialMySql,
} from '../../src/commands/infraestructuraLocal/armarCredencialMySqlN8n.js';

const ENTORNO = {
  MYSQL_HOST: 'localhost',
  MYSQL_PUERTO: '3307',
  MYSQL_BASE_DATOS: 'incidentes',
  MYSQL_USUARIO: 'incidentes_app',
  MYSQL_CLAVE: 'clave',
};

test('arma la credencial de n8n a partir de las variables MYSQL', () => {
  const [credencial] = armarCredencialMySql(ENTORNO);
  assert.equal(credencial.id, IDENTIFICADOR_CREDENCIAL_MYSQL);
  assert.equal(credencial.name, NOMBRE_CREDENCIAL_MYSQL);
  assert.equal(credencial.type, 'mySql');
  assert.deepEqual(
    {
      host: credencial.data.host,
      port: credencial.data.port,
      database: credencial.data.database,
      user: credencial.data.user,
      password: credencial.data.password,
    },
    { host: 'localhost', port: 3307, database: 'incidentes', user: 'incidentes_app', password: 'clave' },
  );
});

test('usa el host 127.0.0.1 y el puerto 3306 por defecto', () => {
  const [credencial] = armarCredencialMySql({ ...ENTORNO, MYSQL_HOST: undefined, MYSQL_PUERTO: undefined });
  assert.equal(credencial.data.host, '127.0.0.1');
  assert.equal(credencial.data.port, 3306);
});

test('falla con mensajes claros si falta una variable o el puerto no es valido', () => {
  assert.throws(() => armarCredencialMySql({ ...ENTORNO, MYSQL_CLAVE: '' }), /Definir MYSQL_CLAVE/);
  assert.throws(() => armarCredencialMySql({ ...ENTORNO, MYSQL_USUARIO: undefined }), /Definir MYSQL_USUARIO/);
  assert.throws(() => armarCredencialMySql({ ...ENTORNO, MYSQL_BASE_DATOS: '' }), /Definir MYSQL_BASE_DATOS/);
  assert.throws(() => armarCredencialMySql({ ...ENTORNO, MYSQL_PUERTO: 'abc' }), /MYSQL_PUERTO/);
});
