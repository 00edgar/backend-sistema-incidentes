import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { prepararBaseDatosDePrueba } from '../ayudantes/baseDatosDePruebaModelo.js';

const CODIGO_DUPLICADO = 'ER_DUP_ENTRY';
const CODIGO_FK_HIJO = 'ER_NO_REFERENCED_ROW_2';
const CODIGO_FK_PADRE = 'ER_ROW_IS_REFERENCED_2';
const CODIGO_CHECK = 'ER_CHECK_CONSTRAINT_VIOLATED';

describe('restricciones del modelo de datos en MySQL real', () => {
  let entorno;
  let idCategoria;
  let idUsuario;
  let idIncidente;
  let idArticulo;
  let idConsulta;
  let idRespuesta;

  before(async () => {
    entorno = await prepararBaseDatosDePrueba();
    if (!entorno.disponible) return;
    const conexion = entorno.conexion;
    [{ insertId: idCategoria }] = await conexion.query("INSERT INTO categorias (nombre) VALUES ('Hardware')");
    [{ insertId: idUsuario }] = await conexion.query("INSERT INTO usuarios (nombre, correo, area) VALUES ('Ana Perez', 'ana@empresa.com', 'Soporte')");
    [{ insertId: idIncidente }] = await conexion.query(
      "INSERT INTO incidentes (titulo, descripcion, idCategoria, prioridad, idUsuarioResponsable) VALUES ('Impresora', 'No imprime', ?, 'Alta', ?)",
      [idCategoria, idUsuario],
    );
    [{ insertId: idArticulo }] = await conexion.query(
      "INSERT INTO articulos_conocimiento (titulo, problema, sintomas, causa, solucion) VALUES ('Atasco', 'Papel atascado', 'Luz roja', 'Rodillo', 'Limpiar')",
    );
    [{ insertId: idConsulta }] = await conexion.query("INSERT INTO consultas_asistente (idIncidente, pregunta) VALUES (?, 'Como se resuelve')", [idIncidente]);
    [{ insertId: idRespuesta }] = await conexion.query("INSERT INTO respuestas_asistente (idConsulta, respuesta) VALUES (?, 'Limpiar el rodillo')", [idConsulta]);
  });

  after(async () => {
    if (entorno.disponible) await entorno.limpiar();
  });

  async function debeFallarCon(contexto, codigo, sentencia, parametros = []) {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    await assert.rejects(() => entorno.conexion.query(sentencia, parametros), (error) => error.code === codigo);
  }

  test('valores por defecto: estado Abierto, fecha de creacion y articulo activo no verificado', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const [[incidente]] = await entorno.conexion.query('SELECT estado, fechaCreacion, fechaCierre FROM incidentes WHERE id = ?', [idIncidente]);
    assert.equal(incidente.estado, 'Abierto');
    assert.ok(incidente.fechaCreacion instanceof Date);
    assert.equal(incidente.fechaCierre, null);
    const [[articulo]] = await entorno.conexion.query('SELECT estado, verificado FROM articulos_conocimiento WHERE id = ?', [idArticulo]);
    assert.equal(articulo.estado, 'Activo');
    assert.equal(articulo.verificado, 0);
  });

  test('rechaza un correo repetido', (contexto) => debeFallarCon(contexto, CODIGO_DUPLICADO, "INSERT INTO usuarios (nombre, correo, area) VALUES ('Otra', 'ana@empresa.com', 'TI')"));
  test('rechaza una categoria repetida', (contexto) => debeFallarCon(contexto, CODIGO_DUPLICADO, "INSERT INTO categorias (nombre) VALUES ('Hardware')"));
  test('rechaza un incidente con categoria inexistente', (contexto) => debeFallarCon(contexto, CODIGO_FK_HIJO, "INSERT INTO incidentes (titulo, descripcion, idCategoria, prioridad, idUsuarioResponsable) VALUES ('x', 'y', 9999, 'Baja', ?)", [idUsuario]));
  test('rechaza un incidente con responsable inexistente', (contexto) => debeFallarCon(contexto, CODIGO_FK_HIJO, "INSERT INTO incidentes (titulo, descripcion, idCategoria, prioridad, idUsuarioResponsable) VALUES ('x', 'y', ?, 'Baja', 9999)", [idCategoria]));
  test('rechaza una prioridad fuera del catalogo', (contexto) => debeFallarCon(contexto, 'WARN_DATA_TRUNCATED', "INSERT INTO incidentes (titulo, descripcion, idCategoria, prioridad, idUsuarioResponsable) VALUES ('x', 'y', ?, 'Urgente', ?)", [idCategoria, idUsuario]));
  test('rechaza un estado de incidente fuera del catalogo', (contexto) => debeFallarCon(contexto, 'WARN_DATA_TRUNCATED', "INSERT INTO incidentes (titulo, descripcion, idCategoria, prioridad, estado, idUsuarioResponsable) VALUES ('x', 'y', ?, 'Baja', 'Pausado', ?)", [idCategoria, idUsuario]));
  test('rechaza un titulo vacio', (contexto) => debeFallarCon(contexto, CODIGO_CHECK, "INSERT INTO incidentes (titulo, descripcion, idCategoria, prioridad, idUsuarioResponsable) VALUES ('   ', 'y', ?, 'Baja', ?)", [idCategoria, idUsuario]));
  test('rechaza una fecha de cierre anterior a la de creacion', (contexto) => debeFallarCon(contexto, CODIGO_CHECK, "INSERT INTO incidentes (titulo, descripcion, idCategoria, prioridad, fechaCreacion, fechaCierre, idUsuarioResponsable) VALUES ('x', 'y', ?, 'Baja', '2026-11-27 10:00:00', '2026-11-26 10:00:00', ?)", [idCategoria, idUsuario]));
  test('rechaza un valor nulo en una columna obligatoria', (contexto) => debeFallarCon(contexto, 'ER_BAD_NULL_ERROR', "INSERT INTO incidentes (titulo, descripcion, idCategoria, prioridad, idUsuarioResponsable) VALUES (NULL, 'y', ?, 'Baja', ?)", [idCategoria, idUsuario]));
  test('rechaza un texto mas largo que la columna', (contexto) => debeFallarCon(contexto, 'ER_DATA_TOO_LONG', 'INSERT INTO categorias (nombre) VALUES (?)', ['x'.repeat(81)]));
  test('rechaza una puntuacion de 0', (contexto) => debeFallarCon(contexto, CODIGO_CHECK, 'INSERT INTO calificaciones (idRespuesta, puntuacion) VALUES (?, 0)', [idRespuesta]));
  test('rechaza una puntuacion de 6', (contexto) => debeFallarCon(contexto, CODIGO_CHECK, 'INSERT INTO calificaciones (idRespuesta, puntuacion) VALUES (?, 6)', [idRespuesta]));
  test('rechaza una similitud mayor a 1', (contexto) => debeFallarCon(contexto, CODIGO_CHECK, 'INSERT INTO fuentes_respuesta (idRespuesta, idArticulo, similitud) VALUES (?, ?, 1.5)', [idRespuesta, idArticulo]));
  test('rechaza una similitud negativa', (contexto) => debeFallarCon(contexto, CODIGO_CHECK, 'INSERT INTO fuentes_respuesta (idRespuesta, idArticulo, similitud) VALUES (?, ?, -0.1)', [idRespuesta, idArticulo]));
  test('rechaza una calificacion para una respuesta inexistente', (contexto) => debeFallarCon(contexto, CODIGO_FK_HIJO, 'INSERT INTO calificaciones (idRespuesta, puntuacion) VALUES (9999, 3)'));

  test('acepta los limites validos de puntuacion y similitud', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    await entorno.conexion.query('INSERT INTO calificaciones (idRespuesta, puntuacion) VALUES (?, 1), (?, 5)', [idRespuesta, idRespuesta]);
    await entorno.conexion.query('INSERT INTO fuentes_respuesta (idRespuesta, idArticulo, similitud) VALUES (?, ?, 0)', [idRespuesta, idArticulo]);
    const [[recuento]] = await entorno.conexion.query('SELECT COUNT(*) AS total FROM calificaciones WHERE idRespuesta = ?', [idRespuesta]);
    assert.equal(Number(recuento.total), 2);
  });

  test('rechaza repetir el mismo articulo como fuente de una respuesta', (contexto) => debeFallarCon(contexto, CODIGO_DUPLICADO, 'INSERT INTO fuentes_respuesta (idRespuesta, idArticulo, similitud) VALUES (?, ?, 0.5)', [idRespuesta, idArticulo]));
  test('no permite borrar una categoria con incidentes', (contexto) => debeFallarCon(contexto, CODIGO_FK_PADRE, 'DELETE FROM categorias WHERE id = ?', [idCategoria]));
  test('no permite borrar un articulo usado como fuente', (contexto) => debeFallarCon(contexto, CODIGO_FK_PADRE, 'DELETE FROM articulos_conocimiento WHERE id = ?', [idArticulo]));

  test('al borrar un incidente se borran en cascada sus consultas, respuestas, fuentes y calificaciones', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    await entorno.conexion.query('DELETE FROM incidentes WHERE id = ?', [idIncidente]);
    for (const tabla of ['consultas_asistente', 'respuestas_asistente', 'fuentes_respuesta', 'calificaciones']) {
      const [[recuento]] = await entorno.conexion.query(`SELECT COUNT(*) AS total FROM ${tabla}`);
      assert.equal(Number(recuento.total), 0, tabla);
    }
  });

  test('las tablas usan InnoDB y utf8mb4', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const [tablas] = await entorno.conexion.query(
      "SELECT TABLE_NAME AS nombre, ENGINE AS motor, TABLE_COLLATION AS colacion FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?",
      [entorno.nombreBaseDatos],
    );
    assert.equal(tablas.length, 9);
    tablas.forEach((tabla) => {
      assert.equal(tabla.motor, 'InnoDB', tabla.nombre);
      assert.match(tabla.colacion, /^utf8mb4_/, tabla.nombre);
    });
  });

  test('se guardan y recuperan caracteres con acentos y emojis sin perdida', async (contexto) => {
    if (!entorno.disponible) return contexto.skip(entorno.motivo);
    const texto = 'Configuración del teléfono ñandú \u{1F4DE}';
    await entorno.conexion.query('INSERT INTO categorias (nombre) VALUES (?)', [texto.slice(0, 40)]);
    const [[fila]] = await entorno.conexion.query('SELECT nombre FROM categorias WHERE nombre = ?', [texto.slice(0, 40)]);
    assert.equal(fila.nombre, texto.slice(0, 40));
  });
});
