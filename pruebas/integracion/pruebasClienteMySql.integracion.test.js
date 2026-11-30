import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { crearClienteMySql } from '../../src/configuracion/clienteMySql.js';
import { ErrorBaseDatosNoDisponible } from '../../src/dominio/errores/errorBaseDatosNoDisponible.js';
import { ErrorConflictoDeDatos } from '../../src/dominio/errores/errorConflictoDeDatos.js';
import { ErrorIntegridadDeDatos } from '../../src/dominio/errores/errorIntegridadDeDatos.js';
import { esquemaDePrueba, prepararBaseDatosDePrueba } from '../ayudantes/baseDatosDePrueba.js';

describe('cliente MySql contra MySQL real', () => {
  let entorno;
  let cliente;
  let idCategoria;

  before(async () => {
    entorno = await prepararBaseDatosDePrueba(esquemaDePrueba);
    if (!entorno.disponible) return;
    cliente = crearClienteMySql({ ...entorno.configuracionBaseDatos, conexionesMaximas: 3 });
    const resultado = await cliente.ejecutar('INSERT INTO categorias_prueba (nombre) VALUES (?)', ['Hardware']);
    idCategoria = resultado.idInsertado;
  });

  after(async () => {
    if (!entorno.disponible) return;
    await cliente.cerrar();
    await entorno.limpiar();
  });

  test('verifica la conexion', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    assert.equal(await cliente.verificarConexion(), true);
  });

  test('ejecutar devuelve el id insertado y las filas afectadas', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const insercion = await cliente.ejecutar('INSERT INTO incidentes_prueba (titulo, idCategoria) VALUES (?, ?)', ['Primero', idCategoria]);
    assert.ok(insercion.idInsertado > 0);
    assert.equal(insercion.filasAfectadas, 1);
    const actualizacion = await cliente.ejecutar("UPDATE incidentes_prueba SET prioridad = 'Alta' WHERE id = ?", [insercion.idInsertado]);
    assert.equal(actualizacion.filasAfectadas, 1);
    const filas = await cliente.consultar('SELECT titulo, prioridad FROM incidentes_prueba WHERE id = ?', [insercion.idInsertado]);
    assert.deepEqual(filas, [{ titulo: 'Primero', prioridad: 'Alta' }]);
  });

  test('consultar sin resultados devuelve un arreglo vacio', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    assert.deepEqual(await cliente.consultar('SELECT id FROM incidentes_prueba WHERE id = ?', [999999]), []);
  });

  test('los parametros evitan la inyeccion SQL', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const textoMalicioso = "x'); DROP TABLE incidentes_prueba; --";
    await cliente.ejecutar('INSERT INTO incidentes_prueba (titulo, idCategoria) VALUES (?, ?)', [textoMalicioso.slice(0, 60), idCategoria]);
    const filas = await cliente.consultar('SELECT titulo FROM incidentes_prueba WHERE titulo = ?', [textoMalicioso.slice(0, 60)]);
    assert.equal(filas.length, 1);
    assert.equal((await cliente.consultar('SELECT COUNT(*) AS total FROM incidentes_prueba'))[0].total > 0, true);
  });

  test('guarda y recupera acentos, enies y emojis sin perdida', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const titulo = 'Teléfono ñandú 📞';
    const { idInsertado } = await cliente.ejecutar('INSERT INTO incidentes_prueba (titulo, idCategoria) VALUES (?, ?)', [titulo, idCategoria]);
    const [fila] = await cliente.consultar('SELECT titulo FROM incidentes_prueba WHERE id = ?', [idInsertado]);
    assert.equal(fila.titulo, titulo);
  });

  test('las fechas se guardan y leen en UTC con milisegundos', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const instante = new Date('2026-11-27T15:30:45.123Z');
    const { idInsertado } = await cliente.ejecutar('INSERT INTO incidentes_prueba (titulo, idCategoria, creadoEn) VALUES (?, ?, ?)', ['Fecha', idCategoria, instante]);
    const [fila] = await cliente.consultar('SELECT creadoEn FROM incidentes_prueba WHERE id = ?', [idInsertado]);
    assert.equal(fila.creadoEn.toISOString(), instante.toISOString());
  });

  test('un valor unico repetido responde con conflicto 409', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    await assert.rejects(
      () => cliente.ejecutar('INSERT INTO categorias_prueba (nombre) VALUES (?)', ['Hardware']),
      (error) => error instanceof ErrorConflictoDeDatos && error.codigoHttp === 409,
    );
  });

  test('borrar una categoria en uso responde con conflicto 409', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    await assert.rejects(
      () => cliente.ejecutar('DELETE FROM categorias_prueba WHERE id = ?', [idCategoria]),
      (error) => error instanceof ErrorConflictoDeDatos,
    );
  });

  const casosDeIntegridad = [
    ['llave foranea inexistente', 'INSERT INTO incidentes_prueba (titulo, idCategoria) VALUES (?, ?)', ['Huerfano', 99999]],
    ['restriccion CHECK', 'INSERT INTO incidentes_prueba (titulo, idCategoria, puntuacion) VALUES (?, ?, 9)', ['Puntuacion', 1]],
    ['valor nulo obligatorio', 'INSERT INTO incidentes_prueba (titulo, idCategoria) VALUES (NULL, ?)', [1]],
    ['texto demasiado largo', 'INSERT INTO incidentes_prueba (titulo, idCategoria) VALUES (?, ?)', ['x'.repeat(61), 1]],
    ['valor fuera del catalogo ENUM', "INSERT INTO incidentes_prueba (titulo, idCategoria, prioridad) VALUES (?, ?, 'Urgente')", ['Enum', 1]],
  ];
  for (const [descripcion, sentencia, parametros] of casosDeIntegridad) {
    test(`${descripcion} responde con integridad 400`, async (contexto) => {
      if (!entorno.disponible) return contexto.skip(entorno.motivo);
      const parametrosReales = parametros.map((valor) => (valor === 1 ? idCategoria : valor));
      await assert.rejects(
        () => cliente.ejecutar(sentencia, parametrosReales),
        (error) => error instanceof ErrorIntegridadDeDatos && error.codigoHttp === 400,
      );
    });
  }

  test('una transaccion confirmada guarda todos sus cambios', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const ids = await cliente.ejecutarEnTransaccion(async (transaccion) => {
      const categoria = await transaccion.ejecutar('INSERT INTO categorias_prueba (nombre) VALUES (?)', ['Transaccion confirmada']);
      const incidente = await transaccion.ejecutar('INSERT INTO incidentes_prueba (titulo, idCategoria) VALUES (?, ?)', ['Dentro', categoria.idInsertado]);
      return { categoria: categoria.idInsertado, incidente: incidente.idInsertado };
    });
    assert.equal((await cliente.consultar('SELECT id FROM incidentes_prueba WHERE id = ?', [ids.incidente])).length, 1);
  });

  test('una transaccion con error revierte todos sus cambios y traduce el error', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    await assert.rejects(
      () => cliente.ejecutarEnTransaccion(async (transaccion) => {
        await transaccion.ejecutar('INSERT INTO categorias_prueba (nombre) VALUES (?)', ['Se revierte']);
        await transaccion.ejecutar('INSERT INTO incidentes_prueba (titulo, idCategoria) VALUES (?, ?)', ['Falla', 99999]);
      }),
      (error) => error instanceof ErrorIntegridadDeDatos,
    );
    assert.equal((await cliente.consultar('SELECT id FROM categorias_prueba WHERE nombre = ?', ['Se revierte'])).length, 0);
  });

  test('una excepcion propia dentro de la transaccion revierte y se propaga sin cambios', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const errorPropio = new Error('regla propia');
    await assert.rejects(
      () => cliente.ejecutarEnTransaccion(async (transaccion) => {
        await transaccion.ejecutar('INSERT INTO categorias_prueba (nombre) VALUES (?)', ['Revertida por regla']);
        throw errorPropio;
      }),
      (error) => error === errorPropio,
    );
    assert.equal((await cliente.consultar('SELECT id FROM categorias_prueba WHERE nombre = ?', ['Revertida por regla'])).length, 0);
  });

  test('el pool atiende mas consultas simultaneas que conexiones maximas', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const resultados = await Promise.all(Array.from({ length: 12 }, (_, posicion) => cliente.consultar('SELECT ? AS valor, SLEEP(0.05) AS pausa', [posicion])));
    assert.deepEqual(resultados.map((filas) => filas[0].valor), Array.from({ length: 12 }, (_, posicion) => posicion));
  });

  test('una consulta que excede el tiempo maximo responde 503', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const clienteImpaciente = crearClienteMySql({ ...entorno.configuracionBaseDatos, timeoutConsultaMilisegundos: 200 });
    try {
      await assert.rejects(
        () => clienteImpaciente.consultar('SELECT SLEEP(2)'),
        (error) => error instanceof ErrorBaseDatosNoDisponible && error.codigoHttp === 503,
      );
    } finally {
      await clienteImpaciente.cerrar();
    }
  });

  test('un puerto sin servidor responde 503', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const clienteSinServidor = crearClienteMySql({ ...entorno.configuracionBaseDatos, puerto: 1 });
    try {
      await assert.rejects(() => clienteSinServidor.verificarConexion(), (error) => error instanceof ErrorBaseDatosNoDisponible);
    } finally {
      await clienteSinServidor.cerrar();
    }
  });

  test('una clave incorrecta responde 503', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const clienteClaveIncorrecta = crearClienteMySql({ ...entorno.configuracionBaseDatos, clave: 'clave-incorrecta' });
    try {
      await assert.rejects(() => clienteClaveIncorrecta.consultar('SELECT 1'), (error) => error instanceof ErrorBaseDatosNoDisponible);
    } finally {
      await clienteClaveIncorrecta.cerrar();
    }
  });

  test('una base inexistente responde 503', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const clienteBaseInexistente = crearClienteMySql({ ...entorno.configuracionBaseDatos, baseDatos: `${entorno.nombreBaseDatos}_no_existe` });
    try {
      await assert.rejects(() => clienteBaseInexistente.consultar('SELECT 1'), (error) => error instanceof ErrorBaseDatosNoDisponible);
    } finally {
      await clienteBaseInexistente.cerrar();
    }
  });

  test('despues de cerrar el cliente, las consultas responden 503', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const clienteCerrado = crearClienteMySql(entorno.configuracionBaseDatos);
    await clienteCerrado.cerrar();
    await assert.rejects(() => clienteCerrado.consultar('SELECT 1'), (error) => error instanceof ErrorBaseDatosNoDisponible);
  });
});
