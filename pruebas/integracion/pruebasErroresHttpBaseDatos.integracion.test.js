import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import express from 'express';
import { manejadorErrores, rutaNoEncontrada } from '../../src/adaptadores/entrada/http/middlewares/manejadorErrores.js';
import { crearAplicacion } from '../../src/aplicacion.js';
import { cargarConfiguracion } from '../../src/configuracion/variablesEntorno.js';
import { construirContenedorDependencias } from '../../src/configuracion/contenedorDependencias.js';
import { crearClienteMySql } from '../../src/configuracion/clienteMySql.js';
import { esquemaDePrueba, prepararBaseDatosDePrueba } from '../ayudantes/baseDatosDePrueba.js';

async function levantar(aplicacion) {
  const servidor = await new Promise((resolver) => {
    const instancia = aplicacion.listen(0, () => resolver(instancia));
  });
  return { servidor, url: `http://127.0.0.1:${servidor.address().port}` };
}

describe('errores de base de datos convertidos en respuestas HTTP', () => {
  let entorno;
  let cliente;
  let servidorPrueba;
  let urlPrueba;

  before(async () => {
    entorno = await prepararBaseDatosDePrueba(esquemaDePrueba);
    if (!entorno.disponible) return;
    cliente = crearClienteMySql(entorno.configuracionBaseDatos);
    await cliente.ejecutar("INSERT INTO categorias_prueba (nombre) VALUES ('Unica')");
    const aplicacion = express();
    aplicacion.use(express.json());
    aplicacion.post('/categorias', async (req, res, next) => {
      try {
        const resultado = await cliente.ejecutar('INSERT INTO categorias_prueba (nombre) VALUES (?)', [req.body.nombre]);
        res.status(201).json({ id: resultado.idInsertado });
      } catch (error) {
        next(error);
      }
    });
    aplicacion.post('/incidentes', async (req, res, next) => {
      try {
        await cliente.ejecutar('INSERT INTO incidentes_prueba (titulo, idCategoria) VALUES (?, ?)', [req.body.titulo, req.body.idCategoria]);
        res.status(201).json({});
      } catch (error) {
        next(error);
      }
    });
    aplicacion.get('/forzar-error-desconocido', async (req, res, next) => {
      try {
        await cliente.consultar('SELECT * FROM tabla_que_no_existe');
      } catch (error) {
        next(error);
      }
    });
    aplicacion.use(rutaNoEncontrada);
    aplicacion.use(manejadorErrores);
    ({ servidor: servidorPrueba, url: urlPrueba } = await levantar(aplicacion));
  });

  after(async () => {
    if (!entorno.disponible) return;
    servidorPrueba.close();
    await cliente.cerrar();
    await entorno.limpiar();
  });

  async function publicar(ruta, cuerpo) {
    const respuesta = await fetch(`${urlPrueba}${ruta}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    return { estado: respuesta.status, cuerpo: await respuesta.json() };
  }

  test('un registro nuevo responde 201', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const { estado } = await publicar('/categorias', { nombre: 'Nueva' });
    assert.equal(estado, 201);
  });

  test('un duplicado responde 409 con codigo CONFLICTO_DE_DATOS', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const { estado, cuerpo } = await publicar('/categorias', { nombre: 'Unica' });
    assert.equal(estado, 409);
    assert.equal(cuerpo.error.codigo, 'CONFLICTO_DE_DATOS');
  });

  test('una llave foranea inexistente responde 400 con codigo INTEGRIDAD_DE_DATOS', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const { estado, cuerpo } = await publicar('/incidentes', { titulo: 'x', idCategoria: 9999 });
    assert.equal(estado, 400);
    assert.equal(cuerpo.error.codigo, 'INTEGRIDAD_DE_DATOS');
  });

  test('un error desconocido responde 500 sin filtrar el SQL', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const respuesta = await fetch(`${urlPrueba}/forzar-error-desconocido`);
    const cuerpo = await respuesta.json();
    assert.equal(respuesta.status, 500);
    assert.equal(cuerpo.error.codigo, 'ERROR_INTERNO');
    assert.doesNotMatch(JSON.stringify(cuerpo), /tabla_que_no_existe|SELECT/);
  });
});

describe('verificacion de la base de datos en la aplicacion real', () => {
  async function arrancar(variables) {
    const configuracion = cargarConfiguracion(variables);
    const { controladores, verificarBaseDatos, cerrarRecursos } = construirContenedorDependencias(configuracion);
    const aplicacion = crearAplicacion({ configuracion, controladores, verificarBaseDatos });
    const { servidor, url } = await levantar(aplicacion);
    return { url, async detener() { servidor.close(); await cerrarRecursos(); } };
  }

  test('/api/salud/base-datos responde 200 con MySQL disponible', async (contexto) => {
    const entorno = await prepararBaseDatosDePrueba();
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const { baseDatos } = entorno.configuracionBaseDatos ? { baseDatos: entorno.configuracionBaseDatos } : {};
    const aplicacion = await arrancar({
      MYSQL_HOST: baseDatos.host,
      MYSQL_PUERTO: String(baseDatos.puerto),
      MYSQL_USUARIO: baseDatos.usuario,
      MYSQL_CLAVE: baseDatos.clave,
      MYSQL_BASE_DATOS: baseDatos.baseDatos,
    });
    try {
      const respuesta = await fetch(`${aplicacion.url}/api/salud/base-datos`);
      assert.equal(respuesta.status, 200);
      assert.equal((await respuesta.json()).baseDatos, 'disponible');
    } finally {
      await aplicacion.detener();
      await entorno.limpiar();
    }
  });

  test('/api/salud/base-datos responde 503 con codigo BASE_DE_DATOS_NO_DISPONIBLE si MySQL no responde', async () => {
    const aplicacion = await arrancar({ MYSQL_HOST: '127.0.0.1', MYSQL_PUERTO: '1', MYSQL_USUARIO: 'nadie', MYSQL_BASE_DATOS: 'ninguna' });
    try {
      const respuesta = await fetch(`${aplicacion.url}/api/salud/base-datos`);
      const cuerpo = await respuesta.json();
      assert.equal(respuesta.status, 503);
      assert.equal(cuerpo.error.codigo, 'BASE_DE_DATOS_NO_DISPONIBLE');
    } finally {
      await aplicacion.detener();
    }
  });

  test('/api/salud sigue respondiendo 200 aunque MySQL no responda', async () => {
    const aplicacion = await arrancar({ MYSQL_PUERTO: '1', MYSQL_USUARIO: 'nadie' });
    try {
      const respuesta = await fetch(`${aplicacion.url}/api/salud`);
      assert.equal(respuesta.status, 200);
    } finally {
      await aplicacion.detener();
    }
  });
});
