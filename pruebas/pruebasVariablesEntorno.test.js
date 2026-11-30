import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { cargarConfiguracion } from '../src/configuracion/variablesEntorno.js';

describe('configuracion de MySQL desde variables de entorno', () => {
  test('aplica valores por defecto sin variables', () => {
    const { baseDatos } = cargarConfiguracion({});
    assert.deepEqual(baseDatos, {
      host: '127.0.0.1',
      puerto: 3306,
      usuario: '',
      clave: '',
      baseDatos: '',
      conexionesMaximas: 10,
      timeoutConexionMilisegundos: 10000,
      timeoutConsultaMilisegundos: 15000,
    });
  });

  test('lee y convierte las variables MYSQL_*', () => {
    const { baseDatos } = cargarConfiguracion({
      MYSQL_HOST: 'db.local',
      MYSQL_PUERTO: '3307',
      MYSQL_USUARIO: 'app',
      MYSQL_CLAVE: 'secreta',
      MYSQL_BASE_DATOS: 'incidentes',
      MYSQL_CONEXIONES_MAXIMAS: '4',
      MYSQL_TIMEOUT_CONEXION_MILISEGUNDOS: '2000',
      MYSQL_TIMEOUT_CONSULTA_MILISEGUNDOS: '3000',
    });
    assert.equal(baseDatos.host, 'db.local');
    assert.equal(baseDatos.puerto, 3307);
    assert.equal(baseDatos.conexionesMaximas, 4);
    assert.equal(baseDatos.timeoutConsultaMilisegundos, 3000);
  });

  test('rechaza un puerto que no es numero', () => {
    assert.throws(() => cargarConfiguracion({ MYSQL_PUERTO: 'abc' }));
  });

  test('rechaza un numero de conexiones menor a uno', () => {
    assert.throws(() => cargarConfiguracion({ MYSQL_CONEXIONES_MAXIMAS: '0' }));
  });

  test('la configuracion queda congelada', () => {
    assert.ok(Object.isFrozen(cargarConfiguracion({})));
  });
});
