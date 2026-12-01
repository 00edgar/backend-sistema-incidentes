import assert from 'node:assert/strict';
import http from 'node:http';
import { describe, test } from 'node:test';
import { formatearResultado, verificarInfraestructura, verificarMySql, verificarServicioHttp } from '../../src/commands/infraestructuraLocal/verificarInfraestructura.js';

function levantarServidor(codigoEstado) {
  return new Promise((resolver) => {
    const servidor = http.createServer((solicitud, respuesta) => {
      respuesta.statusCode = solicitud.url === '/healthz' ? codigoEstado : 404;
      respuesta.end();
    });
    servidor.listen(0, '127.0.0.1', () => resolver(servidor));
  });
}

function crearConexionFalsa(versionMySql) {
  return async () => ({
    query: async () => [[{ version: versionMySql, baseDatos: 'incidentes' }]],
    end: async () => {},
  });
}

const entornoMySql = { MYSQL_USUARIO: 'usuario', MYSQL_BASE_DATOS: 'incidentes', MYSQL_CLAVE: 'clave' };

describe('verificacion de servicios HTTP', () => {
  test('cumple cuando /healthz responde 200', async () => {
    const servidor = await levantarServidor(200);
    try {
      const resultado = await verificarServicioHttp('Qdrant', `http://127.0.0.1:${servidor.address().port}/`);
      assert.equal(resultado.cumple, true);
      assert.match(resultado.detalle, /responde/);
    } finally {
      servidor.close();
    }
  });

  test('no cumple cuando /healthz responde un error', async () => {
    const servidor = await levantarServidor(503);
    try {
      const resultado = await verificarServicioHttp('n8n', `http://127.0.0.1:${servidor.address().port}`);
      assert.equal(resultado.cumple, false);
      assert.match(resultado.detalle, /503/);
    } finally {
      servidor.close();
    }
  });

  test('no cumple cuando nadie escucha en el puerto', async () => {
    const resultado = await verificarServicioHttp('Qdrant', 'http://127.0.0.1:1');
    assert.equal(resultado.cumple, false);
    assert.match(resultado.detalle, /no responde/);
  });
});

describe('verificacion de MySQL', () => {
  test('cumple con version 8.0.16 o superior', async () => {
    const resultado = await verificarMySql(entornoMySql, { conectar: crearConexionFalsa('8.0.46-0ubuntu0.24.04.5') });
    assert.equal(resultado.cumple, true);
    assert.match(resultado.detalle, /base incidentes/);
  });

  test('no cumple con una version anterior a 8.0.16', async () => {
    const resultado = await verificarMySql(entornoMySql, { conectar: crearConexionFalsa('5.7.44') });
    assert.equal(resultado.cumple, false);
    assert.match(resultado.detalle, /8\.0\.16/);
  });

  test('no cumple cuando la conexion falla', async () => {
    const conectar = async () => {
      throw Object.assign(new Error('rechazada'), { code: 'ECONNREFUSED' });
    };
    const resultado = await verificarMySql(entornoMySql, { conectar });
    assert.equal(resultado.cumple, false);
    assert.match(resultado.detalle, /ECONNREFUSED/);
  });

  test('no cumple cuando faltan usuario o base en el entorno', async () => {
    const resultado = await verificarMySql({});
    assert.equal(resultado.cumple, false);
    assert.match(resultado.detalle, /MYSQL_USUARIO/);
  });
});

describe('verificacion conjunta', () => {
  test('reporta los tres servicios y marca el que falla', async () => {
    const servidor = await levantarServidor(200);
    try {
      const url = `http://127.0.0.1:${servidor.address().port}`;
      const resultados = await verificarInfraestructura(
        { ...entornoMySql, QDRANT_URL: url, N8N_URL_BASE: 'http://127.0.0.1:1' },
        { mysql: { conectar: crearConexionFalsa('8.0.46') } },
      );
      assert.deepEqual(resultados.map(({ servicio }) => servicio), ['MySQL', 'Qdrant', 'n8n']);
      assert.deepEqual(resultados.map(({ cumple }) => cumple), [true, true, false]);
      assert.match(formatearResultado(resultados[2]), /^No cumple /);
    } finally {
      servidor.close();
    }
  });
});
