import assert from 'node:assert/strict';
import net from 'node:net';
import { describe, it } from 'node:test';
import { convertirParametros, crearClientePostgreSQL, separarEsquemaDeUrl } from '../src/configuracion/clientePostgreSQL.js';
import { cargarConfiguracion } from '../src/configuracion/variablesEntorno.js';
import { ErrorBaseDeDatosNoDisponible } from '../src/dominio/errores/errorBaseDeDatosNoDisponible.js';

function obtenerPuertoLibre() {
  return new Promise((resolver) => {
    const servidor = net.createServer();
    servidor.listen(0, '127.0.0.1', () => {
      const { port } = servidor.address();
      servidor.close(() => resolver(port));
    });
  });
}

const configuracionPorDefecto = { conexionesMaximas: 2, timeoutConexionMilisegundos: 1000, timeoutConsultaMilisegundos: 1000 };

describe('clientePostgreSQL', () => {
  it('no abre ninguna conexion al crearse ni al cerrarse sin uso', async () => {
    const cliente = crearClientePostgreSQL({ ...configuracionPorDefecto, url: 'postgresql://u:c@127.0.0.1:1/b' });
    await cliente.cerrar();
  });

  it('convierte las fechas a texto ISO en UTC y deja intactos los demas valores', () => {
    const fecha = new Date('2026-11-30T16:00:00.000Z');
    assert.deepEqual(convertirParametros([fecha, 5, 'texto', null]), ['2026-11-30T16:00:00.000Z', 5, 'texto', null]);
  });

  it('separa el esquema de la url y rechaza nombres peligrosos', () => {
    assert.equal(separarEsquemaDeUrl('postgresql://u:c@localhost:5432/b?schema=otro').esquema, 'otro');
    assert.equal(separarEsquemaDeUrl('postgresql://u:c@localhost:5432/b').esquema, 'public');
    assert.throws(() => separarEsquemaDeUrl('postgresql://u:c@localhost:5432/b?schema=a%22%3Bdrop'), /no valido/);
  });

  it('sin DATABASE_URL responde con un error 503 controlado', async () => {
    const cliente = crearClientePostgreSQL({ ...configuracionPorDefecto, url: '' });
    await assert.rejects(cliente.consultar('SELECT 1'), (error) => error instanceof ErrorBaseDeDatosNoDisponible && error.codigoHttp === 503);
  });

  it('con el servidor apagado responde con un error 503 controlado y sin filtrar la clave', async () => {
    const puerto = await obtenerPuertoLibre();
    const cliente = crearClientePostgreSQL({ ...configuracionPorDefecto, url: `postgresql://usuario:claveSecreta@127.0.0.1:${puerto}/base` });
    await assert.rejects(cliente.consultar('SELECT 1'), (error) => {
      assert.ok(error instanceof ErrorBaseDeDatosNoDisponible);
      assert.equal(error.message.includes('claveSecreta'), false);
      return true;
    });
    await assert.rejects(cliente.ejecutarEnTransaccion(async () => 1), ErrorBaseDeDatosNoDisponible);
    await cliente.cerrar();
  });
});

describe('configuracion de base de datos', () => {
  it('usa valores por defecto y lee las variables de entorno', () => {
    const porDefecto = cargarConfiguracion({});
    assert.equal(porDefecto.baseDatos.conexionesMaximas, 10);
    assert.equal(porDefecto.baseDatos.timeoutConexionMilisegundos, 5000);
    const personalizada = cargarConfiguracion({ DATABASE_URL: 'postgresql://u:c@h:1/b', POSTGRES_CONEXIONES_MAXIMAS: '3' });
    assert.equal(personalizada.baseDatos.url, 'postgresql://u:c@h:1/b');
    assert.equal(personalizada.baseDatos.conexionesMaximas, 3);
  });
});
